import {selectComparison,comparisonCSV,durationRows,durationCSV} from './comparison-csv.mjs';
import {LIMIT, parseReport, selectCases, reportSuites, reportSelectionSummary, statuses, summarize, compareReports, changeLabels, countChanges, comparisonSummary, comparisonTiming, orderComparison} from './model.mjs';
const $ = id => document.getElementById(id);
const demo = `<testsuites><testsuite name="Operaciones de inventario">
<testcase name="Agregar producto" time="0.02"/><testcase name="Bloquear stock negativo" time="0.04"><failure message="El saldo no coincide">Esperado: 0\nRecibido: -1</failure></testcase>
<testcase name="Exportar reporte" time="0.01"><error message="No se encontró la plantilla"/></testcase>
<testcase name="Sincronizar catálogo"><skipped message="Función deshabilitada en la compilación"/></testcase>
<testcase name="Validar referencia" time="0.03"/></testsuite></testsuites>`;
const labels = {passed:'Correctas',failed:'Fallidas',error:'Errores',skipped:'Omitidas'};
const formatter = new Intl.NumberFormat('es-CO', {maximumFractionDigits:3});
function durationLabel(seconds) {
  if (seconds === null) return 'Sin duración';
  if (seconds > 0 && seconds < 0.001) return '< '+formatter.format(0.001)+' s';
  return formatter.format(seconds)+' s';
}
let data = null, generation = 0, page = 0;
let baseline = null, baselineGeneration = 0, comparisonPage = 0, changes = [];
const pageSize = 40;
function el(tag, text, clazz) { const n=document.createElement(tag); n.textContent=text; if(clazz)n.className=clazz; return n; }
function currentSelection() {
  return selectCases(data, $('filter').value, $('report-order').value, $('report-suite').value, $('report-search').value);
}
function render() {
  $('summary').replaceChildren(); $('items').replaceChildren();
  $('report-order').disabled = !data?.length;
  if(!data) { $('pagination').hidden=true; return; }
  const search=$('report-search').value;
  $('report-search').disabled=!data.length;
  $('report-clear').disabled=!search;
  const cases = currentSelection();
  $('report-summary-download').disabled = !cases.length;
  $('report-export-status').textContent = '';
  for (const [key,value] of Object.entries(summarize(data))) {
    const box=el('div','','metric '+key); box.append(el('dt',labels[key]),el('dd',value)); $('summary').append(box);
  }
  $('empty').hidden=cases.length>0;
  $('empty').textContent = data.length ? 'No hay casos con estos filtros. Cambia la búsqueda, la suite o el estado.' : 'El informe no contiene casos de prueba.';
  for (const c of cases.slice(page*pageSize, (page+1)*pageSize)) {
    const item=el('li','','case'), details=el('details',''), head=el('summary','');
    head.append(el('span',statuses[c.status],'badge '+c.status),el('strong',c.name),el('small',durationLabel(c.seconds)));
    details.append(head,el('p',c.suite,'suite'));
    if(c.detail) details.append(el('pre',c.detail));
    item.append(details); $('items').append(item);
  }
  const pages=Math.max(1,Math.ceil(cases.length/pageSize));
  $('pagination').hidden=pages===1; $('previous').disabled=page===0; $('next').disabled=page+1>=pages;
  $('page').textContent='Página '+(page+1)+' de '+pages;
  $('notice').textContent=cases.length+' de '+data.length+' casos';
}
function load(xml) {
  const parsed=parseReport(xml), suites=reportSuites(parsed);
  data=parsed; page=0; $('report-search').value=''; $('filter').value='all'; $('report-order').value='report';
  const picker=$('report-suite');
  picker.replaceChildren(new Option('Todas las suites',''));
  for (const {key,label,total,problems} of suites) {
    const short=label.length>90?label.slice(0,90)+'…':label;
    const option=new Option(short+' · '+total+' casos, '+problems+' con problemas',key);
    option.title=label;
    picker.append(option);
  }
  picker.disabled=!suites.length;
  $('error').textContent=''; render(); resetComparison();
}
$('demo').addEventListener('click',()=>{ generation++; $('file').value=''; load(demo); });
$('file').addEventListener('change', async () => {
  const request=++generation, f=$('file').files[0]; if(!f)return;
  $('file').value=''; $('error').textContent='';
  try {
    if(f.size>LIMIT)throw Error('El informe supera 2 MB.');
    const xml=await f.text(); if(request===generation)load(xml);
  } catch(e) { if(request===generation) $('error').textContent='No se importó el archivo: '+e.message; }
});
$('report-suite').addEventListener('change',()=>{page=0;render();});
$('report-search').addEventListener('input',()=>{page=0;render();});
$('report-clear').addEventListener('click',()=>{
  $('report-search').value='';page=0;render();$('report-search').focus();
});
$('filter').addEventListener('change',()=>{page=0;render();});
$('report-order').addEventListener('change',()=>{page=0;render();});
$('previous').addEventListener('click',()=>{page--;render();});
$('next').addEventListener('click',()=>{page++;render();});

