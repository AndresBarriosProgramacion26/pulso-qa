"""Run from repository root with Python Playwright plus Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import sync_playwright

server=ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler,directory=Path(__file__).resolve().parents[1]))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),args=["--no-sandbox"])
        page=b.new_page(viewport={"width":390,"height":850})
        errors=[]
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.goto(f"http://127.0.0.1:{server.server_port}")
        page.locator("#demo").press("Enter")
        assert page.locator("#items li").count()==5
        page.locator("#filter").select_option("failed")
        assert page.locator("#items li").count()==1
        page.locator("#items summary").press("Enter")
        assert page.get_by_text("Recibido: -1",exact=False).is_visible()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        def put(xml):
            page.locator("#file").set_input_files({"name":"demo.xml","mimeType":"application/xml","buffer":xml})
        put(b'<!DOCTYPE testsuite><testsuite/>')
        page.get_by_text("No se permiten declaraciones DTD",exact=False).wait_for()
        assert page.locator("#items li").count()==1
        put(b'<testsuite><testcase name="&lt;img src=x&gt;"/></testsuite>')
        page.get_by_text("<img src=x>",exact=True).wait_for()
        assert page.locator("#items img").count()==0
        put(b"<testsuite>")
        page.get_by_text("XML no es",exact=False).wait_for()
        put(b"<testsuite/>")
        page.get_by_text("no contiene casos",exact=False).wait_for()
        page.locator("#compare-demo").press("Enter")
        assert page.locator("#items li").count()==5
        assert "6 de 6" in page.locator("#compare-status").inner_text()
        for value, expected in [("new","Bloquear stock negativo"),("fixed","Agregar producto"),("persistent","Exportar reporte"),("missing","Caso retirado"),("ambiguous","Validar referencia")]:
            page.locator("#comparison-filter").select_option(value)
            assert page.locator("#comparison-items li").count()==1
            assert expected in page.locator("#comparison-items li").inner_text()
        def set_xml(selector, xml):
            page.locator(selector).set_input_files({"name":"local.xml","mimeType":"application/xml","buffer":xml})
        set_xml("#baseline-file", b"<!DOCTYPE testsuite><testsuite/>")
        page.get_by_text("No se importó el informe anterior: No se permiten declaraciones DTD",exact=False).wait_for()
        assert "Validar referencia" in page.locator("#comparison-items").inner_text()
        set_xml("#baseline-file", b'<testsuite name="A"><testcase name="local"/></testsuite>')
        page.get_by_text("Informe anterior: 1 casos",exact=False).wait_for()
        set_xml("#file", b'<testsuite name="A"><testcase name="local"><failure/></testcase></testsuite>')
        page.locator("#comparison-filter").select_option("new")
        assert "local" in page.locator("#comparison-items").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert not errors, errors
        b.close()
finally:
    server.shutdown()
print("Pulso QA: browser smoke passed")
