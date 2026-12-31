"""Fideos y salsas que Argentina importa de Corea del Sur y del mundo, en toneladas por año.

Naciones Unidas (UN Comtrade), con lo que informa la aduana argentina. Es un servicio
abierto y sin clave. Los fideos son el código 1902.30, donde entran los instantáneos.
"""
import datetime as dt
import json
import time
import urllib.error
import urllib.request

from robot import bajar
from robot.referencia import RAIZ

RUTA = RAIZ / "datos/comercio.json"
URL = "https://comtradeapi.un.org/public/v1/preview/C/A/HS?reporterCode=32&period={}&partnerCode=0,410&cmdCode=190230,210390&flowCode=M&partner2Code=0&motCode=0&customsCode=C00"
CORTE = {"190230": "fideos", "210390": "salsas"}


def leer(anio):
    """Toneladas de Corea y del mundo en un solo pedido."""
    for intento in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(URL.format(anio), headers={"User-Agent": bajar.AGENTE}), timeout=25) as r:
                d = json.loads(r.read())["data"]
            t = {"corea": {}, "mundo": {}}
            for x in d:
                if x["netWgt"]:
                    t["corea" if x["partnerCode"] == 410 else "mundo"][CORTE[x["cmdCode"]]] = round(x["netWgt"] / 1000, 1)
            return t
        except urllib.error.HTTPError as e:
            if e.code != 429 or intento == 4:
                raise
            time.sleep(3 + 2 * intento)


def main():
    d = json.loads(RUTA.read_text(encoding="utf-8")) if RUTA.exists() else {"corea": {}, "mundo": {}, "url": "https://comtradeplus.un.org/"}
    ultimo = dt.datetime.now(bajar.ARG).year - 1
    for a in range(2015, ultimo + 1):
        if str(a) in d["corea"] and a < ultimo - 1:
            continue
        t = leer(a)
        time.sleep(1.5)
        if len(t["corea"]) == len(t["mundo"]) == 2:  # el último año puede no haber salido todavía
            if any(t["corea"][k] > t["mundo"][k] for k in t["corea"]):
                raise ValueError(f"{a}: Corea no puede pesar más que el mundo")
            d["corea"][str(a)], d["mundo"][str(a)] = t["corea"], t["mundo"]
            RUTA.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print("comercio hasta", max(d["corea"]))


if __name__ == "__main__":
    main()
