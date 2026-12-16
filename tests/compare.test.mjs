import test from 'node:test';
import assert from 'node:assert/strict';
import {compareReports} from '../model.mjs';
const item=(identity,status)=>({identity,name:identity??'Sin nombre',status});
test('clasifica fallo nuevo, persistente, corregido, ausente y omitido',()=>{
 const before=[item('A','passed'),item('B','failed'),item('C','error'),item('D','passed'),item('E','error')];
 const after=[item('A','failed'),item('B','passed'),item('C','failed'),item('E','skipped'),item('F','error')];
 const out=compareReports(before,after);
 assert.deepEqual(Object.fromEntries(out.map(c=>[(c.after[0]??c.before[0]).name,c.kind])),{A:'new',B:'fixed',C:'persistent',D:'missing',E:'other',F:'new'});
 assert.match(out.find(c=>c.before[0]?.name==='E').reason,/no se comprobó/);
});
test('nunca empareja arbitrariamente duplicados ni casos sin nombre',()=>{
 const before=[item('duplicado','passed'),item('duplicado','failed'),item(null,'passed')];
 const after=[item('duplicado','passed'),item(null,'failed')];
 const out=compareReports(before,after);
 assert.equal(out.length,3);
 assert(out.every(x=>x.kind==='ambiguous'));
 assert(out.some(x=>x.before.length===2&&x.after.length===1));
 assert.deepEqual(compareReports([],[]),[]);
});
