# Pulso QA

Visor JUnit en español. Abre informes XML locales, cuenta los resultados, filtra por estado y despliega detalles de fallo. El ejemplo no contiene datos reales.

```sh
python -m http.server 8000
```

Abre http://localhost:8000 y elige **Cargar informe de ejemplo** o un XML propio. El archivo no se envía ni se guarda; se procesa en el navegador. Tamaño máximo: 2 MB y 5.000 casos. Sin DTD, entidades propias ni recursos externos. Los casos se derivan de los nodos, no de los totales declarados. Si hay varios estados, error > fallo > omisión.

**Encontrar pruebas lentas:** elige **Mayor duración** en el orden de Resultados. El estado seleccionado sigue activo. Las pruebas sin un tiempo válido quedan al final, separadas de las que informaron 0 s. Los empates siguen el orden del XML; al cargar un nuevo informe se recupera ese orden. Solo cambia la lista actual, no la comparación ni las descargas.

[Mapa y guía de diseño](docs/DESIGN.md).

## Pruebas
`node --check app.mjs` y `node --check model.mjs` verifican sintaxis.
Para probar el flujo web: instala Playwright para Python y ejecuta
`CHROMIUM=/ruta/a/chromium python tests/smoke.py`. Se usa un servidor local
efímero y no se necesita una conexión para correr la prueba.

## Comparación
Carga el informe actual arriba y el anterior en **Comparación de informes**, o usa **Comparar informes de ejemplo**. La identidad usa ruta de suites, clase y nombre exacto. Si faltó el nombre o la identidad se repite, no se adivina la pareja. Los estados «fallida» y «error» son fallos: uno previo se considera corregido solo al pasar; omitido no equivale a corregido. Un fallo de un caso que no figuraba antes aparece como nuevo. Los casos ausentes se muestran aparte, sin afirmar por qué faltan. No se transmiten archivos. Pruebas de comparación: `node --test tests/compare.test.mjs`.

**Descargar comparación CSV:** exporta todas las páginas del tipo de cambio seleccionado. Incluye el nombre y grupo de las pruebas, estados y cantidades antes y después. Los casos ambiguos conservan el conteo por lado; no se emparejan. No incluye mensajes XML, trazas ni nombres de los archivos originales. Los nombres de pruebas sí se incluyen: revísalos antes de compartir el archivo.

**Buscar en la comparación:** escribe parte del nombre de una prueba, suite o clase. La búsqueda no distingue mayúsculas ni tildes y se combina con el tipo de cambio. No busca dentro de los mensajes XML ni cambia cómo se emparejan las pruebas. El CSV incluye todas las coincidencias, no solo las de la página abierta. Los totales de categorías siguen resumiendo ambos informes completos.

**Descargar resumen global JSON:** incluye versión del formato, totales por estado de ambos informes y conteos de grupos por tipo de cambio. Las pruebas y los grupos son unidades distintas: los duplicados cuentan como pruebas en cada lado y como un grupo en la comparación. No depende del filtro ni de la búsqueda y no incluye contenido ni nombre de los archivos, nombres de pruebas o diagnósticos.

**Comparar duraciones:** para los casos emparejados y medidos en ambas ejecuciones, Pulso QA muestra el tiempo anterior, actual y su diferencia. **Mayor aumento de duración** ordena de mayor aumento a mayor reducción, con los casos sin comparación al final. Conserva el filtro y la búsqueda. Las duraciones son las registradas en el XML: un aumento no prueba por sí solo una regresión. Este orden no cambia el CSV de estados ni el resumen global JSON.

**Filtrar por suite en el informe actual:** la lista permite elegir la ruta completa de una suite JUnit, incluso si otra tiene el mismo nombre dentro de una suite diferente. Se muestran primero las que tienen más fallos o errores. El filtro se combina con estado y orden sin alterar los totales, la comparación o sus descargas.

**Buscar en el informe actual:** filtra por nombre, clase o ruta de suite, sin distinguir mayúsculas ni tildes. La búsqueda se combina con suite, estado y orden. No lee mensajes de fallo ni cambia los totales globales, la comparación o sus descargas.

**Ver solo aumentos de duración:** marca la casilla en Comparación para quedarte con parejas medidas cuyo tiempo actual supera al anterior. Se combina con la búsqueda y el tipo de cambio; el CSV incluye esas mismas coincidencias y el resumen global no cambia. No clasifica esos aumentos como regresiones por sí solos.

Con la casilla activa, selecciona **Aumento mínimo** para incluir solo aumentos que alcancen ese límite, redondeados al milisegundo más cercano. El mismo mínimo se usa al descargar el CSV y no cambia el resumen global.

**Descargar duraciones CSV:** guarda los tiempos anterior y actual, y su diferencia con signo en segundos. Usa los filtros y el orden de la lista, incluye todas las páginas y omite las parejas ambiguas, omitidas o sin tiempo válido. Incluye nombres de pruebas, clases y suites; no incluye archivos originales ni diagnósticos. El CSV de comparación y el resumen global no cambian.

**Descargar resumen filtrado JSON:** guarda los conteos por estado y cuántos casos tienen duración válida en el informe actual. Usa los filtros activos de todas las páginas. Las pruebas omitidas no cuentan como medidas, aunque declaren un tiempo. No incluye nombres, búsquedas ni diagnósticos. No requiere un informe anterior.
