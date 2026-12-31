"""Muestra al azar de los comentarios de cada referente, y lo que se estima con ella.

Universo: los comentarios de cada sitio, sin las respuestas. De cada sitio se sortean
80 puntos y se toman 5 comentarios seguidos desde cada uno. De los que llegan después
entra la misma proporción. Se guarda el número de cada comentario y sus códigos, nunca
el texto ni quién lo escribió. En cada corrida se releen por número: si alguien borró el
suyo, sale de la muestra.

    python -m robot.muestra             # sólo sitios que se pueden publicar
    python -m robot.muestra --muestra   # también los que esperan permiso
"""
import datetime as dt
import json
import random
import sys
import time
import zlib
from concurrent.futures import ThreadPoolExecutor

from robot import bajar, codigos
from robot.opiniones import Sitio, referentes
from robot.referencia import RAIZ

PUBLICA, ESPERA = RAIZ / "datos/muestra.json", RAIZ / "datos/espera.json"
TONOS, TEMAS, FUNCIONES = ["positivo", "mixto", "negativo", "neutro"], [*codigos.TEMAS, "duda"], [*codigos.FUNCIONES]
API = "/wp-json/wp/v2/comments?parent=0&"
Z = 1.96


def sortear(S, universo, k):
    c = []
    for g, o in enumerate(sorted(random.Random(f"muestra-{k}").sample(range(universo // 5), 80))):
        c += [[x["id"], g] for x in json.loads(S.pedir(f"{API}per_page=5&offset={o * 5}&order=asc&_fields=id"))]
    return c


def sumar(S, desde, proporcion):
    """De los comentarios nuevos entra la misma proporción. El azar sale del número, así que repetir no cambia nada."""
    nuevos, p = [], 1
    while p <= 10:
        d = json.loads(S.pedir(f"{API}per_page=100&page={p}&after={desde}T23:59:59&order=asc&_fields=id"))
        nuevos += [[x["id"], x["id"]] for x in d if zlib.crc32(str(x["id"]).encode()) / 2**32 < proporcion]
        if p >= int(S.total or 1):
            break
        p += 1
    return nuevos


def releer(S, c):
    """[número, grupo, año, tono, temas, funciones, palabras] de cada comentario que sigue publicado."""
    grupo, salida = dict(c), []
    ids = list(grupo)
    for i in range(0, len(ids), 100):
        for x in json.loads(S.pedir(f"{API}per_page=100&include={','.join(map(str, ids[i:i + 100]))}&_fields=id,date,content")):
            t = codigos.limpiar(x["content"]["rendered"])
            if len(t) > 3:
                r = codigos.codificar(t)
                salida.append([x["id"], grupo[x["id"]], int(x["date"][:4]), TONOS.index(r["tono"]), [TEMAS.index(a) for a in r["temas"]], [FUNCIONES.index(a) for a in r["funciones"]], len(t.split())])
    return sorted(salida)


def por_anio(S, antes, hoy):
    """Cuántos comentarios recibió por año. Es el total exacto, no una estimación."""
    n = dict(antes or {})
    for a in range(2012, hoy.year + 1):
        if str(a) not in n or a >= hoy.year - 1:
            S.pedir(f"{API}per_page=1&_fields=id&after={a - 1}-12-31T23:59:59&before={a + 1}-01-01T00:00:00")
            n[str(a)] = S.cuantos
    return n


def parte(c, si):
    """Proporción y margen de error, contando que los comentarios se tomaron de a grupos."""
    g, n = {}, len(c)
    p = sum(map(si, c)) / n
    for x in c:
        g[x[1]] = g.get(x[1], 0) + si(x) - p
    return p, Z * (len(g) / (len(g) - 1) * sum(v * v for v in g.values())) ** .5 / n


def estimar(sitios):
    """Cada sitio pesa según su universo. Devuelve porcentaje y margen, en total y por sitio."""
    N = sum(s["universo"] for s in sitios.values())
    def dato(si):
        ps = {k: parte(s["c"], si) for k, s in sitios.items()}
        w = {k: s["universo"] / N for k, s in sitios.items()}
        red = lambda p, e: [round(p * 100), max(1, round(e * 100))]
        return {"": red(sum(w[k] * p for k, (p, _) in ps.items()), sum((w[k] * e) ** 2 for k, (_, e) in ps.items()) ** .5), **{k: red(*v) for k, v in ps.items()}}
    r = {"tono": {t: dato(lambda x, i=i: x[3] == i) for i, t in enumerate(TONOS)},
         "temas": {t: dato(lambda x, i=i: i in x[4]) for i, t in enumerate(TEMAS)},
         "funciones": {t: dato(lambda x, i=i: i in x[5]) for i, t in enumerate(FUNCIONES)}}
    # ¿Quien cocina para otros opina mejor? Se mira en cada sitio por separado, y en
    # comentarios cortos y largos: uno largo da más lugar a las dos cosas.
    todos = [(k, x) for k, s in sitios.items() for x in s["c"]]
    r["mitad"] = mitad = sorted(x[6] for _, x in todos)[len(todos) // 2]
    grupos = {"": lambda k, x: True, **{q: lambda k, x, q=q: k == q for q in sitios}, "cortos": lambda k, x: x[6] < mitad, "largos": lambda k, x: x[6] >= mitad}
    bien = lambda c: [round(100 * sum(x[3] < 2 for x in c) / len(c)) if c else None, len(c)]
    r["cruce"] = {n: {g: bien([x for k, x in todos if si(k, x) and f in x[5]]) + bien([x for k, x in todos if si(k, x) and f not in x[5]]) for g, si in grupos.items()} for f, n in enumerate(FUNCIONES)}
    return r


def main(espera=False):
    R = referentes()["sitios"]
    hoy, avisos, nuevo = dt.datetime.now(bajar.ARG).date(), [], {}
    antes = {}
    for f in (PUBLICA, ESPERA):
        if f.exists():
            antes.update(json.loads(f.read_text(encoding="utf-8"))["sitios"])

    def uno(k):
        a = antes.get(k)
        try:
            S = Sitio(R[k]["url"])
            S.pedir(f"{API}per_page=1&_fields=id")
            N = S.cuantos
            c = [x[:2] for x in a["c"]] + sumar(S, a["hasta"], len(a["c"]) / a["universo"]) if a else sortear(S, N, k)
            nuevo[k] = {"universo": N, "hasta": (hoy - dt.timedelta(days=1)).isoformat(), "anios": por_anio(S, a and a.get("anios"), hoy), "c": releer(S, c)}
            if len(nuevo[k]["c"]) < 250:
                raise ValueError(f"quedaron {len(nuevo[k]['c'])} comentarios en la muestra")
        except Exception as e:  # sigue lo último que se leyó bien
            avisos.append(f"muestra {k}: {type(e).__name__} {e}"[:160])
            nuevo.pop(k, None)
            if a:
                nuevo[k] = a

    ks = [k for k, v in R.items() if v["permiso"] or espera]
    with ThreadPoolExecutor(4) as hilos:
        list(hilos.map(uno, ks))
    nuevo = {k: nuevo[k] for k in ks if k in nuevo}
    si = {k: v for k, v in nuevo.items() if R[k]["permiso"]}
    if not si:
        raise ValueError(f"no hay muestra: {avisos}")
    cual = lambda s: {"actualizado": hoy.isoformat(), "tonos": TONOS, "temas": TEMAS, "funciones": FUNCIONES, "sitios": s, "cifras": estimar(s)}
    PUBLICA.write_text(json.dumps(cual(si), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    if espera:
        ESPERA.write_text(json.dumps(cual(nuevo), ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print({k: (v["universo"], len(v["c"])) for k, v in nuevo.items()})
    return avisos


if __name__ == "__main__":
    for a in main("--muestra" in sys.argv):
        print("AVISO", a)
