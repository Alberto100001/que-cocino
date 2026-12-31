"""Lee el zip de SEPA: un zip con un zip por comercio, y adentro tres csv
separados por barras. Recorre los precios línea por línea, sin cargarlos."""
import io
import re
import shutil
import tempfile
import zipfile
from pathlib import Path

NECESARIAS = ("id_comercio", "id_bandera", "id_sucursal", "id_producto", "productos_descripcion", "productos_precio_lista")
TOPE = 6 << 30  # bytes por csv: un archivo que se infla más que esto está roto


def _filas(zf, nombre):
    interno = next((n for n in zf.namelist() if n.lower().rsplit("/", 1)[-1] == nombre), None)
    if interno is None:
        raise ValueError(f"falta {nombre}")
    if zf.getinfo(interno).file_size > TOPE:
        raise ValueError(f"{nombre} es demasiado grande")
    with zf.open(interno) as crudo:
        texto = io.TextIOWrapper(crudo, encoding="utf-8-sig", errors="replace", newline="")
        cabecera = [c.strip().lower() for c in texto.readline().rstrip("\r\n").split("|")]
        yield cabecera
        minimo = len(cabecera) // 2
        for linea in texto:
            campos = linea.rstrip("\r\n").split("|")
            if len(campos) > minimo:  # descarta vacías y el pie "Ultima actualización"
                yield campos


def _tabla(zf, nombre):
    filas = _filas(zf, nombre)
    cab = next(filas)
    return [dict(zip(cab, f)) for f in filas]


def fecha_de(nombre):
    m = re.search(r"(20\d\d-\d\d-\d\d)", nombre)
    return m[1] if m else None


def comercios(ruta):
    """Entrega (nombre, fecha, zip abierto) de cada comercio, o (nombre, fecha, error)."""
    with zipfile.ZipFile(ruta) as afuera, tempfile.TemporaryDirectory() as tmp:
        for info in afuera.infolist():
            if not info.filename.lower().endswith(".zip"):
                continue
            nombre = info.filename.rsplit("/", 1)[-1]
            fecha = fecha_de(nombre) or fecha_de(info.filename)
            if not info.file_size:
                yield nombre, fecha, "archivo vacío"
                continue
            copia = Path(tmp) / "comercio.zip"
            try:
                with afuera.open(info) as a, open(copia, "wb") as b:
                    shutil.copyfileobj(a, b, 1 << 20)
                zf = zipfile.ZipFile(copia)
            except (zipfile.BadZipFile, OSError) as e:
                yield nombre, fecha, f"no se pudo abrir: {e}"
                continue
            with zf:
                yield nombre, fecha, zf


def banderas(zf):
    return {(f["id_comercio"], f["id_bandera"]): f.get("comercio_bandera_nombre", "").strip() for f in _tabla(zf, "comercio.csv")}


def sucursales(zf):
    salida = {}
    for f in _tabla(zf, "sucursales.csv"):
        def num(c):
            try:
                return round(float(f.get(c, "").replace(",", ".")), 5)
            except ValueError:
                return None
        lat, lon = num("sucursales_latitud"), num("sucursales_longitud")
        if lat is None or lon is None or not (-56 < lat < -21 and -74 < lon < -53):
            lat = lon = None  # fuera de Argentina: no sirve para "cerca mío"
        salida[(f["id_comercio"], f["id_bandera"], f["id_sucursal"])] = dict(
            nombre=f.get("sucursales_nombre", "").strip(), provincia=f.get("sucursales_provincia", "").strip(),
            localidad=f.get("sucursales_localidad", "").strip(), lat=lat, lon=lon)
    return salida


def productos(zf):
    """Entrega (sucursal, id, descripción, cantidad, unidad, precio)."""
    filas = _filas(zf, "productos.csv")
    cab = next(filas)
    faltan = [c for c in NECESARIAS if c not in cab]
    if faltan:
        raise ValueError("cambió el formato, faltan: " + ", ".join(faltan))
    ic, ib, isu, ip, ide, ipr = (cab.index(c) for c in NECESARIAS)
    ica, iu = (cab.index(c) if c in cab else None for c in ("productos_cantidad_presentacion", "productos_unidad_medida_presentacion"))
    ancho = max(ic, ib, isu, ip, ide, ipr, ica or 0, iu or 0)
    for f in filas:
        if len(f) <= ancho:
            continue
        try:
            precio = float(f[ipr].replace(",", "."))
        except ValueError:
            continue
        if precio > 0:
            yield (f[ic], f[ib], f[isu]), f[ip], f[ide], f[ica] if ica is not None else "", f[iu] if iu is not None else "", precio
