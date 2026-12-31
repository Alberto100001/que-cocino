"""Arma los precios de referencia de la app con tres fuentes oficiales.

INDEC (6 regiones), Instituto de Estadística de la Ciudad de Buenos Aires e
IPCVA (carne en AMBA, Rosario y Córdoba). Un ingrediente sin precio oficial
queda sin precio: no se estima ni se inventa.

    python -m robot.referencia          # baja lo último y reescribe datos/precios.json
"""
import datetime as dt
import json
import re
import subprocess
import tempfile
import unicodedata
import urllib.request
from pathlib import Path

from robot import bajar, xls

RAIZ = Path(__file__).resolve().parent.parent
REGIONES = {"CABA": "Ciudad de Buenos Aires", "GBA": "Gran Buenos Aires", "PAMPEANA": "Pampeana (Córdoba, Santa Fe, resto de Buenos Aires, La Pampa, Entre Ríos)",
            "NEA": "Noreste", "NOA": "Noroeste", "CUYO": "Cuyo", "PATAGONIA": "Patagonia"}
INDEC = "https://www.indec.gob.ar/ftp/cuadros/economia/sh_ipc_precios_promedio.xls"
INFLACION = "https://www.indec.gob.ar/ftp/cuadros/economia/sh_ipc_aperturas.xls"
HISTORIA = 37  # meses que se guardan: tres años y uno para comparar
CABA_INDICE = "https://www.estadisticaciudad.gob.ar/eyc/wp-json/wp/v2/publicacion?search=ipcba&per_page=10&orderby=date"
GUARDADO = RAIZ / "datos/fuentes.json"  # lo último que se leyó bien de cada fuente
IPCVA_PAGINA = "https://www.ipcva.com.ar/"
MESES = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split()

# ingrediente: (nombre en la planilla, cuántos g, ml o unidades trae ese precio)
DEL_INDEC = {
    "carne_picada": ("carne picada comun", 1000), "milanesa_corte": ("nalga", 1000), "guiso_corte": ("paleta", 1000), "pescado_blanco": ("filet de merluza fresco", 1000),
    "papa": ("papa", 1000), "batata": ("batata", 1000), "cebolla": ("cebolla", 1000), "zapallo": ("zapallo anco", 1000), "tomate": ("tomate redondo", 1000),
    "limon": ("limon", 1000), "naranja": ("naranja", 1000), "harina": ("harina de trigo comun", 1000), "arroz": ("arroz blanco simple", 1000),
    "huevo": ("huevos de gallina", 12), "leche": ("leche fresca entera", 1000), "manteca": ("manteca", 200), "azucar": ("azucar", 1000), "aceite": ("aceite de girasol", 1500)}
DE_CABA = {
    "carne_picada": ("carne picada", 1000), "milanesa_corte": ("nalga|cuadrada", 1000), "guiso_corte": ("paleta", 1000), "papa": ("papa blanca", 1000), "batata": ("batata", 1000),
    "cebolla": ("cebolla comun", 1000), "morron": ("morron rojo", 1000), "zanahoria": ("zanahoria", 1000), "zapallo": ("zapallo", 1000), "zapallito": ("zapallitos", 1000),
    "tomate": ("tomate redondo|tomate perita", 1000), "limon": ("limon", 1000), "naranja": ("naranja", 1000), "harina": ("harina de trigo comun", 1000), "arroz": ("arroz blanco simple", 1000),
    "lentejas": ("lentejas secas", 500), "pan_rallado": ("pan rallado/rebozador", 500), "tapas_empanada": ("tapas para empanadas", 12), "tomate_triturado": ("salsa a base de tomate", 340),
    "huevo": ("huevos de gallina", 12), "queso_rallado": ("queso rallado", 120), "leche": ("leche comun entera", 1000), "manteca": ("manteca", 200), "azucar": ("azucar blanca", 1000),
    "aceite": ("aceite de girasol", 1500), "mayonesa": ("mayonesa comun", 500)}
DEL_IPCVA = {"carne_picada": "picada comun|picada especial", "milanesa_corte": "nalga|bola de lomo|cuadrada", "bife": "bife angosto|cuadril", "guiso_corte": "roast beef|osobuco|paleta",
             "falda": "falda|roast beef", "matambre": "matambre"}


def simple(s):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFD", str(s).lower()).encode("ascii", "ignore").decode()).strip()


def numero(s):
    return float(s.replace(".", "").replace(",", "."))


