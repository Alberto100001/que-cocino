# ¿Qué cocino con lo que tengo? — prueba de precios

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
