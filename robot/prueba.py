"""El robot de prueba. Una corrida = un día de precios = un resumen en resultados/.

    python -m robot.prueba                 baja y procesa el último día publicado
    python -m robot.prueba --zip a.zip     usa un archivo ya bajado
"""
import argparse
import collections
import datetime as dt
import json
import statistics
import sys
import tempfile
import time
from pathlib import Path

from . import bajar, leer
from .elegir import Elegidor

RAIZ = Path(__file__).resolve().parent.parent
META_DIAS, META_PLATOS, META_CADENAS, DIAS = 4, 14, 3, 7


def cadena(comercio, bandera, nombre):
    """Cencosud informa Jumbo, Disco y Vea juntos: son tres cadenas. En el
    resto, los formatos de una empresa (Carrefour Express, Market) son una."""
    return f"{comercio}-{bandera}" if comercio == "9" else comercio


def juntar(ruta, ingredientes):
    elegir = Elegidor(ingredientes)
    precios = collections.defaultdict(dict)  # sucursal -> {(ingrediente, producto): (por unidad, precio, cantidad)}
    lugares, nombres, avisos, fechas = {}, {}, [], collections.Counter()
    nombres_producto, filas = {}, 0
    for archivo, fecha, zf in leer.comercios(ruta):
        if isinstance(zf, str):
            avisos.append(f"{archivo}: {zf}")
            continue
        try:
            marcas, suc = leer.banderas(zf), leer.sucursales(zf)
            for s, producto, descripcion, cant, uni, precio in leer.productos(zf):
                filas += 1
                for ing, valor in elegir(descripcion, cant, uni):
                    clave = (s[0], producto)
                    nombres_producto.setdefault(clave, descripcion.strip())
                    precios[s][ing, producto] = (precio / valor, precio, valor)
        except (ValueError, KeyError, OSError) as e:
            avisos.append(f"{archivo}: {e}")
            continue
        fechas[fecha] += 1
        for k, v in suc.items():
            lugares[k] = v
        for (c, b), n in marcas.items():
            ca = cadena(c, b, n)
            nombres.setdefault(ca, n or f"Comercio {c}")
    return dict(precios=precios, lugares=lugares, nombres=nombres, avisos=avisos, filas=filas, productos=nombres_producto,
                fecha=max((f for f in fechas if f), default=None))


def limpiar(precios):
    """Descarta precios absurdos (mal cargados o mal reconocidos): menos de la
    cuarta parte o más del cuádruple de lo habitual.

    Lo habitual es la mediana, entre sucursales, de lo más barato de cada una.
    No sirve la mediana de todos los productos: la zanahoria común quedaba
    afuera por culpa de las envasadas al vacío, diez veces más caras."""
    por = collections.defaultdict(list)
    for d in precios.values():
        minimo = {}
        for (ing, _), (u, _, _) in d.items():
            minimo[ing] = min(u, minimo.get(ing, u))
        for ing, u in minimo.items():
            por[ing].append(u)
    mediana = {i: statistics.median(v) for i, v in por.items()}
    mejor, fuera = {}, collections.Counter()
    for s, d in precios.items():
        m = {}
        for (ing, prod), (u, precio, valor) in d.items():
            if not mediana[ing] / 4 <= u <= mediana[ing] * 4:
                fuera[ing] += 1
            elif ing not in m or u < m[ing][0]:
                m[ing] = (u, precio, valor, prod)
        mejor[s] = m
    return mejor, mediana, fuera


def resumir(j, ingredientes, platos):
    mejor, mediana, fuera = limpiar(j["precios"])
    por_cadena = collections.defaultdict(list)
    for s in mejor:
        por_cadena[cadena(s[0], s[1], "")].append(s)
    salida = {}
    for p in platos:
        necesita = p["ingredientes"]
        completo, casi, costos, faltantes = {}, set(), [], collections.Counter()
        for ca, sucs in por_cadena.items():
            for s in sucs:
                falta = [i for i in necesita if i not in mejor[s]]
                faltantes.update(falta)
                if not falta:
                    costo = sum(q * mejor[s][i][0] for i, q in necesita.items())
                    completo.setdefault(ca, []).append(costo)
                    costos.append(costo)
                elif len(falta) <= 2 and all(ingredientes[i].get("dificil") for i in falta):
                    casi.add(ca)
        salida[p["id"]] = dict(
            nombre=p["nombre"], cocina=p["cocina"],
            cadenas=sorted(j["nombres"].get(c, c) for c in completo), n_cadenas=len(completo),
            n_cadenas_con_dificiles_sin_precio=len(casi | set(completo)),
            sucursales=len(costos), costo_mediano=round(statistics.median(costos)) if costos else None,
            costo_minimo=round(min(costos)) if costos else None,
            mas_falta=[ingredientes[i]["nombre"] for i, _ in faltantes.most_common(3)])
    ing = {}
    for k, v in ingredientes.items():
        con = {cadena(s[0], s[1], "") for s, m in mejor.items() if k in m}
        ejemplos = collections.Counter((s[0], m[k][3]) for s, m in mejor.items() if k in m).most_common(4)
        ing[k] = dict(nombre=v["nombre"], cadenas=len(con), sucursales=sum(k in m for m in mejor.values()),
                      mediana=round(mediana[k] * (1 if v["unidad"] == "un" else 1000)) if k in mediana else None,
                      por="unidad" if v["unidad"] == "un" else "kg o litro", descartados=fuera[k],
                      ejemplos=[j["productos"][e] for e, _ in ejemplos])
    return dict(platos=salida, ingredientes=ing)


