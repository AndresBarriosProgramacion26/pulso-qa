import test from 'node:test';
import assert from 'node:assert/strict';
import {compareReports} from '../model.mjs';
import {selectComparison,comparisonCSV} from '../comparison-csv.mjs';

const make=(identity,status,extra={})=>({identity,status,suitePath:['Café','Módulo'],classname:'Caja',name:identity,detail:'PRIVATE_TRACE',...extra});

test('exporta solo el filtro, sin diagnóstico ni nombres de archivos',()=>{
 const base=[make('reparada','failed'),make('omitida','error'),make('retirada','failed')];
 const next=[make('reparada','passed'),make('omitida','skipped'),make('nueva','error',{name:'  =Ñ, "X"',file:'PRIVATE_FILE.xml',identity:'PRIVATE_IDENTIFIER'})];
 const all=compareReports(base,next);
 const csv=comparisonCSV(selectComparison(all,'new'));
 assert(csv.startsWith('\ufeff"Cambio","Suite","Clase","Prueba"'));
 assert(csv.includes('"Nuevos fallos","Café / Módulo","Caja","\'  =Ñ, ""X""","No figura","Error","0","1"\r\n'));
 assert(!csv.includes('PRIVATE')&&!csv.includes('reparada'));
 assert.equal(selectComparison(all,'fixed').length,1);
 assert(comparisonCSV(selectComparison(all,'other')).includes('"Error","Omitida","1","1"'));
});
test('conserva conteos de duplicados sin inferir emparejamientos',()=>{
 const start=[make('x','failed'),make('x','passed')],end=[make('x','error')];
 const csv=comparisonCSV(selectComparison(compareReports(start,end),'ambiguous'));
 assert(csv.includes('"Sin emparejar","Café / Módulo","Caja","x","Correcta: 1; Fallida: 1","Error","2","1"'));
 assert.equal(selectComparison(compareReports(start,end),'fixed').length,0);
});
test('busca nombre, clase y ruta sin cambiar identidades ni leer diagnósticos',()=>{
 const missing=make('Cálculo anterior','failed',{suitePath:['Ejecución','Importación'],classname:'Catálogo',detail:'SECRETO'});
 const fresh=make('Calculo anterior','error',{suitePath:['Novedades'],classname:'Tareas',detail:'SECRETO'});
 const groups=compareReports([missing],[fresh]);
 assert.equal(groups.length,2);
 assert.equal(selectComparison(groups,'all',' CALCULO ').length,2);
 assert.equal(selectComparison(groups,'missing','catalogo')[0].before[0],missing);
 assert.equal(selectComparison(groups,'missing','ejecucion / importacion').length,1);
 assert.equal(selectComparison(groups,'new','importacion').length,0);
 assert.equal(selectComparison(groups,'all','secreto').length,0);
 const csv=comparisonCSV(selectComparison(groups,'missing','Calculo'));
 assert(csv.includes('Cálculo anterior')&&!csv.includes('Novedades')&&!csv.includes('SECRETO'));
});

test('solo incluye aumentos medibles y combina el filtro con búsqueda y tipo',()=>{
 const previous=[make('Aumento','passed',{seconds:0}),make('Igual','passed',{seconds:2}),
   make('Baja','failed',{seconds:2}),make('Ausente','passed',{seconds:null}),
   make('Omitida','skipped',{seconds:0}),make('Duplicada','passed',{seconds:0}),make('Duplicada','passed',{seconds:0})];
 const current=[make('Aumento','failed',{seconds:1}),make('Igual','passed',{seconds:2}),
   make('Baja','passed',{seconds:1}),make('Ausente','passed',{seconds:2}),
   make('Omitida','passed',{seconds:2}),make('Duplicada','passed',{seconds:3}),make('Nueva','failed',{seconds:7})];
 const all=compareReports(previous,current);
 const filtered=selectComparison(all,'all','',true);
 assert.deepEqual(filtered.map(change=>change.after[0].name),['Aumento']);
 assert.equal(selectComparison(all,'new','aumento',true).length,1);
 assert.equal(selectComparison(all,'fixed','',true).length,0);
 assert.equal(selectComparison(all,'all','duplicada',true).length,0);
 assert.equal(selectComparison(all,'all','',false).length,7);
 assert(!comparisonCSV(filtered).includes('Nueva'));
});