def traer(url):
    pedido = urllib.request.Request(url, headers={"User-Agent": bajar.AGENTE})
    with urllib.request.urlopen(pedido, timeout=45) as r:
        return r.read()


def texto_pdf(contenido, modo="-raw"):
    """Con -raw cada producto queda en su renglón con su precio. Los modos que
    rearman columnas corren los precios un lugar según la versión del programa."""
    with tempfile.TemporaryDirectory() as t:
        pdf, txt = Path(t) / "a.pdf", Path(t) / "a.txt"
        pdf.write_bytes(contenido)
        if subprocess.run(["pdftotext", modo, "-enc", "UTF-8", str(pdf), str(txt)], capture_output=True).returncode == 0 and txt.exists():
            return txt.read_text(encoding="utf-8", errors="replace")
    raise ValueError("no se pudo leer el PDF")


def leer_indec(contenido):
    """{región: {nombre simple: precio}}, y el mes del último dato."""
    h = xls.hojas(contenido)
    salida, region_de = {}, {"gba": "GBA", "pampeana": "PAMPEANA", "noreste": "NEA", "noroeste": "NOA", "cuyo": "CUYO", "patagonia": "PATAGONIA"}
    mes = None
    for hoja, primera in (("Nacional", 1), ("GBA", 0)):
        H = h[hoja]
        ancho, alto = max(c for _, c in H), max(f for f, _ in H)
        titulos = {c: simple(H[f, c]) for f in range(6) for c in range(ancho + 1) if isinstance(H.get((f, c)), str) and simple(H[f, c]) in MESES}
        ultima = max(titulos)
        # El título dice el período completo: "Junio 2017- Noviembre 2026".
        titulo = simple(H[0, 0])
        periodo = re.findall(r"(" + "|".join(MESES) + r") (?:de )?(20\d\d)", titulo)
        if not periodo or periodo[-1][0] != titulos[ultima]:
            raise ValueError(f"INDEC cambió el formato: {titulo[-60:]}")
        mes = f"{periodo[-1][0]} de {periodo[-1][1]}"
        for f in range(6, alto + 1):
            nombre, precio = H.get((f, primera)), H.get((f, ultima))
            if isinstance(nombre, str) and isinstance(precio, float):
                r = region_de.get(simple(H.get((f, 0))), None) if primera else "GBA"
                if r:
                    salida.setdefault(r, {})[simple(nombre)] = precio
    return salida, mes


def leer_historia(contenido, contenido_ipc):
    """Los últimos meses de cada precio y de la inflación, por región.

    {"meses": ["2023-11", ...], "ipc": {región: [...]}, "precios": {región: {nombre simple: [...]}}}
    """
    h = xls.hojas(contenido)
    region_de = {"gba": "GBA", "pampeana": "PAMPEANA", "noreste": "NEA", "noroeste": "NOA", "cuyo": "CUYO", "patagonia": "PATAGONIA"}
    precios, meses = {}, None
    for hoja, primera in (("Nacional", 1), ("GBA", 0)):
        H = h[hoja]
        columnas = sorted(c for (f, c), v in H.items() if f == 3 and isinstance(v, str) and simple(v) in MESES)[-HISTORIA:]
        m, a = re.findall(r"(" + "|".join(MESES) + r") (?:de )?(20\d\d)", simple(H[0, 0]))[-1]
        fin = int(a) * 12 + MESES.index(m)
        estos = [f"{(fin - i) // 12}-{(fin - i) % 12 + 1:02d}" for i in range(len(columnas) - 1, -1, -1)]
        # Si faltara una columna, los títulos no coincidirían con el calendario.
        if [MESES[int(x[5:]) - 1] for x in estos] != [simple(H[3, c]) for c in columnas] or (meses and meses != estos):
            raise ValueError(f"INDEC: los meses de {hoja} no son corridos")
        meses = estos
        for f in range(6, max(f for f, _ in H) + 1):
            nombre, r = H.get((f, primera)), region_de.get(simple(H.get((f, 0)))) if primera else "GBA"
            valores = [H.get((f, c)) for c in columnas]
            if isinstance(nombre, str) and r and isinstance(valores[-1], float):
                precios.setdefault(r, {})[simple(nombre)] = [v if isinstance(v, float) else None for v in valores]
    H, ipc, region = xls.hojas(contenido_ipc)["Índices aperturas"], {}, None
    # Las fechas vienen como número de serie de Excel, contado desde el 30/12/1899.
    fecha = {c: (dt.date(1899, 12, 30) + dt.timedelta(days=int(v))).strftime("%Y-%m") for (f, c), v in H.items() if f == 5 and isinstance(v, float)}
    donde = {v: c for c, v in fecha.items()}
    for f in range(5, max(f for f, _ in H) + 1):
        t = simple(H.get((f, 0), ""))
        if t.startswith("region "):
            region = region_de.get(t[7:])
        elif t == "nivel general" and region:
            ipc.setdefault(region, [H[f, donde[m]] for m in meses])
    if len(ipc) != 6:
        raise ValueError(f"INDEC: inflación de {len(ipc)} regiones")
    return {"meses": meses, "ipc": ipc, "precios": precios}


