"""Qué dice la gente de cada plato en la página de un referente de su cocina.

Lee el puntaje que publica la página y sus comentarios, y guarda sólo cuentas:
a cuántos les gustó, cuántos preguntan y
de qué ingredientes hablan. No guarda nombres ni textos.

Respeta el robots.txt y hace un pedido por segundo. Un sitio sin permiso no va
a la página publicada: queda en web/muestra.js, que no se sube.

    python -m robot.opiniones             # sólo sitios con permiso
    python -m robot.opiniones --muestra   # también los que esperan permiso
"""
import datetime as dt
import json
import re
import sys
import time
import urllib.parse
import urllib.request
import urllib.robotparser
from concurrent.futures import ThreadPoolExecutor

from robot import bajar, codigos
from robot.referencia import RAIZ

PAGINAS = 12  # de 100 comentarios, los más nuevos primero

# De qué se habla: [nombre, nombre en inglés, cómo aparece, ingredientes de la app].
HABLAN = [
    ["mondongo", "tripe", r"mondongo|tripa gorda|tripe", []], ["batata", "sweet potato", r"batatas?|sweet potato\w*", ["batata"]], ["panceta", "bacon", r"panceta|bacon|pancetta", ["panceta"]],
    ["chorizo", "chorizo", r"chorizos?", ["chorizo_colorado"]], ["zapallo", "pumpkin", r"zapallo\w*|calabaza\w*|pumpkin|squash", ["zapallo"]], ["maíz", "corn", r"maiz|maices|choclos?|corn", ["maiz_blanco", "choclo"]],
    ["porotos", "beans", r"porotos?|caraotas?|beans?", ["porotos_alubia", "porotos_negros"]], ["papa", "potato", r"papas?|patatas?|potato(?:es)?", ["papa"]], ["cebolla", "onion", r"cebollas?|onions?", ["cebolla", "cebolla_morada"]],
    ["ajo", "garlic", r"ajos?|garlic", ["ajo"]], ["huevo", "egg", r"huevos?|eggs?", ["huevo"]], ["leche", "milk", r"leche|milk", ["leche"]], ["harina", "flour", r"harinas?|flour|maicena|cornstarch|potato starch", ["harina", "harina_garbanzo", "harina_arepas", "fecula"]],
    ["levadura", "yeast", r"levaduras?|yeast", ["levadura"]], ["queso", "cheese", r"quesos?|muzzarella|mozzarella|cheese", ["muzzarella", "queso_rallado"]], ["horno", "oven", r"horno|oven", []], ["freezer", "freezer", r"freez\w*|frizer|congel\w+|frozen", []],
    ["sal", "salt", r"sal|salad[oa]s?|salt|salty", []], ["azúcar", "sugar", r"azucar|sugar", ["azucar"]], ["salsa de soja", "soy sauce", r"salsa de soja|soy sauce|tamari", ["soja"]], ["gochujang", "gochujang", r"gochujang|kochujang|pepper paste", ["gochujang"]],
    ["kimchi", "kimchi", r"kimchi|kimchee", ["kimchi"]], ["carne", "beef", r"carnes?|beef|ribeye|sirloin|steak", ["carne_picada", "bife", "guiso_corte", "falda", "milanesa_corte", "matambre"]], ["cerdo", "pork", r"cerdo|chancho|pork", ["cerdo_corte", "panceta", "chorizo_colorado"]], ["pollo", "chicken", r"pollo|chicken", ["pollo_pechuga", "pollo_pata"]],
    ["arroz", "rice", r"arroz|rice", ["arroz"]], ["mirin", "mirin", r"mirin", []], ["dashi", "dashi", r"dashi", ["caldo"]], ["sake", "sake", r"sake", []], ["jengibre", "ginger", r"jengibre|ginger", []], ["sésamo", "sesame", r"sesamo|sesame", ["aceite_sesamo"]],
    ["pera", "pear", r"peras?|pears?", []], ["manzana", "apple", r"manzanas?|apples?", []], ["pan rallado", "breadcrumbs", r"pan rallado|panko|bread ?crumbs", ["pan_rallado"]], ["aceite", "oil", r"aceites?|oil", ["aceite"]], ["palta", "avocado", r"paltas?|aguacates?|avocados?", ["palta"]],
    ["mayonesa", "mayonnaise", r"mayonesa|mayo|mayonnaise", ["mayonesa"]], ["cilantro", "cilantro", r"cilantro|coriander", ["cilantro"]], ["limón", "lemon", r"limon(?:es)?|limas?|lemons?|limes?", ["limon"]], ["zanahoria", "carrot", r"zanahorias?|carrots?", ["zanahoria"]], ["espinaca", "spinach", r"espinacas?|spinach", ["espinaca"]],
    ["hongos", "mushrooms", r"hongos?|champi\w+|mushrooms?", []], ["comino", "cumin", r"comino|cumin", ["comino"]], ["pasas", "raisins", r"pasas(?: de uva)?|raisins?", []], ["aceitunas", "olives", r"aceitunas?|olives?", ["aceitunas"]], ["miel", "honey", r"miel|honey", ["miel"]],
    ["lentejas", "lentils", r"lentejas?|lentils?", ["lentejas"]], ["garbanzos", "chickpeas", r"garbanzos?|chickpeas?", ["harina_garbanzo"]], ["freidora de aire", "air fryer", r"freidora de aire|air ?fr\w+", []]]

