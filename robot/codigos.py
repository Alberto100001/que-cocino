"""El libro de códigos: qué se busca en cada comentario, con las mismas reglas acá y en la página.

Tono: positivo, negativo, mixto o neutro. Lo que se pregunta no cuenta como tono.
Temas (lo que el comentario dice) y funciones (para qué le sirve a quien lo escribe)
siguen la distinción de Merton entre función manifiesta y latente. Un comentario puede
tener varios temas y varias funciones.
"""
import html
import json
import re
import unicodedata
from pathlib import Path

LIBRO = json.loads((Path(__file__).resolve().parent.parent / "datos/codigos.json").read_text(encoding="utf-8"))
armar = lambda rs: re.compile(r"\b(?:" + "|".join(rs) + r")(?!\w)", re.A)  # sólo letras comunes: así da igual acá y en el navegador
TONO = {k: armar(v) for k, v in LIBRO["tono"].items()}
TEMAS = {k: armar(v["r"]) for k, v in LIBRO["temas"].items()}
FUNCIONES = {k: armar(v["r"]) for k, v in LIBRO["funciones"].items()}
FRASE, INTERROGA, PREGUNTA, NIEGA = (re.compile(LIBRO["reglas"][k], re.A) for k in ("frase", "interroga", "pregunta", "niega"))


def limpiar(crudo):
    t = html.unescape(re.sub(r"<[^>]+>", " ", crudo)).replace("’", "'").replace("‘", "'")
    t = "".join(c for c in unicodedata.normalize("NFD", t.lower()) if not unicodedata.combining(c))
    return re.sub(r"[ \t\r\f\v\xa0]+", " ", t).strip()


def es_pregunta(frase):
    """Termina en signo de pregunta. Un "?" suelto tras un elogio es un emoji que el sitio guardó roto."""
    f = frase.rstrip(" .\n")
    if "?" not in f[-6:]:
        return False
    return "¿" in f or bool(re.search(r"[a-z]", f)) and not ((TONO["positivo"].search(f) or "gracias" in f) and re.search(r"[ !.]\?+$|\?\?$", f) and not INTERROGA.search(f))


def tiene(regla, texto):
    return any(not NIEGA.search(texto[max(0, m.start() - 24):m.start()]) for m in regla.finditer(texto))


def codificar(texto):
    frases = [f for f in FRASE.findall(texto) if f.strip()]
    pregunta = [es_pregunta(f) for f in frases]
    dicho = " ".join(f for f, p in zip(frases, pregunta) if not p)
    a, b = tiene(TONO["positivo"], dicho), tiene(TONO["negativo"], dicho)
    temas = [k for k, r in TEMAS.items() if r.search(texto)]
    if any(pregunta) or PREGUNTA.search(texto):
        temas.append("duda")
    return {"tono": "mixto" if a and b else "positivo" if a else "negativo" if b else "neutro", "temas": temas, "funciones": [k for k, r in FUNCIONES.items() if r.search(texto)]}
