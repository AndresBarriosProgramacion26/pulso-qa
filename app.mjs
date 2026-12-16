import {LIMIT, parseReport, statuses, summarize} from './model.mjs';
const $ = id => document.getElementById(id);
const demo = `<testsuites><testsuite name="Operaciones de inventario">
<testcase name="Agregar producto" time="0.02"/><testcase name="Bloquear stock negativo" time="0.04"><failure message="El saldo no coincide">Esperado: 0\nRecibido: -1</failure></testcase>
<testcase name="Exportar reporte" time="0.01"><error message="No se encontró la plantilla"/></testcase>
<testcase name="Sincronizar catálogo"><skipped message="Función deshabilitada en la compilación"/></testcase>
<testcase name="Validar referencia" time="0.03"/></testsuite></testsuites>`;
const labels = {passed:'Correctas',failed:'Fallidas',error:'Errores',skipped:'Omitidas'};
const formatter = new Intl.NumberFormat('es-CO', {maximumFractionDigits:3});
let data = null, generation = 0, page = 0;
const pageSize = 40;
function el(tag, text, clazz) { const n=document.createElement(tag); n.textContent=text; if(clazz)n.className=clazz; return n; }
function render() {
  $('summary').replaceChildren(); $('items').replaceChildren();
  if(!data) { $('pagination').hidden=true; return; }
  const selected = $('filter').value;
  const cases= data.filter(c=> selected==='all'||c.status===selected);
  for (const [key,value] of Object.entries(summarize(data))) {
    const box=el('div','','metric '+key); box.append(el('dt',labels[key]),el('dd',value)); $('summary').append(box);
  }
  $('empty').hidden=cases.length>0;
  $('empty').textContent = data.length ? 'No hay casos en este estado. Cambia el filtro para ver otros resultados.' : 'El informe no contiene casos de prueba.';
  for (const c of cases.slice(page*pageSize, (page+1)*pageSize)) {
    const item=el('li','','case'), details=el('details',''), head=el('summary','');
    head.append(el('span',statuses[c.status],'badge '+c.status),el('strong',c.name),el('small',formatter.format(c.seconds)+' s'));
    details.append(head,el('p',c.suite,'suite'));
    if(c.detail) details.append(el('pre',c.detail));
    item.append(details); $('items').append(item);
  }
  const pages=Math.max(1,Math.ceil(cases.length/pageSize));
  $('pagination').hidden=pages===1; $('previous').disabled=page===0; $('next').disabled=page+1>=pages;
  $('page').textContent='Página '+(page+1)+' de '+pages;
  $('notice').textContent=cases.length+' de '+data.length+' casos';
}
function load(xml) { const parsed=parseReport(xml); data=parsed; page=0; $('filter').value='all'; $('error').textContent=''; render(); }
$('demo').addEventListener('click',()=>{ generation++; $('file').value=''; load(demo); });
$('file').addEventListener('change', async () => {
  const request=++generation, f=$('file').files[0]; if(!f)return;
  $('file').value=''; $('error').textContent='';
  try {
    if(f.size>LIMIT)throw Error('El informe supera 2 MB.');
    const xml=await f.text(); if(request===generation)load(xml);
  } catch(e) { if(request===generation) $('error').textContent='No se importó el archivo: '+e.message; }
});
$('filter').addEventListener('change',()=>{page=0;render();});
$('previous').addEventListener('click',()=>{page--;render();});
$('next').addEventListener('click',()=>{page++;render();});
