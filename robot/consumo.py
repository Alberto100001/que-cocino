"""Consumo de carnes por persona, del informe anual de la Secretaría de Agricultura.

El enlace se busca en la página de Ganadería, así el informe del año que viene
entra solo. La tabla tiene cuatro renglones (total, aviar, porcina, vacuna) y
sus años: se acepta únicamente si las tres carnes suman el total, año por año.

    python -m robot.consumo
"""
import json
import re

from robot.referencia import RAIZ, numero, texto_pdf, traer

PAGINA = "https://www.argentina.gob.ar/agricultura/ganaderia"


def leer(texto):
    """{"anios": [...], "vacuna": [...], "cerdo": [...], "pollo": [...]}"""
    renglones = [l.strip() for l in texto.splitlines() if l.strip()]
    for i, l in enumerate(renglones):
        anios = [int(a) for a in re.findall(r"\b20\d\d\b", l)]
        if len(anios) < 6 or re.sub(r"[\d\s]", "", l) or anios != list(range(anios[0], anios[0] + len(anios))):
            continue
        filas = [[numero(x) for x in re.findall(r"\d+,\d+", r)] for r in renglones[max(0, i - 8):i]]
        filas = [f for f in filas if len(f) == len(anios)][-4:]
        filas.sort(key=lambda f: -f[0])  # el total primero: cada programa lee la tabla en otro orden
        if len(filas) == 4 and all(abs(t - a - b - c) < .35 for t, a, b, c in zip(*filas)):
            # La vacuna es la mayor de las tres al principio de la serie; el cerdo, la menor.
            cerdo, pollo, vacuna = sorted(filas[1:], key=lambda f: f[0])
            return {"anios": anios, "vacuna": vacuna, "cerdo": cerdo, "pollo": pollo}
    raise ValueError("el informe de consumo cambió de formato")


def bajar(url):
    contenido = traer(url)
    for modo in ("-table", "-layout", "-raw"):  # la suma dice si se leyó bien
        try:
            return dict(leer(texto_pdf(contenido, modo)), url=url)
        except ValueError as e:
            error = e
    raise error


def main():
    enlaces = re.findall(r'href="([^"]*consumo[^"]*carnes[^"]*\.pdf)"', traer(PAGINA).decode("utf-8", "replace"))
    if not enlaces:
        raise ValueError("no encontré el informe de consumo")
    d = max((bajar(u) for u in dict.fromkeys(enlaces)), key=lambda d: d["anios"][-1])
    ruta = RAIZ / "datos/consumo.json"
    antes = json.loads(ruta.read_text(encoding="utf-8")).get("anios", [0]) if ruta.exists() else [0]
    if d["anios"][-1] < antes[-1]:
        raise ValueError(f"el informe publicado es más viejo ({d['anios'][-1]}) que el guardado ({antes[-1]})")
    d["fuente"] = "Secretaría de Agricultura, Ganadería y Pesca"
    ruta.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print("consumo hasta", d["anios"][-1])


if __name__ == "__main__":
    main()
