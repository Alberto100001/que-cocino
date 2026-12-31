"""Baja el archivo diario de precios oficiales (SEPA, Precios Claros).

Se identifica como robot. Si el servidor lo rechaza (401/403) no insiste ni se
hace pasar por un navegador: lo informa y termina.
"""
import datetime as dt
import shutil
import time
import urllib.error
import urllib.request
import zipfile

ARG = dt.timezone(dt.timedelta(hours=-3))
AGENTE = "que-cocino-robot/0.1 (lectura diaria de datos abiertos)"
BASE = "https://datos.produccion.gob.ar/dataset/6f47ec76-d1ce-4e34-a7e1-621fe9b1d0b5/resource"
# datetime.weekday(): lunes = 0. Direcciones de la ficha oficial en datos.gob.ar.
ARCHIVOS = [
    ("0a9069a9-06e8-4f98-874d-da5578693290", "lunes"),
    ("9dc06241-cc83-44f4-8e25-c9b1636b8bc8", "martes"),
    ("1e92cd42-4f94-4071-a165-62c4cb2ce23c", "miercoles"),
    ("d076720f-a7f0-4af8-b1d6-1b99d5a90c14", "jueves"),
    ("91bc072a-4726-44a1-85ec-4a8467aad27e", "viernes"),
    ("b3c3da5d-213d-41e7-8d74-f23fda0a3c30", "sabado"),
    ("f8e75128-515a-436e-bf8d-5c63a62f2005", "domingo"),
]


class Rechazado(Exception):
    """El servidor no permite la lectura automática."""


class NoDisponible(Exception):
    """No respondió, o lo que mandó no sirve."""


class SinConexion(NoDisponible):
    """El servidor ni siquiera contestó."""


def direccion(fecha):
    recurso, dia = ARCHIVOS[fecha.weekday()]
    return f"{BASE}/{recurso}/download/sepa_{dia}.zip"


def bajar(url, destino, intentos=2, espera=20, corte=45):
    ultimo, clase = None, NoDisponible
    for n in range(intentos):
        try:
            pedido = urllib.request.Request(url, headers={"User-Agent": AGENTE})
            with urllib.request.urlopen(pedido, timeout=corte) as r, open(destino, "wb") as f:
                shutil.copyfileobj(r, f, 1 << 20)
            if not zipfile.is_zipfile(destino):
                raise NoDisponible("el archivo no es un zip válido")
            return destino
        except urllib.error.HTTPError as e:
            if e.code in (401, 403):
                raise Rechazado(f"el servidor respondió {e.code}") from e
            ultimo, clase = f"el servidor respondió {e.code}", NoDisponible
        except NoDisponible as e:
            ultimo, clase = str(e), NoDisponible
        except OSError as e:
            ultimo, clase = f"sin conexión: {getattr(e, 'reason', e)}", SinConexion
        if n + 1 < intentos:
            time.sleep(espera * (n + 1))
    raise clase(ultimo)
