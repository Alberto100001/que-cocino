"""Reconoce qué producto es cada ingrediente y lo lleva a precio por gramo,
mililitro o unidad."""
import re
import unicodedata

UNIDADES = {
    "kg": ("g", 1000), "kgm": ("g", 1000), "kgs": ("g", 1000), "kilo": ("g", 1000), "kilos": ("g", 1000), "k": ("g", 1000),
    "g": ("g", 1), "gr": ("g", 1), "grs": ("g", 1), "grm": ("g", 1), "gramos": ("g", 1), "gramo": ("g", 1), "gs": ("g", 1),
    "l": ("ml", 1000), "lt": ("ml", 1000), "lts": ("ml", 1000), "ltr": ("ml", 1000), "litro": ("ml", 1000), "litros": ("ml", 1000),
    "ml": ("ml", 1), "mlt": ("ml", 1), "cc": ("ml", 1), "cm3": ("ml", 1), "cmq": ("ml", 1),
    "un": ("un", 1), "uni": ("un", 1), "unidad": ("un", 1), "unidades": ("un", 1), "u": ("un", 1), "ud": ("un", 1), "ea": ("un", 1), "doc": ("un", 12), "docena": ("un", 12),
}
MEDIDA = re.compile(r"(?<![\w.,])(\d+(?:[.,]\d+)?)\s*(kgs?|kilos?|grs?|grms?|gramos?|gs?|lts?|litros?|l|ml|cc|cm3|unidades|unidad|uni|un|u|docena)\b")
POR_UNIDAD = re.compile(r"\b(?:x|por) (?:un|uni|unidad|u|atado|planta)\b")
SUELTO = re.compile(r"\bx\s*(\d+)\b")
POR_KILO = re.compile(r"\b(?:x|por|el)\s*(?:1\s*)?(?:kg|kilo|kgm)\b|\bkg\s*$|\bgranel\b")


def normal(s):
    s = unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"\s+", " ", s).strip()


def medida(descripcion, cantidad="", unidad="", quiere=None):
    """(unidad base, cantidad) de lo que se compra, o None. La descripción manda:
    el campo de presentación viene mal cargado con frecuencia."""
    d = normal(descripcion)
    halladas = MEDIDA.findall(d)
    if quiere:  # "caldo 114 grs 12 un": para gramos sirve 114; para unidades, 12
        halladas = [h for h in halladas if (h[1][0] == "u" or h[1] == "docena") == (quiere == "un")] or halladas
    if halladas:
        n, u = halladas[-1]
        base, factor = UNIDADES[u.rstrip(".")] if u in UNIDADES else UNIDADES["gr" if u.startswith("gr") else u.rstrip("s")]
        valor = float(n.replace(",", ".")) * factor
        if valor > 0:
            return base, valor
    if POR_KILO.search(d):
        return "g", 1000.0
    if POR_UNIDAD.search(d):
        return "un", 1.0
    try:
        valor = float(str(cantidad).replace(",", "."))
    except ValueError:
        return None
    u = UNIDADES.get(normal(unidad))
    return (u[0], valor * u[1]) if u and valor > 0 else None


class Elegidor:
    def __init__(self, ingredientes):
        self.ing = ingredientes
        self.reglas = [(k, re.compile(v["incluye"]), re.compile(v["excluye"]) if v["excluye"] else None) for k, v in ingredientes.items()]
        self.memoria = {}

    def _buscar(self, descripcion, cantidad, unidad):
        d = normal(descripcion)
        salida = []
        for k, si, no in self.reglas:
            if not si.search(d) or (no and no.search(d)):
                continue
            quiere = self.ing[k]["unidad"]
            m = medida(descripcion, cantidad, unidad, quiere)
            suelto = SUELTO.search(d) if quiere == "un" and not MEDIDA.search(d) else None
            if suelto:  # "tapas para empanadas x 12", sin decir unidades
                m = "un", float(suelto[1])
            if not m:
                continue
            base, valor = m
            if base == "un" and quiere != "un":
                peso = self.ing[k].get("gramos_por_unidad")
                if not peso:
                    continue
                base, valor = quiere, valor * peso
            elif quiere == "un" and base != "un":
                continue
            # gramos y mililitros se toman como equivalentes (aceite, salsa, miel)
            if quiere != "un" and not 1 <= valor <= 30000 or quiere == "un" and not 1 <= valor <= 360:
                continue
            salida.append((k, valor))
        return tuple(salida)

    def __call__(self, descripcion, cantidad="", unidad=""):
        clave = (descripcion, cantidad, unidad)
        r = self.memoria.get(clave)
        if r is None:
            r = self.memoria[clave] = self._buscar(*clave)
        return r
