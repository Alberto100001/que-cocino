import datetime as dt
import io
import json
import random
import re
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest import mock

from robot import bajar, leer, prueba
from robot.elegir import Elegidor, medida

RAIZ = Path(__file__).resolve().parent.parent
ING = json.loads((RAIZ / "datos/ingredientes.json").read_text(encoding="utf-8"))
PLATOS = json.loads((RAIZ / "datos/platos.json").read_text(encoding="utf-8"))
CAB = "id_comercio|id_bandera|id_sucursal|id_producto|productos_ean|productos_descripcion|productos_cantidad_presentacion|productos_unidad_medida_presentacion|productos_marca|productos_precio_lista|productos_precio_referencia|productos_cantidad_referencia|productos_unidad_medida_referencia|productos_precio_unitario_promo1|productos_leyenda_promo1|productos_precio_unitario_promo2|productos_leyenda_promo2"


def comercio(c, bandera, nombre, sucursales, productos, cab=CAB, bom=True, fin="\r\n"):
    b = io.BytesIO()
    pie = ["", "Ultima actualización: 2026-12-30T01:05:08-03:00"]
    def csv(filas):
        return (("\ufeff" if bom else "") + fin.join(filas + pie)).encode()
    with zipfile.ZipFile(b, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("comercio.csv", csv(["id_comercio|id_bandera|comercio_cuit|comercio_razon_social|comercio_bandera_nombre|comercio_bandera_url", f"{c}|{bandera}|1|X|{nombre}|u"]))
        z.writestr("sucursales.csv", csv(["id_comercio|id_bandera|id_sucursal|sucursales_nombre|sucursales_latitud|sucursales_longitud|sucursales_localidad|sucursales_provincia"] + [f"{c}|{bandera}|{s}|S{s}|-34.6|-58.4|CABA|AR-C" for s in sucursales]))
        z.writestr("productos.csv", csv([cab] + [f"{c}|{bandera}|{s}|{i}|1|{d}|1|UNI|M|{p}|{p}|1|KG||||" for s in sucursales for i, (d, p) in enumerate(productos)]))
    return b.getvalue()


def dia(ruta, comercios, fecha="2026-12-30"):
    with zipfile.ZipFile(ruta, "w") as z:
        z.writestr(f"{fecha}/", b"")
        z.writestr(f"{fecha}/sepa_2_comercio-sepa-36_{fecha}_01-05-08.zip", b"")
        for c, datos in comercios:
            z.writestr(f"{fecha}/sepa_1_comercio-sepa-{c}_{fecha}_09-05-11.zip", datos)
    return ruta


FAINA = [("HARINA DE GARBANZO X 500 GRS", 2000), ("ACEITE GIRASOL NATURA X 1.5 LT", 4500), ("PIMIENTA NEGRA MOLIDA X 25 GR", 1500)]


class Medidas(unittest.TestCase):
    def test_medidas(self):
        for d, espera in {"HARINA 0000 X 1 KG": ("g", 1000), "Aceite girasol 1,5 lt": ("ml", 1500), "CARNE PICADA ESPECIAL X KG": ("g", 1000),
                          "HUEVOS BLANCOS X 12 UN": ("un", 12), "Salsa de soja 150cc": ("ml", 150), "LENTEJAS 400 GRS.": ("g", 400), "PAPA NEGRA KG": ("g", 1000)}.items():
            self.assertEqual(medida(d), espera, d)
        self.assertEqual(medida("PALTA HASS", "1", "UNI"), ("un", 1))
        self.assertIsNone(medida("PALTA HASS", "", ""))


class Reconocer(unittest.TestCase):
    def setUp(self):
        self.e = Elegidor(ING)

    def test_reconoce(self):
        for d, k in {"CARNE PICADA ESPECIAL X KG": "carne_picada", "HARINA PAN MAIZ BLANCO PRECOCIDA X 1 KG": "harina_arepas", "MATAMBRE VACUNO X KG": "matambre",
                     "Porotos negros Egran 500 g": "porotos_negros", "FILET DE MERLUZA X KG": "pescado_blanco", "SALSA DE SOJA X 500 ML": "soja",
                     "HUEVOS COLOR X 12 UN": "huevo", "Tapas para empanadas criollas x 12 un": "tapas_empanada", "CEBOLLA MORADA X KG": "cebolla_morada",
                     "MAIZ PISADO BLANCO 400 G": "maiz_blanco", "PATA MUSLO DE POLLO X KG": "pollo_pata", "ACEITE DE SESAMO 250 ML": "aceite_sesamo",
                     "QUESO MUZZARELLA X KG": "muzzarella", "PURE DE TOMATE 520 G": "tomate_triturado", "TOMATE REDONDO X KG": "tomate", "CHOCLO X UNIDAD": "choclo", "FILET DE SALMON BLANCO X KG": "pescado_blanco"}.items():
            r = [x for x, _ in self.e(d)]
            self.assertEqual(r, [k], d)
        self.assertEqual(self.e("CALDO DE VERDURA EN CUBOS 114 GRS 12 UN"), (("caldo", 114),))
        self.assertEqual(self.e("ROAST BEEF DE NOVILLO", "1", "KG"), (("guiso_corte", 1000), ("falda", 1000)))  # la medida puede venir sólo en el campo

    def test_trampas(self):
        """Errores reales de las pruebas anteriores con las webs."""
        for d in ("SUPREMAS DE POLLO APANADAS X KG", "FILET DE MERLUZA REBOZADO X 500 GR", "PAPAS FRITAS LAYS PANCETA 77 GRS", "TORTILLA CON CHORIZO COLORADO 470 G",
                  "NACHOS MAIZ BLANCO 200 GR", "REBOZADOR MEZCLA DE HARINAS GARBANZO 500 G", "RAMEN SABOR KIMCHI 120 G", "PAPAS SABOR PANCETA 50 G",
                  "HUEVO DE PASCUA 100 G", "PICADA SURTIDA X 250 GR WEISS", "LENTEJAS SECAS REMOJADAS ARCOR LATA X 300 GRS", "PIMIENTO MORRONES ENTE.COM. MORIXE LAT 130 GRM",
                  "HARINA CON LEVADURA PAN PUREZA X 1 KG", "LOMO DE CERDO FETEADO PALADINI X 120 GRS", "LECHE DE COCO 400 ML", "AGUA SABORIZADA LIMON 1.5 LT", "MATAMBRE ARROLLADO COCIDO X KG", "SALSA PARA ENSALADA CILANTRO 250 ML"):
            self.assertEqual(self.e(d), (), d)

    def test_por_unidad(self):
        self.assertEqual(self.e("TAPAS DE EMPANADA ROTISERA LA SANTIAGUENA X 12"), (("tapas_empanada", 12),))
        self.assertEqual(self.e("PALTA HASS X UN", "1", "UNI"), (("palta", 200),))


class Datos(unittest.TestCase):
    def test_platos(self):
        self.assertEqual(len(PLATOS), 20)
        for p in PLATOS:
            self.assertEqual(p["porciones"], 4)
            for i, q in p["ingredientes"].items():
                self.assertIn(i, ING)
                self.assertGreater(q, 0)
            if "pescado_blanco" in p["ingredientes"]:  # va crudo
                self.assertRegex(p["nota"], r"-20 °C")
        for v in ING.values():
            re.compile(v["incluye"]), re.compile(v["excluye"])


class Corrida(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.d = Path(t.name)
        self.salida = self.d / "resultados"

    def correr(self, *args):
        with mock.patch("builtins.print"):
            codigo = prueba.main(["--salida", str(self.salida), *args])
        return codigo, json.loads(next(self.salida.glob("20*.json")).read_text(encoding="utf-8"))

    def test_plato_completo_y_costo(self):
        z = dia(self.d / "a.zip", [("10", comercio("10", "1", "Carrefour", ["1", "2"], FAINA)), ("12", comercio("12", "1", "Coto", ["5"], FAINA, bom=False)),
                                   ("15", comercio("15", "1", "DIA", ["9"], FAINA[:2], fin="\n")), ("9", comercio("9", "2", "Disco", ["1"], FAINA))])
        codigo, r = self.correr("--zip", str(z))
        f = r["platos"]["faina"]
        self.assertEqual((codigo, f["n_cadenas"], f["sucursales"]), (0, 3, 4))
        self.assertEqual(f["cadenas"], ["Carrefour", "Coto", "Disco"])
        self.assertEqual(f["costo_mediano"], 250 * 4 + 60 * 3 + 2 * 60)
        self.assertEqual(r["fecha_datos"], "2026-12-30")
        self.assertEqual(r["avisos"], ["sepa_2_comercio-sepa-36_2026-12-30_01-05-08.zip: archivo vacío"])
        self.assertIn("Fainá", (self.d / "RESULTADOS.md").read_text(encoding="utf-8"))

    def test_precio_absurdo_se_descarta(self):
        raro = [("HARINA DE GARBANZO X 500 GRS", 20)] + FAINA[1:]
        z = dia(self.d / "a.zip", [(c, comercio(c, "1", c, ["1"], FAINA)) for c in ("10", "12", "15")] + [("13", comercio("13", "1", "X", ["1"], raro))])
        _, r = self.correr("--zip", str(z))
        self.assertEqual(r["platos"]["faina"]["n_cadenas"], 3)
        self.assertEqual(r["ingredientes"]["harina_garbanzo"]["descartados"], 1)

    def test_lo_envasado_caro_no_tapa_lo_comun(self):
        p = {("1", "1", str(i)): {("zanahoria", "a"): (1.5, 1500, 1000), ("zanahoria", "b"): (15.7, 6299, 400), ("zanahoria", "c"): (16.0, 4000, 250)} for i in range(4)}
        mejor, _, fuera = prueba.limpiar(p)
        self.assertEqual(mejor["1", "1", "0"]["zanahoria"][3], "a")
        self.assertEqual(fuera["zanahoria"], 8)

    def test_cambio_de_formato_no_tumba_el_resto(self):
        z = dia(self.d / "a.zip", [("10", comercio("10", "1", "Carrefour", ["1"], FAINA, cab=CAB.replace("productos_precio_lista", "precio"))), ("12", comercio("12", "1", "Coto", ["1"], FAINA))])
        codigo, r = self.correr("--zip", str(z))
        self.assertEqual(codigo, 0)
        self.assertTrue(any("cambió el formato" in a for a in r["avisos"]))
        self.assertEqual(r["platos"]["faina"]["cadenas"], ["Coto"])

    def test_rechazo_se_informa_y_no_insiste(self):
        import urllib.error
        with mock.patch("urllib.request.urlopen", side_effect=urllib.error.HTTPError("u", 403, "x", {}, None)) as m:
            codigo, r = self.correr()
        self.assertEqual((codigo, r["ok"], m.call_count), (1, False, 1))
        self.assertIn("Rechazado", r["error"])

    def test_sin_conexion_reintenta_y_termina(self):
        with mock.patch("urllib.request.urlopen", side_effect=OSError("corte")) as m, mock.patch("time.sleep"):
            codigo, r = self.correr()
        self.assertEqual((codigo, m.call_count), (1, 2))
        self.assertIn("sin conexión", r["error"])

    def test_fallo_no_borra_la_corrida_buena(self):
        z = dia(self.d / "a.zip", [("12", comercio("12", "1", "Coto", ["1"], FAINA))])
        self.correr("--zip", str(z))
        with mock.patch("urllib.request.urlopen", side_effect=OSError("corte")), mock.patch("time.sleep"):
            codigo, r = self.correr()
        self.assertEqual((codigo, r["ok"]), (1, True))

    def a_las(self, hora, dia=31):
        m = mock.patch("robot.prueba.dt", wraps=dt)
        falso = m.start()
        self.addCleanup(m.stop)
        falso.datetime.now.return_value = dt.datetime(2026, 12, dia, hora, 17, tzinfo=bajar.ARG)

    def test_programado_no_molesta_de_mas(self):
        import urllib.error
        self.a_las(20)
        with mock.patch("urllib.request.urlopen", side_effect=OSError("corte")) as m, mock.patch("time.sleep"):
            self.assertEqual(self.correr("--programado")[0], 0)  # que no conteste es un resultado, no un error
            self.correr("--programado")
            self.assertEqual(m.call_count, 4)
        with mock.patch("urllib.request.urlopen", side_effect=urllib.error.HTTPError("u", 403, "x", {}, None)) as m:
            self.assertEqual(self.correr("--programado")[0], 1)
            self.correr("--programado")
            self.assertEqual(m.call_count, 1)
        self.assertEqual([i[1] for i in prueba.leer_intentos(self.d / "resultados")], ["sin conexión", "sin conexión", "rechazado"])

    def test_programado_para_con_el_dato_y_al_terminar(self):
        self.a_las(20)
        c = self.d / "otra"
        c.mkdir()
        (c / "2026-12-31.json").write_text('{"ok": true, "fresco": true}', encoding="utf-8")
        self.assertIn("ya está", prueba.motivo_para_no_correr(c, dt.date(2026, 12, 31)))
        (c / "2026-12-31.json").write_text('{"ok": true, "fresco": false}', encoding="utf-8")
        self.assertIsNone(prueba.motivo_para_no_correr(c, dt.date(2026, 12, 31)))
        prueba.anotar(c, dt.datetime(2026, 12, 31, 14), "sin conexión", "a, b")
        self.assertIsNone(prueba.motivo_para_no_correr(c, dt.date(2027, 1, 6)))
        self.assertIn("terminó", prueba.motivo_para_no_correr(c, dt.date(2027, 1, 7)))

    def test_a_la_manana_empieza_por_el_de_ayer(self):
        for hora, esperado in ((8, "sepa_miercoles"), (20, "sepa_jueves")):
            self.a_las(hora)
            with mock.patch("robot.bajar.bajar", side_effect=bajar.SinConexion("x")) as m:
                self.correr()
            self.assertIn(esperado, m.call_args_list[0].args[0])

    def test_direccion_por_dia(self):
        self.assertTrue(bajar.direccion(dt.date(2026, 12, 31)).endswith("sepa_jueves.zip"))
        self.assertEqual(len({r for r, _ in bajar.ARCHIVOS}), 7)


if __name__ == "__main__":
    unittest.main()
