import json
import re
import unittest
from pathlib import Path

from robot import codigos, comercio, muestra

RAIZ = Path(__file__).resolve().parent.parent
leer = lambda n: json.loads((RAIZ / f"datos/{n}.json").read_text(encoding="utf-8"))


class Codigos(unittest.TestCase):
    def test_tono(self):
        for texto, tono in {
            "Me salió riquísima, gracias!": "positivo", "Turned out great!": "positivo", "No me gustó": "negativo",
            "The recipe does not work.": "negativo", "Muy rico, pero quedó muy seco": "mixto",
            "¿Queda rica con batata?": "neutro", "Saludos desde Rosario": "neutro",
        }.items():
            self.assertEqual(codigos.codificar(codigos.limpiar(texto))["tono"], tono, texto)

    def test_funciones(self):
        self.assertIn("compartir", codigos.codificar(codigos.limpiar("My husband loved it"))["funciones"])
        self.assertIn("memoria", codigos.codificar(codigos.limpiar("This brings back memories of Korea"))["funciones"])


class Muestra(unittest.TestCase):
    def test_solo_sitios_con_permiso_y_nada_de_texto(self):
        m, r = leer("muestra"), leer("referentes")["sitios"]
        self.assertTrue(m["sitios"])
        for k, s in m["sitios"].items():
            self.assertTrue(r[k]["permiso"], k)
            self.assertGreaterEqual(len(s["c"]), 250, k)
            self.assertEqual(len({x[0] for x in s["c"]}), len(s["c"]), k)
            for x in s["c"]:  # números y códigos, nada que haya escrito una persona
                self.assertTrue(len(x) == 7 and all(isinstance(v, int) for v in [*x[:4], *x[4], *x[5], x[6]]), x)
        for f in ("datos/espera.json", "datos/referentes-espera.json", "web/muestra.js"):
            self.assertIn(f, (RAIZ / ".gitignore").read_text(encoding="utf-8"))
        self.assertTrue(all(v["permiso"] for v in r.values()))

    def test_las_cifras_salen_de_la_muestra(self):
        m = leer("muestra")
        self.assertEqual(json.loads(json.dumps(muestra.estimar(m["sitios"]))), m["cifras"])
        for g in ("", *m["sitios"]):
            self.assertAlmostEqual(sum(m["cifras"]["tono"][t][g][0] for t in m["tonos"]), 100, delta=2)

    def test_el_margen(self):
        """Con comentarios sueltos da el margen de siempre; si los vecinos se repiten, es más ancho."""
        si = lambda x: x[0]
        sueltos, pegados = [[i % 2, i] for i in range(400)], [[i // 5 % 2, i // 5] for i in range(400)]
        self.assertAlmostEqual(muestra.parte(sueltos, si)[1], .049, places=3)
        self.assertGreater(muestra.parte(pegados, si)[1], .10)

    def test_los_nuevos_entran_en_la_misma_proporcion(self):
        class S:
            total = 1

            def pedir(self, ruta):
                return json.dumps([{"id": i} for i in range(1, 5001)])
        a = muestra.sumar(S(), "2026-01-01", .1)
        self.assertTrue(420 < len(a) < 580, len(a))
        self.assertEqual(a, muestra.sumar(S(), "2026-01-01", .1))


class Comercio(unittest.TestCase):
    def test_corea_entra_en_el_mundo(self):
        d = leer("comercio")
        self.assertEqual(sorted(d["corea"]), [str(a) for a in range(2015, 2015 + len(d["corea"]))])
        for a, v in d["corea"].items():
            self.assertTrue(all(0 < v[k] <= d["mundo"][a][k] for k in comercio.CORTE.values()), a)


class Pagina(unittest.TestCase):
    def test_el_avatar_no_lleva_la_foto(self):
        js = (RAIZ / "web/avatar.js").read_text(encoding="utf-8")
        self.assertIsNone(re.search(r"<image|data:image|\.(?:jpe?g|png)", js))
        self.assertEqual([x.name for x in (RAIZ / "web").rglob("*") if x.suffix in (".jpg", ".jpeg", ".png")], [])

    def test_hay_una_imagen_por_gesto(self):
        js = (RAIZ / "web/avatar.js").read_text(encoding="utf-8")
        gestos = set(re.findall(r"(\w+): \[", re.search(r"const GESTOS = \{(.+?)\};", js).group(1)))
        self.assertEqual(gestos, {x.stem for x in (RAIZ / "web/avatar").glob("*.webp")})
        self.assertLessEqual(set(re.findall(r"yo(?:Dice)?\('(\w+)'", (RAIZ / "web/app.js").read_text(encoding="utf-8"))), gestos)


if __name__ == "__main__":
    unittest.main()