function resetComparison(){
  changes = data && baseline ? compareReports(baseline,data) : [];
  comparisonPage=0;
  renderComparison();
}
function visibleComparison(){
  return selectComparison(changes,$('comparison-filter').value,$('comparison-search').value,
    $('comparison-increases').checked,Number($('comparison-minimum').value));
}
function renderComparison(){
  $('comparison').hidden=!data||!baseline;
  $('comparison-download').disabled=true;
  $('comparison-duration-download').disabled=true;
  $('comparison-summary-download').disabled=!data||!baseline;
  $('comparison-export-status').textContent='';
  if(!data||!baseline){
    $('compare-status').textContent=(data?'Falta el informe anterior.':baseline?'Falta el informe actual.':'Carga ambas ejecuciones para compararlas.');
    return;
  }
  const search=$('comparison-search').value;
  $('comparison-minimum').disabled=!$('comparison-increases').checked;
  const visible=orderComparison(visibleComparison(),$('comparison-order').value);
  $('comparison-clear').disabled=!search;
  $('comparison-download').disabled=!visible.length;
  $('comparison-duration-download').disabled=!visible.some(change=>comparisonTiming(change));
  const counts=countChanges(changes);
  $('comparison-summary').replaceChildren(...Object.entries(changeLabels).map(([key,label])=>{
    const box=el('div','','metric');box.append(el('dt',label),el('dd',counts[key]));return box;
  }));
  $('compare-status').textContent=`${visible.length} de ${changes.length} grupos de casos. Informe anterior: ${baseline.length} casos; actual: ${data.length}.`;
  $('comparison-empty').hidden=!!visible.length;
  $('comparison-empty').textContent=$('comparison-increases').checked?'Ningún aumento de duración coincide con estos filtros.':search.trim()?'No hay casos que coincidan con la búsqueda y el tipo.':'No hay casos en esta categoría.';
  $('comparison-items').replaceChildren(...visible.slice(comparisonPage*pageSize,(comparisonPage+1)*pageSize).map(change=>{
    const item=change.after[0]??change.before[0],li=el('li','','case');
    const side=cases=>cases.length===1?statuses[cases[0].status]:cases.length?`${cases.length} casos`:'No figura';
    li.append(el('strong',item.name),el('p',item.suite,'suite'),
      el('p',`${changeLabels[change.kind]} · Antes: ${side(change.before)} · Ahora: ${side(change.after)}`,'comparison-detail'));
    const timing=comparisonTiming(change);
    if(timing){
      const {before,after,delta}=timing;
      const difference=delta===0?'Sin diferencia':`${delta>0?'Aumentó':'Disminuyó'} ${durationLabel(Math.abs(delta))}`;
      li.append(el('p',`Duración: antes ${durationLabel(before)} · ahora ${durationLabel(after)} · ${difference}`,'comparison-detail'));
    }
    if(change.reason)li.append(el('p',change.reason,'suite'));
    return li;
  }));
  const pages=Math.max(1,Math.ceil(visible.length/pageSize));
  $('comparison-pages').hidden=pages===1;$('comparison-prev').disabled=comparisonPage===0;$('comparison-next').disabled=comparisonPage+1>=pages;
  $('comparison-page').textContent=`Página ${comparisonPage+1} de ${pages}`;
}
$('baseline-file').addEventListener('change',async()=>{
  const request=++baselineGeneration, file=$('baseline-file').files[0];if(!file)return;
  $('baseline-file').value='';$('baseline-error').textContent='';
  try{
    if(file.size>LIMIT)throw Error('El informe supera 2 MB.');
    const xml=await file.text();if(request!==baselineGeneration)return;
    baseline=parseReport(xml);resetComparison();
  }catch(err){if(request===baselineGeneration)$('baseline-error').textContent='No se importó el informe anterior: '+err.message;}
});
$('compare-demo').addEventListener('click',()=>{
  generation++;baselineGeneration++;$('file').value='';$('baseline-file').value='';$('baseline-error').textContent='';
  baseline=parseReport(`<testsuite name="Operaciones de inventario">
    <testcase name="Agregar producto" time="0.03"><failure message="Datos incompletos"/></testcase>
    <testcase name="Bloquear stock negativo" time="0.01"/>
    <testcase name="Exportar reporte" time="0.01"><error message="No disponible"/></testcase>
    <testcase name="Caso retirado"/>
    <testcase name="Validar referencia"/><testcase name="Validar referencia"/>
  </testsuite>`);
  $('comparison-filter').value='all';$('comparison-search').value='';$('comparison-order').value='category';$('comparison-increases').checked=false;$('comparison-minimum').value='0';load(demo);
});
function filterComparison(){comparisonPage=0;renderComparison();}
$('comparison-filter').addEventListener('change',filterComparison);
$('comparison-order').addEventListener('change',filterComparison);
$('comparison-increases').addEventListener('change',filterComparison);
$('comparison-minimum').addEventListener('change',filterComparison);
$('comparison-search').addEventListener('input',filterComparison);
$('comparison-clear').addEventListener('click',()=>{
 $('comparison-search').value='';$('comparison-search').focus();filterComparison();
});
$('comparison-prev').addEventListener('click',()=>{comparisonPage--;renderComparison();});
$('comparison-next').addEventListener('click',()=>{comparisonPage++;renderComparison();});

