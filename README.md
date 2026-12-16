# Pulso QA

Visor JUnit en español. Abre informes XML locales, cuenta los resultados, filtra por estado y despliega detalles de fallo. El ejemplo no contiene datos reales.

```sh
python -m http.server 8000
```

Abre http://localhost:8000 y elige **Cargar informe de ejemplo** o un XML propio. El archivo no se envía ni se guarda; se procesa en el navegador. Tamaño máximo: 2 MB y 5.000 casos. Sin DTD, entidades propias ni recursos externos. Los casos se derivan de los nodos, no de los totales declarados. Si hay varios estados, error > fallo > omisión.

[Mapa y guía de diseño](docs/DESIGN.md).

## Pruebas
`node --check app.mjs` y `node --check model.mjs` verifican sintaxis.
Para probar el flujo web: instala Playwright para Python y ejecuta
`CHROMIUM=/ruta/a/chromium python tests/smoke.py`. Se usa un servidor local
efímero y no se necesita una conexión para correr la prueba.