def leer_caba(texto):
    """{nombre simple: precio del envase que figura en DE_CABA}, y el mes."""
    # 330 gramos de tapas son las 12 unidades de la receta.
    envase = {n: 330 if n == "tapas para empanadas" else por for nombres, por in DE_CABA.values() for n in nombres.split("|")}
    precios = {}
    for l in texto.splitlines():
        m = re.fullmatch(r"(.+?) (\d+(?:,\d+)?) (kilo|litro|gramos|cm3|unidades)s? ([\d.]+,\d\d)", simple(l))
        n = m and next((n for n in envase if (m[1] + " ").startswith(n + " ")), None)
        if n and n not in precios:
            trae = numero(m[2]) * (1000 if m[3] in ("kilo", "litro") else 1)
            # Si cambió el tamaño del paquete, se lleva al de siempre.
            precios[n] = round(numero(m[4]) * envase[n] / trae, 2)
    # La tapa lleva el mes en que se publicó; el de los precios es "IPCBA. Noviembre de 2026".
    m = re.search(r"ipcba\. ?(" + "|".join(MESES) + r") de (20\d\d)", simple(texto))
    return precios, f"{m[1]} de {m[2]}" if m else None


def leer_ipcva(texto):
    """{ciudad: {corte: precio}}: la tercera columna de precios es la del mes."""
    salida, ciudad, mes = {}, None, None
    for l in texto.splitlines():
        s = simple(l)
        m = re.search(r"precios por cortes al consumidor en \$/kg (amba|rosario|cordoba)", s)
        if m:
            ciudad = m[1]
        m = re.search(r"([a-z]+)[^a-z0-9]*(\d\d) mes ant", s)
        if m and m[1] in MESES:
            mes = f"{m[1]} de 20{m[2]}"
        m = re.match(r"(.+?) \$ ?([\d,]+) \$ ?([\d,]+) \$ ?([\d,]+) ", s)
        if m and ciudad:
            salida.setdefault(ciudad, {}).setdefault(m[1], float(m[4].replace(",", "")))
    return salida, mes


def juntar(indec, mes_i, caba, mes_c, ipcva, mes_v):
    """{ingrediente: {región: [mínimo, máximo, [fuentes]]}} por g, ml o unidad."""
    p = {}

    def sumar(ing, region, valor, por, fuente):
        x = p.setdefault(ing, {}).setdefault(region, [valor / por, valor / por, []])
        x[0], x[1] = min(x[0], valor / por), max(x[1], valor / por)
        if fuente not in x[2]:
            x[2].append(fuente)

    for ing, (nombre, por) in DEL_INDEC.items():
        for r, d in indec.items():
            v = next((d[n] for n in d if n == nombre or n.startswith(nombre + " ")), None)
            if v:
                sumar(ing, r, v, por, f"INDEC, {mes_i}")
    for ing, (nombres, por) in DE_CABA.items():
        for n in nombres.split("|"):
            if n in caba:
                sumar(ing, "CABA", caba[n], por, f"Ciudad de Buenos Aires, {mes_c}")
    for ciudad, regiones in (("amba", ("CABA", "GBA")), ("rosario", ("PAMPEANA",)), ("cordoba", ("PAMPEANA",))):
        for ing, cortes in DEL_IPCVA.items():
            for n in cortes.split("|"):
                for r in regiones:
                    if n in ipcva.get(ciudad, {}):
                        sumar(ing, r, ipcva[ciudad][n], 1000, f"IPCVA, {mes_v}")
    return {i: {r: [round(a, 4), round(b, 4), f] for r, (a, b, f) in d.items()} for i, d in p.items()}


