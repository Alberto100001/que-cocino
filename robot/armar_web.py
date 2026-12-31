"""Junta los datos en web/datos.js, para que la página abra sin servidor."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def main():
    d = {n: json.loads((RAIZ / f"datos/{n}.json").read_text(encoding="utf-8")) for n in ("ingredientes", "platos", "recetas", "precios", "historia", "preguntas", "consumo", "opiniones", "muestra", "codigos", "comercio", "estado", "pantalla", "voz", "en")}
    d["ingredientes"] = {k: {a: v[a] for a in ("nombre", "unidad", "gramos_por_unidad", "dificil") if a in v} for k, v in d["ingredientes"].items()}
    (RAIZ / "web/datos.js").write_text("window.DATOS = " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
