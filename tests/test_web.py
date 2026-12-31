import json
import re
import unittest
from pathlib import Path

from robot import armar_web, referencia

RAIZ = Path(__file__).resolve().parent.parent
D = {n: json.loads((RAIZ / f"datos/{n}.json").read_text(encoding="utf-8")) for n in ("ingredientes", "platos", "recetas", "precios", "historia", "preguntas", "consumo", "opiniones", "muestra", "codigos", "comercio", "estado", "pantalla", "voz", "en")}


class Voz(unittest.TestCase):
    def test_espanol_neutro(self):
        """Lo lee gente de varios países: ni «tenés» ni «cortá» ni «agregala»."""
        permitidas = set("está estás así más además después detrás demás país inglés japonés ahí sí qué sé mí esté puré ají terminé límite través jamás fainá aquí allí café maní quizás interés carré será serás podrá dirá habrá verás vas dará irá".split())
        final = re.compile(r"\b[a-zñáéíóú]+(?:ás|és|ís|á|é|í)\b", re.I)
        pegado = re.compile(r"\b(?:agreg|cort|dej|sac|mezcl|pas|prob|cocin|dor|sec|tap|lav|sum|cont|sorprend|pon|serv|cubr|escurr|sacud|herv)[aei](?:me|nos|les?|l[ao]s?)\b", re.I)
        fuentes = {n: (RAIZ / n).read_text(encoding="utf-8") for n in ("datos/recetas.json", "datos/preguntas.json", "datos/pantalla.json", "web/index.html", "web/app.js", "web/leer.js")}
        for n, s in fuentes.items():
            malas = {m.lower() for m in final.findall(s)} - permitidas | {m.lower() for m in pegado.findall(s)} | {m.lower() for m in re.findall(r"\b(?:vos|recién|heladera|freidora de aire)\b", s if n.startswith("datos/re") or n.startswith("datos/pr") else "")}
            self.assertEqual(malas, set(), n)