def comparar(texto, hoy):
    """{ciudad: {corte: [hace un año, mes anterior, este mes]}} del informe del IPCVA."""
    salida, ciudad = {}, None
    for l in texto.splitlines():
        s = simple(l)
        m = re.search(r"precios por cortes al consumidor en \$/kg (amba|rosario|cordoba)", s)
        ciudad = m[1] if m else ciudad
        m = re.match(r"(.+?) \$ ?([\d,]+) \$ ?([\d,]+) \$ ?([\d,]+) ", s)
        if m and ciudad and abs(float(m[4].replace(",", "")) - hoy.get(ciudad, {}).get(m[1], -9)) < 1:
            salida.setdefault(ciudad, {}).setdefault(m[1], [float(x.replace(",", "")) for x in m.groups()[1:]])
    return salida


def armar_historia(h, cortes):
    """Serie mensual por ingrediente; donde no hay, los tres puntos del IPCVA."""
    series, puntos = {}, {}
    for ing, (nombre, por) in {**DEL_INDEC, "_pollo": ("pollo entero", 1000)}.items():
        for r, d in h["precios"].items():
            v = next((d[n] for n in d if n == nombre or n.startswith(nombre + " ")), None)
            if v:
                series.setdefault(ing, {})[r] = [None if x is None else round(x / por, 4) for x in v]
    for ciudad, regiones in (("amba", ("GBA",)), ("rosario", ("PAMPEANA",)), ("cordoba", ("PAMPEANA",))):
        for ing, nombres in DEL_IPCVA.items():
            for r in regiones:
                if r not in series.get(ing, {}):
                    puntos.setdefault(ing, {}).setdefault(r, []).extend(cortes[ciudad][n] for n in nombres.split("|") if n in cortes.get(ciudad, {}))
    puntos = {i: {r: [round(sum(x[j] for x in v) / len(v) / 1000, 4) for j in range(3)] for r, v in d.items() if v} for i, d in puntos.items()}
    return {"meses": h["meses"], "ipc": {r: [round(x, 1) for x in v] for r, v in h["ipc"].items()}, "series": series, "puntos": {i: d for i, d in puntos.items() if d}}


def orden(mes):
    """"noviembre de 2026" como número, para comparar meses."""
    m, a = mes.split(" de ")
    return int(a) * 12 + MESES.index(m)


def informe_caba(indice):
    """La publicación del mes más nuevo del índice: (mes, página)."""
    salida = []
    for x in indice:
        m = re.search(r"-(" + "|".join(MESES) + r")-de-(20\d\d)(?:-\d+)?$", x["slug"])
        if m:
            salida.append((f"{m[1]} de {m[2]}", x["link"]))
    if not salida:
        raise ValueError("la Ciudad cambió su índice de publicaciones")
    return max(salida, key=lambda x: orden(x[0]))


def antiguedad(mes, hoy):
    """Meses que pasaron desde el mes del dato."""
    m, a = mes.split(" de ")
    return (hoy.year - int(a)) * 12 + hoy.month - 1 - MESES.index(m)


def bajar_indec():
    planilla = traer(INDEC)
    datos, mes = leer_indec(planilla)
    if len(datos) != 6:
        raise ValueError(f"INDEC trajo {len(datos)} regiones")
    return {"mes": mes, "url": INDEC, "datos": datos, "historia": leer_historia(planilla, traer(INFLACION))}


def completar(firme, otra):
    """Xpdf (en la PC) y Poppler (en GitHub) ordenan distinto, y a uno se le escapan renglones.
    La otra lectura suma lo que falta sólo si coincide en todo lo que las dos tienen."""
    (a, mes), (b, mes_b) = firme, otra
    if a and mes == mes_b and all(b[k] == a[k] for k in a if k in b):
        a = {**b, **a}
    return a, mes


def bajar_caba():
    esperado, pagina = informe_caba(json.loads(traer(CABA_INDICE)))
    pdf = re.findall(r"https?://[^\"\s<>]*ir_20\d\d_\d+\.pdf", traer(pagina).decode("utf-8", "replace"))
    if not pdf:
        raise ValueError(f"la página de {esperado} no tiene el informe")
    contenido = traer(pdf[0])
    datos, mes = completar(*(leer_caba(texto_pdf(contenido, m)) for m in ("-raw", "-layout")))
    if len(datos) < 24 or mes != esperado:
        raise ValueError(f"la Ciudad cambió el formato: {len(datos)} precios de {mes}, esperaba {esperado}")
    return {"mes": mes, "url": pdf[0], "datos": datos}


