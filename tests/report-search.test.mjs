import test from 'node:test';
import assert from 'node:assert/strict';
import {selectCases} from '../model.mjs';

const cases=[
 {name:'Buscar catálogo',classname:'Bodega.Read',suitePath:['Turno','Región'],status:'failed',seconds:2},
 {name:'Crear producto',classname:'Catálogo.Editar',suitePath:['Turno','Región'],status:'passed',seconds:7},
 {name:'Otro',suitePath:['Catálogo de noche','Región'],status:'failed',seconds:12},
 {name:'Serena',suitePath:['Turno','Región'],status:'failed',detail:'Falló catálogo',seconds:4},
];
test('matches names, classes and complete suite paths without searching failure details',()=>{
 assert.deepEqual(selectCases(cases,'all','report','',' CATALOGO ').map(x=>x.name),['Buscar catálogo','Crear producto','Otro']);
 assert.deepEqual(selectCases(cases,'all','report','','turno / region').map(x=>x.name),['Buscar catálogo','Crear producto','Serena']);
 assert.equal(selectCases(cases,'all','report','','falló').length,0);
});
test('search combines exact suite and status with stable duration ordering',()=>{
 assert.deepEqual(selectCases(cases,'failed','duration','','catalogo').map(x=>x.name),['Otro','Buscar catálogo']);
 assert.deepEqual(selectCases(cases,'failed','duration',JSON.stringify(['Turno','Región']),'catalogo').map(x=>x.name),['Buscar catálogo']);
 assert.deepEqual(cases.map(x=>x.name),['Buscar catálogo','Crear producto','Otro','Serena']);
});
