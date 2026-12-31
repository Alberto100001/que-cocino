import copy
import datetime as dt
import json
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from robot import actualizar, consumo, referencia as r

HOY = dt.date(2027, 1, 20)
GUARDADO = json.loads(r.GUARDADO.read_text(encoding="utf-8"))
CONSUMO = """CONSUMO PER CÁPITA   DE CARNES 2020-2025 (en   Kg)
115,8  111,3  115,9  115,3  111,4  116,5
45,8    43,5   45,0   44,8   46,1   47,7
11,4    12,3   13,5   14,1   14,2   18,9
58,6    55,4   57,3   56,5   51,1   49,9
2020    2021   2022   2023   2024   2025
"""


class Consumo(unittest.TestCase):
    def test_lee_la_tabla(self):
        d = consumo.leer(CONSUMO)
        self.assertEqual((d["anios"][-1], d["vacuna"][-1], d["cerdo"][-1], d["pollo"][-1]), (2025, 49.9, 18.9, 47.7))

    def test_si_no_suma_no_lo_acepta(self):
        with self.assertRaises(ValueError):
            consumo.leer(CONSUMO.replace("49,9", "94,9"))


class Fuentes(unittest.TestCase):
    def test_la_ciudad_elige_el_mes_mas_nuevo(self):
        i = [{"slug": s, "link": s} for s in ("ipcba-ciudad-de-buenos-aires-octubre-de-2026", "ipcba-ciudad-de-buenos-aires-agosto-de-2026-2", "ipcba-indice-de-precios-al-consumidor-enero-de-2027", "otra-cosa")]
        self.assertEqual(r.informe_caba(i)[0], "enero de 2027")

    def test_frena_datos_imposibles(self):
        vieja = GUARDADO["Ciudad"]
        self.assertIs(r.aceptar(vieja, vieja, HOY), vieja)
        for cambio in ({"mes": "marzo de 2027"}, {"mes": "octubre de 2026"}, {"datos": {k: v * 10 for k, v in vieja["datos"].items()}}, {"datos": dict(list(vieja["datos"].items())[:15])},
                       {"datos": dict(zip(vieja["datos"], list(vieja["datos"].values())[1:]))}):  # precios corridos un renglón
            with self.assertRaises(ValueError):
                r.aceptar({**vieja, **cambio}, vieja, HOY)

    def correr(self, hoy, **falla):
        """Corre todo sin internet, en una carpeta aparte."""
        with tempfile.TemporaryDirectory() as t:
            (Path(t) / "datos").mkdir()
            for n in ("ingredientes", "fuentes"):
                (Path(t) / f"datos/{n}.json").write_text((r.RAIZ / f"datos/{n}.json").read_text(encoding="utf-8"), encoding="utf-8")
            class Reloj(dt.datetime):
                @classmethod
                def now(cls, tz=None):
                    return cls(hoy.year, hoy.month, hoy.day, 12)
            def fuente(n):
                return mock.Mock(side_effect=falla[n]) if n in falla else mock.Mock(return_value=copy.deepcopy(GUARDADO[n]))
            with mock.patch.multiple(r, RAIZ=Path(t), GUARDADO=Path(t) / "datos/fuentes.json", bajar_indec=fuente("INDEC"), bajar_caba=fuente("Ciudad"), bajar_ipcva=fuente("IPCVA")), mock.patch.object(r.dt, "datetime", Reloj):
                avisos = r.main()
            return avisos, json.loads((Path(t) / "datos/precios.json").read_text(encoding="utf-8"))

    def test_una_fuente_caida_no_borra_su_dato(self):
        avisos, p = self.correr(HOY, Ciudad=OSError("no responde"))
        self.assertEqual((len(avisos), len(p["fuentes"])), (1, 3))
        self.assertIn("CABA", p["precios"]["morron"])

    def test_un_dato_muy_viejo_se_retira(self):
        """INDEC al día en julio y la Ciudad muda desde noviembre: su precio se va, no engaña."""
        with mock.patch.dict(GUARDADO["INDEC"], mes="mayo de 2027"), mock.patch.dict(GUARDADO["IPCVA"], mes="mayo de 2027"):
            _, p = self.correr(dt.date(2027, 7, 1), Ciudad=OSError("no responde"))
        self.assertNotIn("morron", p["precios"])
        self.assertEqual([f["id"] for f in p["fuentes"]], ["INDEC", "IPCVA"])

    def test_la_alarma(self):
        p = {"fuentes": [{"nombre": n, "mes": "noviembre de 2026"} for n in "abc"]}
        self.assertEqual(actualizar.atrasos(p, 2025, HOY), [])
        self.assertEqual(len(actualizar.atrasos(p, 2025, dt.date(2027, 2, 1))), 3)
        p["fuentes"] = [{"nombre": n, "mes": "octubre de 2027"} for n in "abc"]
        self.assertEqual(len(actualizar.atrasos(p, 2025, dt.date(2027, 11, 20))), 1)


class OtroLector(unittest.TestCase):
    """GitHub lee los PDF con otro programa que la PC: tiene que dar lo mismo."""

    def test_carnes_en_cualquier_orden(self):
        from robot import consumo
        t, v, c, p = "10,0 11,0 12,0 13,0 14,0 15,0", "6,0 6,0 6,0 6,0 6,0 6,0", "1,0 2,0 2,0 3,0 3,0 4,0", "3,0 3,0 4,0 4,0 5,0 5,0"
        a = "2020 2021 2022 2023 2024 2025"
        self.assertEqual(consumo.leer("\n".join((t, p, c, v, a))), consumo.leer("\n".join((v, c, p, t, a))))

    def test_la_segunda_lectura_solo_completa_si_coincide(self):
        from robot.referencia import completar, leer_caba
        self.assertEqual(leer_caba("IPCBA.Noviembre de 2026")[1], "noviembre de 2026")
        self.assertEqual(completar(({"a": 1}, "m"), ({"a": 1, "b": 2}, "m"))[0], {"a": 1, "b": 2})
        self.assertEqual(completar(({"a": 1}, "m"), ({"a": 3, "b": 2}, "m"))[0], {"a": 1})


if __name__ == "__main__":
    unittest.main()
