# ¿Qué cocino con lo que tengo?

**Del dato al plato.** Marcás lo que hay en tu cocina y tu presupuesto, y la página te dice qué podés cocinar, qué te falta, cuánto cuesta y cómo se hace. Proyecto en borrador de **Alberto Franco Prusza**.

**Verla:** https://alberto100001.github.io/que-cocino/

## Qué hay adentro

- **20 platos** argentinos, coreanos, japoneses, venezolanos y ceviches, con recetas escritas para este proyecto.
- **Precios** promedio del INDEC, la Ciudad de Buenos Aires y el IPCVA, con su historia y su mes.
- **La voz de la gente:** una muestra al azar de comentarios de sitios de recetas, con su margen de error. Separa lo que el comentario dice de para qué sirve (Merton) y controla los cruces por otras variables (Lazarsfeld).
- **Tendencia:** cuánto fideo coreano importa la Argentina, según la aduana, comparado con lo que se comenta.

## Cómo se mantiene

Un robot de GitHub lee las fuentes los lunes y jueves, corre las pruebas y recién entonces publica. Si una fuente falla, queda su último dato bueno, con su fecha a la vista. Sólo usa Python 3.12, sin claves ni bibliotecas externas.

    python -m robot.actualizar
    python -m unittest discover -s tests

## Límites

- Los precios son promedios oficiales, no los de tu almacén.
- De los comentarios se guardan códigos y cuentas, nunca textos ni nombres. El original se lee en el momento desde su sitio.
- El programa acierta el tono en 89 de cada 100, pero encuentra sólo 5 de cada 12 quejas. El control lo hizo una inteligencia artificial; falta una segunda lectura humana.
- Hecho con ayuda de Claude, de Anthropic.

## Prueba en curso: precios por supermercado

Robot que baja una vez por día (prueba cada tres horas, porque el servidor anda de a ratos) los precios oficiales de supermercados argentinos
y comprueba si alcanzan para armar 20 platos.

**Qué hace en cada corrida**
1. Baja el archivo del día de Precios Claros (Base SEPA, unos 300 MB). Antes de las 17 empieza por el de ayer, porque el de hoy sale a la tarde.
2. Reconoce los 69 ingredientes entre los productos y descarta precios absurdos.
3. Calcula, sucursal por sucursal, qué platos se pueden completar y cuánto cuestan para cuatro.
4. Guarda un resumen en `resultados/` y reescribe `RESULTADOS.md`. No guarda la base entera.

**Se sigue adelante si** en una semana hay datos frescos al menos 4 de 7 días y al menos 14 de los 20 platos quedan completos en 3 cadenas o más.

**Si el servidor rechaza al robot**, lo anota y termina. No se hace pasar por un navegador.

    python -m robot.prueba              # corrida normal
    python -m robot.prueba --zip a.zip  # con un archivo ya bajado
    python -m unittest discover -s tests

Sólo usa Python 3.12, sin programas ni claves adicionales.

**Fuente:** Precios Claros, Base SEPA, Secretaría de Comercio Interior, licencia CC BY 4.0. Los precios los informa cada comercio.
Las cantidades de `datos/platos.json` son propias y están pendientes de revisión.