NO_SON = {"horno", "freezer", "freidora de aire", "sal", "aceite"}  # se habla de esto, pero no es un ingrediente que falte


def clasificar(texto):
    """Con el mismo libro de códigos que la muestra: "bien" si algo le gustó, "duda" si pregunta."""
    c = codigos.codificar(texto)
    return ({"bien"} if c["tono"] in ("positivo", "mixto") else set()) | ({"duda"} if "duda" in c["temas"] else set())


def contar(textos, ingredientes):
    n = {"bien": 0, "duda": 0}
    hablan = {}
    for t in textos:
        for k in clasificar(t):
            n[k] += 1
        for nombre, en, r, claves in HABLAN:
            if re.search(rf"\b(?:{r})\b", t):
                hablan.setdefault(nombre, [nombre, en, 0, 1 if set(claves) & set(ingredientes) else 0 if nombre not in NO_SON else -1])[2] += 1
    return n, sorted(hablan.values(), key=lambda x: -x[2])


class Sitio:
    def __init__(self, base):
        self.base, self.reglas = base, urllib.robotparser.RobotFileParser()
        self.reglas.parse(self.pedir("/robots.txt", True).decode("utf-8", "replace").splitlines())

    def pedir(self, ruta, libre=False):
        url = self.base + ruta
        if not libre and not self.reglas.can_fetch(bajar.AGENTE, url):
            raise PermissionError(f"el sitio no permite leer {ruta}")
        time.sleep(0 if libre else 1)
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": bajar.AGENTE}), timeout=30) as r:
            self.total, self.cuantos = r.headers.get("X-WP-TotalPages"), int(r.headers.get("X-WP-Total") or 0)
            return r.read()

    def puntaje(self, ruta):
        def hallar(o):
            for v in (o.values() if isinstance(o, dict) else o if isinstance(o, list) else ()):
                yield from hallar(v)
            if isinstance(o, dict) and isinstance(o.get("aggregateRating"), dict):
                yield o["aggregateRating"]
        pagina = self.pedir(ruta).decode("utf-8", "replace")
        for m in re.findall(r"<script[^>]*ld\+json[^>]*>(.*?)</script>", pagina, re.S):
            try:
                for x in hallar(json.loads(m)):
                    votos = int(float(x.get("ratingCount") or x.get("reviewCount") or 0))
                    if votos and 0 < float(x["ratingValue"]) <= 5:
                        return round(float(x["ratingValue"]), 2), votos
            except (ValueError, KeyError):
                continue
        raise ValueError(f"{ruta} no trae puntaje")

    def comentarios(self, post):
        """Los de la gente, sin las respuestas (casi todas son de quien escribe la página)."""
        salida, p = [], 1
        while p <= PAGINAS:
            d = json.loads(self.pedir(f"/wp-json/wp/v2/comments?post={post}&parent=0&per_page=100&page={p}&_fields=content"))
            salida += [codigos.limpiar(x["content"]["rendered"]) for x in d]
            if p >= int(self.total or 1):
                break
            p += 1
        return [t for t in salida if len(t) > 3]