def bajar_ipcva():
    m = re.findall(r'https://api[^"]*Mensual[^"]*[Pp]recios[^"]*\.pdf', traer(IPCVA_PAGINA).decode("utf-8", "replace"))
    if not m:
        raise ValueError("no encontré el informe del IPCVA")
    url = m[0].replace(" ", "%20")
    informe = texto_pdf(traer(url))
    datos, mes = leer_ipcva(informe)
    if len(datos) != 3 or not mes:
        raise ValueError(f"el IPCVA cambió el formato: {len(datos)} ciudades, {mes}")
    return {"mes": mes, "url": url, "datos": datos, "cortes": comparar(informe, datos)}


def aceptar(nueva, vieja, hoy):
    """Frena un dato imposible: del futuro, más viejo que el guardado o con saltos absurdos."""
    if not 0 <= antiguedad(nueva["mes"], hoy) <= 6:
        raise ValueError(f"mes raro: {nueva['mes']}")
    if vieja:
        if orden(nueva["mes"]) < orden(vieja["mes"]):
            raise ValueError(f"publicaron {nueva['mes']}, más viejo que {vieja['mes']}")
        planos = [{(a, b): x for a, d in f["datos"].items() for b, x in (d.items() if isinstance(d, dict) else [("", d)])} for f in (nueva, vieja)]
        saltos = [planos[0][k] / planos[1][k] for k in planos[0] if planos[1].get(k)]
        # Producto por producto: si las filas se corrieran un lugar, el promedio no lo mostraría.
        if len(saltos) < len(planos[1]) * .7 or sum(.55 < x < 1.8 for x in saltos) < len(saltos) * .85:
            raise ValueError("los precios no se parecen a los del informe anterior")
    return nueva


def main():
    ing = json.loads((RAIZ / "datos/ingredientes.json").read_text(encoding="utf-8"))
    hoy, avisos, F = dt.datetime.now(bajar.ARG).date(), [], {}
    guardado = json.loads(GUARDADO.read_text(encoding="utf-8")) if GUARDADO.exists() else {}
    for n, leer in (("INDEC", bajar_indec), ("Ciudad", bajar_caba), ("IPCVA", bajar_ipcva)):
        try:
            F[n] = aceptar(leer(), guardado.get(n), hoy)
        except Exception as e:  # sigue con lo último bueno de esa fuente
            avisos.append(f"{n}: {type(e).__name__} {e}"[:200])
            # Pasados seis meses, un precio viejo ya engaña más de lo que ayuda.
            if n in guardado and antiguedad(guardado[n]["mes"], hoy) <= 6:
                F[n] = guardado[n]
    if "INDEC" not in F:
        raise ValueError(f"sin INDEC no reescribo los precios: {avisos}")
    nada = {"mes": "", "url": "", "datos": {}, "cortes": {}}
    i, c, v = F["INDEC"], F.get("Ciudad", nada), F.get("IPCVA", nada)
    p = juntar(i["datos"], i["mes"], c["datos"], c["mes"], v["datos"], v["mes"])
    if len(p) < (27 if len(F) == 3 else 18) or not set(p) <= set(ing):
        raise ValueError(f"no reescribo los precios: sólo {len(p)} ingredientes")
    fichas = {"INDEC": ("INDEC", "precios al consumidor e inflación por región"),
              "Ciudad": ("Instituto de Estadística y Censos de la Ciudad de Buenos Aires", "precios medios de alimentos"),
              "IPCVA": ("IPCVA", "cortes de carne en AMBA, Rosario y Córdoba")}
    salida = dict(regiones=REGIONES, precios=p, fuentes=[dict(id=n, nombre=fichas[n][0], detalle=fichas[n][1], mes=F[n]["mes"], url=F[n]["url"]) for n in fichas if n in F])
    GUARDADO.write_text(json.dumps(F, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    (RAIZ / "datos/precios.json").write_text(json.dumps(salida, ensure_ascii=False, indent=1), encoding="utf-8", newline="\n")
    (RAIZ / "datos/historia.json").write_text(json.dumps(armar_historia(i["historia"], v["cortes"]), ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    print(len(p), "ingredientes con precio;", " | ".join(f"{n} {f['mes']}" for n, f in F.items()))
    return avisos


if __name__ == "__main__":
    main()