def leer_intentos(carpeta):
    f = carpeta / "intentos.csv"
    return [l.split(",", 2) for l in f.read_text(encoding="utf-8").splitlines()[1:]] if f.exists() else []


def anotar(carpeta, ahora, que, detalle=""):
    f = carpeta / "intentos.csv"
    if not f.exists():
        f.write_text("cuando,resultado,detalle\n", encoding="utf-8", newline="\n")
    with open(f, "a", encoding="utf-8", newline="\n") as s:
        s.write(f"{ahora:%Y-%m-%d %H:%M},{que},{' '.join(detalle.split())}\n")


def motivo_para_no_correr(carpeta, hoy):
    """El robot prueba varias veces por día, porque el servidor anda de a ratos.
    No molesta de más: para si ya tiene el dato, si lo rechazaron o si terminó la semana."""
    intentos = leer_intentos(carpeta)
    if intentos and (hoy - dt.date.fromisoformat(intentos[0][0][:10])).days >= DIAS:
        return "terminó la semana de prueba"
    f = carpeta / f"{hoy.isoformat()}.json"
    if f.exists():
        d = json.loads(f.read_text(encoding="utf-8"))
        if d["ok"] and d["fresco"]:
            return "ya está el dato de hoy"
    if any(i[0][:10] == hoy.isoformat() and i[1] == "rechazado" for i in intentos):
        return "el servidor rechazó al robot hoy"
    return None


def informe(carpeta):
    """Reescribe RESULTADOS.md con todas las corridas guardadas."""
    dias = [json.loads(f.read_text(encoding="utf-8")) for f in sorted(carpeta.glob("20*.json"))]
    bien = [d for d in dias if d["ok"]]
    reales = [d for d in bien if not d.get("simulado")]
    datos = {d["fecha_datos"] for d in reales if d["fresco"]}
    lineas = ["# Resultados de la prueba", "", "Lo escribe el robot en cada corrida.", "",
              "| Corrida | Datos del | Filas leídas | Sucursales | Platos completos en 3+ cadenas | Observación |", "|---|---|---|---|---|---|"]
    for d in dias:
        if d["ok"]:
            obs = ("SIMULADO. " if d.get("simulado") else "") + ("" if d["fresco"] else "Datos viejos. ") + (f"{len(d['avisos'])} avisos" if d["avisos"] else "")
            lineas.append(f"| {d['corrida']} | {d['fecha_datos']} | {d['filas']:,} | {d['sucursales']:,} | {d['platos_ok']} de {len(d['platos'])} | {obs} |".replace(",", "."))
        else:
            lineas.append(f"| {d['corrida']} | — | — | — | — | {d['error']} |")
    dias_ok = len(datos)
    platos_ok = statistics.median_low([d["platos_ok"] for d in reales]) if reales else 0
    lineas += ["", f"**Días con datos frescos:** {dias_ok} (meta: {META_DIAS} de {DIAS}). **Platos completos, día típico:** {platos_ok} (meta: {META_PLATOS} de 20)."]
    intentos = leer_intentos(carpeta)
    if intentos:
        n = collections.Counter(i[1] for i in intentos)
        lineas += ["", f"**Intentos de lectura:** {len(intentos)}. Con datos: {n['bien']}. Sin respuesta del servidor: {n['sin conexión']}. Rechazados: {n['rechazado']}. Otros problemas: {n['problema']}."]
    if bien:
        u = bien[-1]
        lineas += ["", f"## Platos, con datos del {u['fecha_datos']}" + (" (simulados)" if u.get("simulado") else ""), "",
                   "| Plato | Cocina | Cadenas | Sucursales | Costo para 4 (mediana) | Lo que más falta |", "|---|---|---|---|---|---|"]
        for p in sorted(u["platos"].values(), key=lambda p: (-p["n_cadenas"], p["nombre"])):
            costo = f"${p['costo_mediano']:,}".replace(",", ".") if p["costo_mediano"] else "—"
            lineas.append(f"| {p['nombre']} | {p['cocina']} | {p['n_cadenas']} | {p['sucursales']} | {costo} | {', '.join(p['mas_falta'])} |")
        lineas += ["", "Costo de la cantidad que se usa, no del paquete entero. Fuente: Precios Claros, Base SEPA, CC BY 4.0. Los precios los informa cada comercio."]
    (carpeta.parent / "RESULTADOS.md").write_text("\n".join(lineas) + "\n", encoding="utf-8", newline="\n")