class Datos(unittest.TestCase):
    def test_todo_ingrediente_se_puede_marcar(self):
        en_pantalla = [k for v in D["pantalla"]["grupos"].values() for k in v]
        self.assertEqual(sorted(en_pantalla), sorted(D["ingredientes"]))
        self.assertLessEqual(set(D["pantalla"]["siempre"]) | set(D["pantalla"]["cortos"]), set(D["ingredientes"]))

    def test_cada_receta_usa_todo_lo_que_se_compra(self):
        """En cada forma de cocción, lo que nombran los pasos suma lo que pide el plato."""
        self.assertEqual({p["id"] for p in D["platos"]}, set(D["recetas"]))
        for p in D["platos"]:
            receta = D["recetas"][p["id"]]
            for forma in receta["cocciones"] or [None]:
                pide = {**p["ingredientes"], **(receta["cocciones"].get(forma) or {})}
                usa = dict.fromkeys(pide, 0)
                for paso in receta["pasos"]:
                    texto = paso["texto"] if isinstance(paso["texto"], str) else paso["texto"][forma]
                    for ing, parte in re.findall(r"\{(\w+)(?:=(\d+))?\}", texto):
                        if ing not in ("agua", "sal", "n"):
                            self.assertIn(ing, pide, (p["id"], forma))
                            usa[ing] += int(parte) if parte else pide[ing]
                self.assertEqual(usa, pide, (p["id"], forma))

    def test_el_ingles_dice_lo_mismo(self):
        """Mismos platos, pasos, cantidades y tiempos en los dos idiomas."""
        en, campos = D["en"], lambda t: sorted(re.findall(r"\{[^}]+\}|\d+ °C", t))
        self.assertEqual(set(en["ingredientes"]), set(D["ingredientes"]))
        self.assertEqual(set(en["contables"]), set(D["pantalla"]["contables"]))
        self.assertEqual(set(en["grupos"]), set(D["pantalla"]["grupos"]))
        self.assertEqual(set(en["regiones"]), set(D["precios"]["regiones"]))
        self.assertLessEqual({p["cocina"] for p in D["platos"]}, set(en["cocinas"]))
        for p in D["platos"]:
            es, ing = D["recetas"][p["id"]]["pasos"], en["platos"][p["id"]]
            self.assertEqual(("nota" in p), ("nota" in ing), p["id"])
            self.assertEqual(len(es), len(ing["pasos"]), p["id"])
            for a, b in zip(es, ing["pasos"]):
                if isinstance(a["texto"], str):
                    self.assertEqual(campos(a["texto"]), campos(b["texto"]), (p["id"], a["titulo"]))
                else:
                    self.assertEqual({f: campos(t) for f, t in a["texto"].items()}, {f: campos(t) for f, t in b["texto"].items()}, (p["id"], a["titulo"]))
        for a, b in zip(D["voz"]["sectores"], en["voz"]["sectores"]):
            self.assertEqual(len(a["temas"]), len(b["temas"]))
        self.assertEqual(len(D["voz"]["ficha"]), len(en["voz"]["ficha"]))

    def test_pescado_crudo_avisa(self):
        for p in ("ceviche_clasico", "ceviche_mixto"):
            self.assertIn("-20 °C", D["recetas"][p]["pasos"][0]["texto"])

    def test_precios_razonables(self):
        for i, regiones in D["precios"]["precios"].items():
            self.assertIn(i, D["ingredientes"])
            for r, (a, b, fuentes) in regiones.items():
                self.assertIn(r, D["precios"]["regiones"])
                self.assertTrue(0 < a <= b <= a * 2.5, (i, r, a, b))
                self.assertTrue(fuentes and all(" de 20" in f for f in fuentes))

    def test_la_historia_termina_en_el_precio_de_hoy(self):
        """El último mes de cada serie tiene que caer dentro del precio rastreado, y no faltar ningún mes."""
        h = D["historia"]
        self.assertEqual(len(set(h["meses"])), 37)
        self.assertEqual(set(h["ipc"]), set(D["precios"]["regiones"]) - {"CABA"})
        for i, d in h["series"].items():
            for r, v in d.items():
                self.assertTrue(len(v) == 37 and all(v), (i, r))
                if i[0] != "_":
                    a, b, _ = D["precios"]["precios"][i][r]
                    self.assertTrue(a - .001 <= v[-1] <= b + .001, (i, r, a, v[-1], b))
        # El carrito que compara zonas necesita estos productos en las seis.
        for i in ("carne_picada", "_pollo", "papa", "harina", "arroz", "huevo", "leche", "aceite", "azucar"):
            self.assertEqual(set(h["series"][i]), set(h["ipc"]), i)

    def test_el_consumo_suma(self):
        c = D["consumo"]
        self.assertEqual({len(c[k]) for k in ("vacuna", "cerdo", "pollo")}, {len(c["anios"])})
        self.assertTrue(all(80 < sum(x) < 150 for x in zip(c["vacuna"], c["cerdo"], c["pollo"])))

    def test_los_textos_no_nombran_fechas(self):
        """Un mes o un año escrito a mano en la página queda viejo solo."""
        js = (RAIZ / "web/app.js").read_text(encoding="utf-8")
        js = re.sub(r"const MESES = .*", "", re.sub(r"(?m)^\s*//.*$", "", js)).replace("20\\d\\d", "")
        self.assertEqual(re.findall(r"\b(?:20[12]\d|" + "|".join(referencia.MESES) + r")\b", js.lower()), [])

    def test_nada_se_declara_dos_veces(self):
        """Un nombre repetido deja la página en blanco."""
        js = (RAIZ / "web/app.js").read_text(encoding="utf-8")
        nombres = re.findall(r"(?m)^  (?:const|let|function) (\w+)", js)
        self.assertEqual(sorted({n for n in nombres if nombres.count(n) > 1}), [])

    def test_las_opiniones_tienen_permiso(self):
        r, o = json.loads((RAIZ / "datos/referentes.json").read_text(encoding="utf-8")), D["opiniones"]
        self.assertTrue(o["platos"])
        self.assertLessEqual(set(r["platos"]), {p["id"] for p in D["platos"]})
        for s in o["sitios"]:
            self.assertTrue(r["sitios"][s]["permiso"], s)
        for p, x in o["platos"].items():
            self.assertIn(x["sitio"], o["sitios"], p)
            self.assertTrue(0 < x["estrellas"] <= 5 and x["votos"] > 0 and max(x["temas"].values()) <= x["leidos"], p)
        self.assertIn("web/muestra.js", (RAIZ / ".gitignore").read_text(encoding="utf-8"))

    def test_las_preguntas_estan_completas(self):
        ids = {p["id"] for p in D["platos"]}
        for q in D["preguntas"]["lista"]:
            self.assertTrue(q["vistas"] > 0 and set(q["platos"]) <= ids and q["tema"] in D["preguntas"]["temas"], q["id"])
            self.assertTrue(len(q["p"]) == len(q["r"]) == 2 and all(q["p"] + q["r"]) and q["p"][0] != q["p"][1], q["id"])

    def test_sin_hornalla_no_se_usa_el_fuego(self):
        for plato, formas in D["pantalla"]["sin_hornalla"].items():
            for f in formas:
                t = " ".join(x["texto"] if isinstance(x["texto"], str) else x["texto"][f] for x in D["recetas"][plato]["pasos"]).lower()
                self.assertIsNone(re.search(r"herv|sartén|\bolla\b|fuego|salte|dorá |\bcociná\b", t), plato)

    def test_la_voz_trae_su_ficha(self):
        self.assertEqual(sum(s["n"] for s in D["voz"]["sectores"]), 770)
        self.assertTrue(any("iPhone" in f for f in D["voz"]["ficha"]))

    def test_la_pagina_esta_al_dia(self):
        antes = (RAIZ / "web/datos.js").read_text(encoding="utf-8")
        armar_web.main()
        self.assertEqual(antes, (RAIZ / "web/datos.js").read_text(encoding="utf-8"))


class Lectura(unittest.TestCase):
    def test_caba_usa_el_mes_de_los_precios(self):
        p, mes = referencia.leer_caba("::: Diciembre de 2026\nIPCBA. Noviembre de 2026\nPapa blanca 1 kilo 3.193,38\nPaleta-fiambre 1 kilo 15.610,90\nPan rallado/rebozador paquete x 400 gramos 1.600,00\n")
        self.assertEqual((p, mes), ({"papa blanca": 3193.38, "pan rallado/rebozador": 2000.0}, "noviembre de 2026"))

    def test_ipcva_usa_la_columna_del_mes(self):
        t = """Tabla 3: Precios por cortes al consumidor en $/Kg AMBA
Cortes   Noviembre´25   Octubre´26   Noviembre´26   Mes ant.
Falda   $ 8,408   $ 11,357   $ 11,584   2.0%  17.8%"""
        p, mes = referencia.leer_ipcva(t)
        self.assertEqual((p, mes), ({"amba": {"falda": 11584.0}}, "noviembre de 2026"))

    def test_sin_precio_oficial_no_se_inventa(self):
        p = referencia.juntar({"GBA": {"papa": 2000.0}}, "x", {}, "x", {}, "x")
        self.assertEqual(set(p), {"papa"})
