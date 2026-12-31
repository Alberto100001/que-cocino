import unittest

from robot.codigos import limpiar
from robot.opiniones import clasificar, contar


class Opiniones(unittest.TestCase):
    def test_grupos(self):
        for texto, grupos in {
            "Me salió riquísima, gracias!": {"bien"},
            "Turned out great, will make again": {"bien"},
            "¿Se puede hacer con papa?": {"duda"},
            "Salió espectacular ??": {"bien"},  # emoji que el sitio guardó roto
            "Hoy la hice y salió muy rico ?. Gracias": {"bien"},
            "No me salió rica": set(),
            "¿Queda rica con batata?": {"duda"},
            "Could I use beef?": {"duda"},
            "Saludos desde Rosario": set(),
        }.items():
            self.assertEqual(clasificar(limpiar(texto)), grupos, texto)

    def test_de_que_hablan(self):
        """Marca lo que la receta no lleva, y no confunde "soy" con soja."""
        n, h = contar([limpiar("Le puse batata y papa"), limpiar("Soy de Salta y va con <b>batata</b>")], ["papa"])
        self.assertEqual(n, {"bien": 0, "duda": 0})
        self.assertEqual([(x[0], x[2], x[3]) for x in h], [("batata", 2, 0), ("papa", 1, 1)])


if __name__ == "__main__":
    unittest.main()
