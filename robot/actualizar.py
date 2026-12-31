"""Actualiza todo lo que la página cuenta. Lo corre el robot dos veces por semana.

Cada fuente va por separado: si una no responde, queda su último dato bueno
con su fecha. Si alguna se atrasa demasiado, termina con error para que GitHub
mande un mail; la página igual se publica con lo que haya.

    python -m robot.actualizar            # actualiza
    python -m robot.actualizar --alarma   # sólo dice si algo quedó viejo
"""
import datetime as dt
import json
import sys

from robot import armar_web, bajar, comercio, consumo, muestra, opiniones, preguntas, referencia

ESTADO = referencia.RAIZ / "datos/estado.json"


def atrasos(precios, anio_consumo, hoy):
    """Fuentes que ya tendrían que haber publicado algo más nuevo."""
    viejas = [f"{f['nombre']} quedó en {f['mes']}" for f in precios["fuentes"] if referencia.antiguedad(f["mes"], hoy) > 2]
    if len(precios["fuentes"]) < 3:
        viejas.append("hay una fuente de precios menos")
    # El informe anual sale a mitad del año siguiente.
    if (hoy.year - anio_consumo) * 12 + hoy.month > 24 + 10:
        viejas.append(f"el consumo de carnes quedó en {anio_consumo}")
    return viejas


def main():
    hoy = dt.datetime.now(bajar.ARG).date()
    leer = lambda n: json.loads((referencia.RAIZ / f"datos/{n}.json").read_text(encoding="utf-8"))
    if "--alarma" in sys.argv:
        viejas = atrasos(leer("precios"), leer("consumo")["anios"][-1], hoy)
        raise SystemExit("Para mirar: " + "; ".join(viejas) if viejas else 0)
    avisos = []
    for nombre, paso in (("precios", referencia.main), ("preguntas", preguntas.main), ("consumo", consumo.main), ("opiniones", opiniones.main), ("muestra", muestra.main), ("comercio", comercio.main)):
        try:
            avisos += paso() or []
        except (Exception, SystemExit) as e:  # una fuente caída no frena a las demás
            avisos.append(f"{nombre}: {type(e).__name__} {e}"[:200])
    for a in avisos:
        print("AVISO", a)
    ESTADO.write_text(json.dumps({"revisado": hoy.isoformat(), "avisos": avisos}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    armar_web.main()


if __name__ == "__main__":
    main()