def referentes():
    """Los sitios que se leen. Los que esperan permiso están en un archivo que no se publica."""
    r = {"sitios": {}, "platos": {}}
    for f in ("datos/referentes.json", "datos/referentes-espera.json"):
        if (RAIZ / f).exists():
            d = json.loads((RAIZ / f).read_text(encoding="utf-8"))
            r["sitios"].update(d["sitios"])
            r["platos"].update(d["platos"])
    return r


def leer(muestra=False, ver=None):
    R = referentes()
    ING = {p["id"]: p["ingredientes"] for p in json.loads((RAIZ / "datos/platos.json").read_text(encoding="utf-8"))}
    platos, avisos = {}, []

    def recorrer(s):
        try:
            S = Sitio(R["sitios"][s]["url"])
        except Exception as e:
            return avisos.append(f"{s}: {type(e).__name__} {e}"[:160])
        for plato, (de, post, ruta) in R["platos"].items():
            if de != s:
                continue
            try:
                estrellas, votos = S.puntaje(ruta)
                if not post:
                    post = json.loads(S.pedir("/wp-json/wp/v2/posts?_fields=id&slug=" + urllib.parse.quote(ruta.strip("/").split("/")[-1])))[0]["id"]
                textos = S.comentarios(post)
                if ver is not None:
                    ver.extend((plato, t) for t in textos)
                temas, hablan = contar(textos, ING[plato])
                platos[plato] = {"sitio": s, "post": post, "ruta": ruta, "estrellas": estrellas, "votos": votos, "leidos": len(textos), "temas": temas, "hablan": hablan[:6]}
            except Exception as e:
                avisos.append(f"{plato}: {type(e).__name__} {e}"[:160])

    with ThreadPoolExecutor(4) as hilos:
        list(hilos.map(recorrer, [s for s, v in R["sitios"].items() if v["permiso"] or muestra]))
    sitios = {p["sitio"] for p in platos.values()}
    platos = {p: platos[p] for p in R["platos"] if p in platos}
    return {"actualizado": dt.datetime.now(bajar.ARG).date().isoformat(), "sitios": {k: {a: v[a] for a in ("nombre", "url", "idioma", "permiso")} for k, v in R["sitios"].items() if k in sitios}, "platos": platos}, avisos


def main(muestra=False):
    ruta = RAIZ / "datos/opiniones.json"
    todo, avisos = leer(muestra)
    si = {k for k, v in referentes()["sitios"].items() if v["permiso"]}
    publico = {**todo, "sitios": {k: v for k, v in todo["sitios"].items() if k in si}, "platos": {k: v for k, v in todo["platos"].items() if v["sitio"] in si}}
    # Lo que no se pudo leer hoy conserva lo último que se leyó bien.
    if ruta.exists():
        antes = json.loads(ruta.read_text(encoding="utf-8"))
        publico["platos"] = {**{k: v for k, v in antes["platos"].items() if v["sitio"] in si}, **publico["platos"]}
        publico["sitios"] = {**{k: v for k, v in antes["sitios"].items() if k in si}, **publico["sitios"]}
    if not publico["platos"]:
        raise ValueError(f"no se leyó ninguna opinión: {avisos}")
    ruta.write_text(json.dumps(publico, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    if muestra:
        (RAIZ / "web/muestra.js").write_text("Object.assign(window.DATOS, " + json.dumps({"opiniones": todo, "muestra": json.loads((RAIZ / "datos/espera.json").read_text(encoding="utf-8"))}, ensure_ascii=False, separators=(",", ":")) + ");\n", encoding="utf-8", newline="\n")
    print(len(todo["platos"]), "platos con opiniones,", sum(p["leidos"] for p in todo["platos"].values()), "comentarios")
    return avisos


if __name__ == "__main__":
    for a in main("--muestra" in sys.argv):
        print("AVISO", a)
