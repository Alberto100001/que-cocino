"""Actualiza cuántas veces se leyó cada pregunta de datos/preguntas.json.

Usa la interfaz oficial de Stack Exchange (sitio Seasoned Advice). Guarda sólo
el número de lecturas: los textos de la gente no se copian, los resúmenes son propios.

    python -m robot.preguntas
"""
import datetime as dt
import gzip
import json
import urllib.request

from robot import bajar
from robot.referencia import RAIZ

API = "https://api.stackexchange.com/2.3/questions/{}?site=cooking&pagesize=100"


def main():
    ruta = RAIZ / "datos/preguntas.json"
    d = json.loads(ruta.read_text(encoding="utf-8"))
    pedido = urllib.request.Request(API.format(";".join(str(p["id"]) for p in d["lista"])), headers={"User-Agent": bajar.AGENTE, "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(pedido, timeout=45) as r:
        cuerpo = r.read()
    if cuerpo[:2] == b"\x1f\x8b":
        cuerpo = gzip.decompress(cuerpo)
    vistas = {i["question_id"]: i["view_count"] for i in json.loads(cuerpo)["items"]}
    faltan = [p["id"] for p in d["lista"] if p["id"] not in vistas]
    if faltan:
        raise SystemExit(f"No reescribo: estas preguntas ya no están en el foro: {faltan}")
    for p in d["lista"]:
        p["vistas"] = vistas[p["id"]]
    d["actualizado"] = dt.datetime.now(bajar.ARG).date().isoformat()
    ruta.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print(len(vistas), "preguntas,", sum(vistas.values()), "lecturas")


if __name__ == "__main__":
    main()