def main(args=None):
    a = argparse.ArgumentParser()
    a.add_argument("--zip")
    a.add_argument("--salida", default=str(RAIZ / "resultados"))
    a.add_argument("--simulado", action="store_true")
    a.add_argument("--programado", action="store_true", help="no corre si ya no hace falta, y que el servidor no conteste no cuenta como error")
    a = a.parse_args(args)
    carpeta = Path(a.salida)
    carpeta.mkdir(parents=True, exist_ok=True)
    ingredientes = json.loads((RAIZ / "datos/ingredientes.json").read_text(encoding="utf-8"))
    platos = json.loads((RAIZ / "datos/platos.json").read_text(encoding="utf-8"))
    ahora = dt.datetime.now(bajar.ARG)
    hoy = ahora.date()
    no = motivo_para_no_correr(carpeta, hoy) if a.programado else None
    if no:
        print("NO HACE FALTA:", no)
        return 0
    inicio = time.time()
    r = dict(corrida=hoy.isoformat(), ok=False, simulado=a.simulado)
    with tempfile.TemporaryDirectory() as tmp:
        ruta, errores, que = a.zip, [], "problema"
        if not ruta:
            # El de hoy sale a la tarde. Antes de esa hora, en su dirección
            # todavía está el de la semana pasada: conviene empezar por ayer.
            for atras in (0, 1) if ahora.hour >= 17 else (1, 2):
                f = hoy - dt.timedelta(days=atras)
                try:
                    ruta = bajar.bajar(bajar.direccion(f), str(Path(tmp) / "dia.zip"))
                    r["bajado_en_seg"] = round(time.time() - inicio)
                    break
                except bajar.Rechazado as e:
                    errores.append(f"Rechazado: {e}")
                    que = "rechazado"
                    break
                except bajar.SinConexion as e:  # es el mismo servidor: otro archivo tampoco va a salir
                    errores.append(str(e))
                    que = "sin conexión"
                    break
                except bajar.NoDisponible as e:
                    errores.append(f"{f}: {e}")
        if not ruta:
            r["error"] = "; ".join(errores)
        else:
            j = juntar(ruta, ingredientes)
            if not j["precios"] or not j["fecha"]:
                r["error"] = "el archivo no trajo precios utilizables: " + "; ".join(j["avisos"][:3])
            else:
                s = resumir(j, ingredientes, platos)
                r.update(ok=True, fecha_datos=j["fecha"], fresco=0 <= (hoy - dt.date.fromisoformat(j["fecha"])).days <= 2,
                         filas=j["filas"], sucursales=len(j["precios"]), sin_ubicacion=sum(x["lat"] is None for x in j["lugares"].values()),
                         cadenas=len({cadena(x[0], x[1], "") for x in j["precios"]}), avisos=j["avisos"],
                         platos_ok=sum(p["n_cadenas"] >= META_CADENAS for p in s["platos"].values()), **s)
    r["segundos"] = round(time.time() - inicio)
    # Una segunda corrida fallida no borra la buena del mismo día.
    destino = carpeta / f"{hoy.isoformat()}.json"
    if r["ok"] or not destino.exists():
        destino.write_text(json.dumps(r, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    if not a.zip:
        anotar(carpeta, ahora, "bien" if r["ok"] else que, r.get("error", ""))
    informe(carpeta)
    print("BIEN" if r["ok"] else "FALLÓ", r.get("error") or f"datos del {r['fecha_datos']}, {r['filas']} filas, {r['platos_ok']} platos completos, {r['segundos']} s")
    return 0 if r["ok"] or (a.programado and que == "sin conexión") else 1


if __name__ == "__main__":
    sys.exit(main())