$('comparison-download').addEventListener('click',()=>{
  if(!data||!baseline)return;
  const rows=visibleComparison();
  if(!rows.length)return;
  downloadFile(comparisonCSV(rows),'text/csv;charset=utf-8','pulso-qa-comparacion.csv');
  $('comparison-export-status').textContent=`Comparación preparada: ${rows.length} ${rows.length===1?'grupo':'grupos'}.`;
});

$('comparison-duration-download').addEventListener('click',()=>{
  if(!data||!baseline)return;
  const measurements=durationRows(orderComparison(visibleComparison(),$('comparison-order').value));
  if(!measurements.length)return;
  downloadFile(durationCSV(measurements),'text/csv;charset=utf-8','pulso-qa-duraciones.csv');
  $('comparison-export-status').textContent=`Duraciones preparadas: ${measurements.length} ${measurements.length===1?'pareja':'parejas'}.`;
});

function downloadFile(content, type, filename) {
  const url=URL.createObjectURL(new Blob([content],{type}));
  const link=el('a','');link.href=url;link.download=filename;
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
$('report-summary-download').addEventListener('click',()=>{
  if(!data)return;
  const cases=currentSelection();
  if(!cases.length)return;
  const content=JSON.stringify(reportSelectionSummary(cases),null,2)+'\n';
  downloadFile(content,'application/json','pulso-qa-informe-filtrado.json');
  $('report-export-status').textContent='Resumen preparado: '+cases.length+' casos, solo conteos.';
});
$('comparison-summary-download').addEventListener('click',()=>{
  if(!data||!baseline)return;
  const content=JSON.stringify(comparisonSummary(baseline,data,changes),null,2)+'\n';
  downloadFile(content,'application/json','pulso-qa-resumen.json');
  $('comparison-export-status').textContent='Resumen global preparado: solo conteos.';
});
