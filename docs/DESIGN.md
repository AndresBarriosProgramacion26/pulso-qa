# Diseño · Pulso QA
Inicio → importar o cargar ejemplo → resultados → filtrar → inspeccionar. Si falla la importación permanece el informe anterior.

El selector nativo es la acción principal; el ejemplo es secundario. Las métricas tienen etiquetas y estado explícito. Los detalles usan acordeones nativos, activables con teclado. Los errores se anuncian y no borran resultados. La paginación mantiene 40 casos visibles.

Tokens: papel #f5f3ed, tinta #171d30, azul #243c95, foco #865200. Georgia editorial para títulos; texto de sistema para lectura. Controles de 44 px, foco visible, distribución adaptable. Referencias: [GOV.UK — Button](https://design-system.service.gov.uk/components/button/) y [Carbon — Empty states](https://v10.carbondesignsystem.com/patterns/empty-states-pattern/).

Hitos: 0.1 importa, resume, filtra e inspecciona; 0.2 añade búsqueda y agrupación; 0.3 compara dos informes localmente; 1.0 amplía la matriz de variantes JUnit y las pruebas de accesibilidad.

**Comparación disponible:** ejecución actual (sección 01) + ejecución anterior (sección 02) → cantidades por categoría → filtro → estado anterior/actual. El ejemplo doble carga ambas ejecuciones. Los grupos ambiguos indican el motivo y cantidades, sin asociar casos duplicados. Un error de lectura conserva el último reporte válido; ambas listas paginan de a 40. Estado verbal además del color, controles nativos y actualización anunciada sin mover el foco.

**Reporte CSV de comparación:** filtro → resumen de grupos → descarga local de todo el filtro, sin aplicar la paginación. Sin coincidencias se deshabilita el botón. Los nombres de prueba, suite y clase permiten localizar el grupo; no se copian diagnósticos ni nombres de archivos. Las identidades ambiguas muestran conteos por lado sin inferir parejas. Escapa comillas y trata prefijos de fórmulas como texto.

**Búsqueda en comparación:** campo al lado del filtro de tipo, con botón para limpiar y devolución de foco. Una búsqueda o cambio de tipo vuelve a la primera página; el contador y la descarga usan exactamente los mismos grupos. Se consulta el nombre/suite/clase anterior o actual, nunca los mensajes. La normalización solo afecta la búsqueda, no el identificador de comparación.

### Resumen global compartible

El botón de resumen global descarga un JSON con conteos incluso cuando una búsqueda no muestra casos. Está deshabilitado hasta cargar los dos informes, no sustituye el CSV filtrado y anuncia el resultado en el estado de exportación. No se copia ni se comparte información automáticamente.

### Orden de resultados

Los controles de estado y orden se combinan antes de paginar y ambos vuelven a la primera página sin mover el foco. La clave de duración es numérica, conserva los empates en orden del informe y coloca al final los casos sin dato válido. Las métricas globales y la comparación no cambian.

### Duración entre ejecuciones

Comparación → filtro y búsqueda → orden opcional por diferencia → 40 grupos por página. Sin parejas duplicadas, sin imputar tiempos inválidos o de omisiones. Duración anterior, actual y sentido del cambio se muestran en texto, no solo mediante color. Empates conservan el orden por categoría; grupos sin medición comparable al final. El selector nativo conserva el foco y vuelve a página 1 al cambiar. CSV y resumen global mantienen su formato, contenido y orden.

**Filtro por suite:** selector nativo junto a Estado. Las rutas XML exactas son la clave; las suites sin nombre tienen una etiqueta explícita. Se indica total y problemas, con empates en orden del informe. Cambiar el filtro vuelve a la página 1 sin mover el foco; al cargar otro informe se vuelve a Todas. No cambia datos globales ni exportaciones.

**Búsqueda en el informe actual:** Resultados → buscar nombre, suite o clase. Comparte la normalización con la búsqueda de comparación, pero los campos y filtros son independientes. Aplica antes de ordenar y paginar; devuelve a la primera página. Limpiar recupera el foco en el campo. No cambia la identidad de los casos, métricas ni descargas.

**Aumentos de duración:** casilla nativa de 44 px en Comparación. Los aumentos entre parejas medibles se filtran junto con el texto y el tipo antes de ordenar/paginar. Al alternar, vuelve a la página 1 sin perder el foco. El CSV usa la misma selección; los conteos globales no cambian.

**Aumento mínimo:** selector nativo junto a la casilla. Al desmarcarla se ignora el mínimo sin borrar la selección, y al cargar el ejemplo se restablece. Cambiar el mínimo conserva el foco, vuelve a la primera página y actualiza la lista y el CSV juntos. Se usa el aumento redondeado al milisegundo, sin alterar métricas ni datos originales.

**CSV de duraciones:** acción independiente en Comparación, desactivada cuando los filtros no dejan parejas con tiempos comparables. Exporta en el orden visible antes de paginar. Mantiene el foco en el botón y anuncia la cantidad preparada. Usa segundos numéricos, protege las etiquetas de fórmulas y no incluye diagnósticos.

**Resumen filtrado del informe actual:** acción secundaria en Resultados, desactivada sin coincidencias. Respeta estado, suite y búsqueda antes de paginar; cambiar el orden no altera los conteos. Conserva el foco en el botón y anuncia la descarga. El archivo contiene versión y conteos, nunca campos del XML ni texto de la búsqueda. No cambia el resumen global de comparación.
