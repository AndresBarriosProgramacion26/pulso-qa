"""Run from repository root with Python Playwright plus Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import csv
import json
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
        for width in (390,1280):
            page.set_viewport_size({"width":width,"height":850})
            captions=page.locator("#items li strong")
            durations=page.locator("#items li small")
            order=page.get_by_label("Orden",exact=True)
            rows=''.join(f'<testcase name="medio {i}" time="1"/>' for i in range(41))
            put(('<testsuite><testcase name="ausente"/><testcase name="cero" time="0"/>'+
                 '<testcase name="inválido" time="no"/><testcase name="pequeño" time="0.0001"/>'+
                 rows+'<testcase name="lento" time="9"><failure/></testcase></testsuite>').encode())
            page.get_by_text("46 de 46 casos",exact=True).wait_for()
            assert order.input_value()=="report" and captions.first.inner_text()=="ausente"
            page.locator("#next").press("Enter")
            assert page.locator("#page").inner_text()=="Página 2 de 2"
            order.press("End")
            assert order.input_value()=="duration"
            assert order.evaluate("el=>el===document.activeElement")
            assert page.locator("#page").inner_text()=="Página 1 de 2"
            assert captions.all_text_contents()[:3]==["lento","medio 0","medio 1"]
            page.locator("#next").press("Enter")
            assert captions.all_text_contents()==["medio 39","medio 40","pequeño","cero","ausente","inválido"]
            timestamps=durations.all_text_contents()
            assert timestamps[2].startswith("< ") and timestamps[3:]==["0 s","Sin duración","Sin duración"]
            page.locator("#filter").select_option("failed")
            assert captions.all_text_contents()==["lento"] and order.input_value()=="duration"
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
            filtered = page.locator("#report-summary-download")
            assert filtered.is_enabled()
            page.locator("#filter").select_option("passed")
            page.locator("#report-search").fill("medio")
            assert page.locator("#items li").count()==40
            with page.expect_download() as event:
                filtered.press("Enter")
            dl=event.value
            assert dl.suggested_filename=="pulso-qa-informe-filtrado.json"
            raw=dl.path().read_text(encoding="utf-8")
            assert "medio" not in raw and "demo.xml" not in raw
            assert json.loads(raw)=={"version":1,"total":41,
                "statuses":{"passed":41,"failed":0,"error":0,"skipped":0},
                "times":{"measured":41,"notMeasured":0}}
            assert filtered.evaluate("el=>el===document.activeElement")
            assert "41 casos" in page.locator("#report-export-status").inner_text()
            page.locator("#report-search").fill("NO-FIGURA")
            assert filtered.is_disabled()
            assert not page.locator("#report-export-status").inner_text()
            page.locator("#report-clear").press("Enter")
            page.locator("#filter").select_option("failed")
        page.set_viewport_size({"width":390,"height":850})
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
        export=page.get_by_role("button",name="Descargar comparación CSV")
        aggregate=page.get_by_role("button",name="Descargar resumen global JSON")
        assert not export.is_visible() and not aggregate.is_visible()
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
        base=b'<testsuite name="Operaciones"><testcase name="Referencia"/></testsuite>'
        testcase=''.join(f'<testcase classname="Módulo" name="Café {i}"><error message="PRIVATE_TRACE">PRIVATE_STACK</error></testcase>' for i in range(46))
        set_xml("#baseline-file",base)
        page.get_by_text("Informe anterior: 1 casos",exact=False).wait_for()
        set_xml("#file",('<testsuite name="Operaciones">'+testcase+'<testcase classname="Módulo" name="Venta"><failure/></testcase></testsuite>').encode())
        page.get_by_text("47 de 48 grupos",exact=False).wait_for()
        page.locator("#comparison-next").press("Enter")
        assert page.locator("#comparison-page").inner_text().startswith("Página 2")
        search = page.get_by_role("searchbox",name="Buscar prueba, suite o clase")
        search.fill("CAFE")
        assert search.evaluate("el=>el===document.activeElement")
        assert page.locator("#comparison-page").inner_text().startswith("Página 1")
        page.get_by_text("46 de 48 grupos",exact=False).wait_for()
        assert page.locator("#comparison-items li").count()<46
        with page.expect_download() as event:
            export.press("Enter")
        dl=event.value
        assert dl.suggested_filename=="pulso-qa-comparacion.csv"
        with dl.path().open(encoding="utf-8-sig",newline="") as handle:
            rows=list(csv.DictReader(handle))
        assert len(rows)==46 and all(x["Cambio"]=="Nuevos fallos" and x["Clase"]=="Módulo" and x["Prueba"].startswith("Café ") and x["Antes"]=="No figura" and x["Ahora"]=="Error" for x in rows)
        assert "PRIVATE" not in dl.path().read_text()
        search.fill("PRIVATE_TRACE")
        assert export.is_disabled() and aggregate.is_enabled()
        assert page.locator("#comparison-items li").count()==0
        with page.expect_download() as event:
            aggregate.press("Enter")
        overview=event.value
        assert overview.suggested_filename=="pulso-qa-resumen.json"
        raw=overview.path().read_text(encoding="utf-8")
        summary=json.loads(raw)
        assert summary["schemaVersion"]==1
        assert summary["reports"]["previous"]["total"]==1
        assert summary["reports"]["current"]["total"]==47
        assert summary["groups"]["total"]==48 and summary["groups"]["new"]==47
        assert not any(value in raw for value in ("PRIVATE","Módulo","Café","Referencia","local.xml"))
        page.get_by_role("button",name="Limpiar búsqueda").press("Enter")
        assert search.evaluate("el=>el===document.activeElement")
        assert export.is_enabled()
        page.locator("#comparison-filter").select_option("fixed")
        assert export.is_disabled()
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        page.set_viewport_size({"width":1280,"height":900})
        assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        for width in (390,1280):
            page.set_viewport_size({"width":width,"height":850})
            page.locator("#compare-demo").press("Enter")
            assert "Aumentó" in page.locator("#comparison-items li").first.inner_text()
            repeated = ''.join(f'<testcase name="Caso {i}" time="1"/>' for i in range(41))
            previous = (f'<testsuite>{repeated}<testcase name="Caso z" time="0"/><testcase name="Sin dato"/></testsuite>').encode()
            current = (f'<testsuite>{repeated}<testcase name="Caso z" time="5"/><testcase name="Sin dato" time="8"/></testsuite>').encode()
            set_xml("#baseline-file",previous)
            page.get_by_text("Informe anterior: 43 casos",exact=False).wait_for()
            set_xml("#file",current)
            page.get_by_text("43 de 43 grupos",exact=False).wait_for()
            reset = page.get_by_label("Orden de comparación",exact=True)
            assert reset.input_value()=="category"
            titles = page.locator("#comparison-items li strong")
            assert titles.first.inner_text()=="Caso 0"
            search.fill("CASO")
            page.locator("#comparison-filter").select_option("other")
            page.locator("#comparison-next").press("Enter")
            assert titles.all_text_contents()==["Caso 40","Caso z"]
            reset.press("End")
            assert reset.input_value()=="delta" and reset.evaluate("el=>el===document.activeElement")
            assert titles.first.inner_text()=="Caso z"
            assert "antes 0 s · ahora 5 s · Aumentó 5 s" in page.locator("#comparison-items li").first.inner_text()
            assert search.input_value()=="CASO" and page.locator("#comparison-filter").input_value()=="other"
            with page.expect_download() as event:
                export.press("Enter")
            with event.value.path().open(encoding="utf-8-sig",newline="") as handle:
                rows=list(csv.DictReader(handle))
            assert len(rows)==42 and rows[0]["Prueba"]=="Caso 0" and rows[-1]["Prueba"]=="Caso z"
            delta_filter=page.get_by_role("checkbox",name="Solo aumentos de duración")
            minimum=page.get_by_label("Aumento mínimo")
            assert minimum.is_disabled()
            totals=page.locator("#comparison-summary").inner_text()
            delta_filter.press("Space")
            assert delta_filter.is_checked() and delta_filter.evaluate("el=>el===document.activeElement")
            assert titles.all_text_contents()==["Caso z"]
            assert page.locator("#comparison-summary").inner_text()==totals
            with page.expect_download() as event:
                export.press("Enter")
            with event.value.path().open(encoding="utf-8-sig",newline="") as handle:
                assert [row["Prueba"] for row in csv.DictReader(handle)]==["Caso z"]
            minimum.press("End")
            assert minimum.input_value()=="10000"
            assert minimum.evaluate("el=>el===document.activeElement")
            assert export.is_disabled() and titles.count()==0
            minimum.press("ArrowUp")
            assert minimum.input_value()=="5000"
            assert titles.all_text_contents()==["Caso z"]
            with page.expect_download() as event:
                export.press("Enter")
            with event.value.path().open(encoding="utf-8-sig",newline="") as handle:
                assert [row["Prueba"] for row in csv.DictReader(handle)]==["Caso z"]
            assert page.locator("#comparison-summary").inner_text()==totals
            search.fill("Caso 0")
            assert page.get_by_text("Ningún aumento de duración coincide con estos filtros.").is_visible()
            assert export.is_disabled()
            delta_filter.press("Space")
            assert minimum.is_disabled() and minimum.input_value()=="5000"
            assert titles.all_text_contents()==["Caso 0"]
            page.locator("#compare-demo").press("Enter")
            assert minimum.is_disabled() and minimum.input_value()=="0"
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        for width in (390,1280):
            page.set_viewport_size({"width":width,"height":850})
            blank = '<testcase name="Neutral"/>'
            a_cases = ''.join(f'<testcase name="A {i}" time="1"/>' for i in range(41)) + '<testcase name="A error"><failure/></testcase>'
            b_cases = '<testcase name="B error"><error/></testcase>' + blank
            xml = ('<testsuites><testsuite name="Sistema"><testsuite name="Auth">'+a_cases+
                   '</testsuite></testsuite><testsuite name="Admin"><testsuite name="Auth">'+b_cases+
                   '</testsuite></testsuite></testsuites>').encode()
            set_xml("#file",xml)
            page.get_by_text("44 de 44 casos",exact=True).wait_for()
            suite = page.get_by_label("Suite",exact=True)
            assert suite.locator("option").all_text_contents() == [
                "Todas las suites","Sistema / Auth · 42 casos, 1 con problemas","Admin / Auth · 2 casos, 1 con problemas"
            ]
            before = page.locator("#comparison-summary").inner_text()
            page.locator("#next").press("Enter")
            suite.focus()
            suite.press("End")
            assert suite.evaluate("el=>el===document.activeElement")
            assert page.locator("#items li strong").all_text_contents() == ["B error","Neutral"]
            assert page.locator("#page").inner_text() == "Página 1 de 1"
            page.locator("#filter").select_option("error")
            assert page.locator("#items li strong").all_text_contents() == ["B error"]
            page.locator("#filter").select_option("failed")
            assert "No hay casos con estos filtros" in page.locator("#empty").inner_text()
            assert page.locator("#comparison-summary").inner_text() == before
            set_xml("#file",b'<testsuite name="Nuevo"><testcase name="Uno"/></testsuite>')
            page.get_by_text("1 de 1 casos",exact=True).wait_for()
            assert suite.input_value() == ""
            assert suite.locator("option").count() == 2
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        for width in (390,1280):
            page.set_viewport_size({"width":width,"height":850})
            series=''.join(f'<testcase name="Genérico {i}"/>' for i in range(42))
            xml=('<testsuites><testsuite name="Inventário">'+series+
                 '<testcase name="Catálogo azul" classname="Bodega.Ágil" time="3"><failure message="Texto privado"/></testcase>'+
                 '<testcase name="Catálogo verde" time="1"/></testsuite>'+
                 '<testsuite name="Otra"><testcase name="Catálogo rojo"><error/></testcase></testsuite></testsuites>').encode()
            set_xml("#file",xml)
            page.get_by_text("45 de 45 casos",exact=True).wait_for()
            page.locator("#next").press("Enter")
            summary=page.locator("#summary").inner_text()
            comparison=page.locator("#comparison-summary").inner_text()
            search=page.get_by_role("searchbox",name="Buscar en el informe actual")
            search.fill("CATALOGO")
            page.get_by_text("3 de 45 casos",exact=True).wait_for()
            assert page.locator("#page").inner_text()=="Página 1 de 1"
            page.locator("#report-suite").select_option(label="Inventário · 44 casos, 1 con problemas")
            page.locator("#filter").select_option("failed")
            assert page.locator("#items li strong").all_text_contents()==["Catálogo azul"]
            search.fill("bodega.agil")
            assert page.locator("#items li strong").all_text_contents()==["Catálogo azul"]
            search.fill("texto privado")
            assert page.locator("#items li strong").count()==0
            assert "No hay casos" in page.locator("#empty").inner_text()
            assert page.locator("#summary").inner_text()==summary
            assert page.locator("#comparison-summary").inner_text()==comparison
            page.get_by_role("button",name="Restablecer búsqueda del informe").press("Enter")
            assert search.input_value()=="" and search.evaluate("el=>el===document.activeElement")
            assert page.locator("#items li strong").all_text_contents()==["Catálogo azul"]
            search.fill("inventario")
            set_xml("#file",b'<testsuite name="Nuevo"><testcase name="Uno"/></testsuite>')
            page.get_by_text("1 de 1 casos",exact=True).wait_for()
            assert search.input_value()==""
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        for width in (390,1280):
            page.set_viewport_size({"width":width,"height":850})
            page.locator("#compare-demo").press("Enter")
            def timed(before):
                rows = ''.join(f'<testcase name="Caso {i}" time="{5 if before else i}"/>' for i in range(45))
                rows += '<testcase name="Sin medida"/><testcase name="Omitido" time="2"><skipped/></testcase>'
                return f'<testsuite name="=Demo">{rows}</testsuite>'.encode()
            set_xml("#baseline-file",timed(True))
            set_xml("#file",timed(False))
            page.get_by_text("47 de 47 grupos de casos",exact=False).wait_for()
            page.locator("#comparison-order").select_option("delta")
            export=page.get_by_role("button",name="Descargar duraciones CSV")
            with page.expect_download() as downloaded:
                export.press("Enter")
            with open(downloaded.value.path(),encoding="utf-8-sig",newline="") as handle:
                rows=list(csv.reader(handle))
            assert len(rows)==46 and rows[1]==["'=Demo","","Caso 44","5","44","39"]
            assert rows[-1]==["'=Demo","","Caso 0","5","0","-5"]
            assert export.evaluate("el=>el===document.activeElement")
            page.locator("#comparison-search").fill("Sin medida")
            assert export.is_disabled()
            assert not page.locator("#comparison-download").is_disabled()
            assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
        assert not errors, errors
        b.close()
finally:
    server.shutdown()
print("Pulso QA: browser smoke passed")
