import test from 'node:test';
import assert from 'node:assert/strict';
import {compareReports, comparisonTiming, orderComparison} from '../model.mjs';
import {selectComparison} from '../comparison-csv.mjs';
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

const timed = (id, seconds, status='passed') => ({...item(id,status),seconds});
test('only compares measured, unambiguous and non-skipped pairs', () => {
  const prev = [timed('zero',0),timed('invalid',null),timed('omitted',5,'skipped'),timed('repeat',1),timed('repeat',2),timed('missing',1)];
  const next = [timed('zero',0),timed('invalid',2),timed('omitted',0),timed('repeat',3),timed('new',4)];
  const pairs = compareReports(prev,next);
  assert.deepEqual(comparisonTiming(pairs.find(pair=>pair.before[0]?.name==='zero')), {before:0,after:0,delta:0});
  assert(pairs.filter(pair=>pair.before[0]?.name!=='zero').every(pair=>comparisonTiming(pair)===null));
});
test('orders changes by signed delta, preserves ties and the input', () => {
  const prev = [timed('missing time',null),timed('reduction',4),timed('first tie',0),timed('second tie',2),timed('zero',0),timed('small',0)];
  const next = [timed('missing time',5),timed('reduction',1),timed('first tie',1),timed('second tie',3),timed('zero',0),timed('small',0.0004)];
  const changes = compareReports(prev,next);
  const names = value => value.map(pair=>pair.after[0].name);
  assert.deepEqual(names(orderComparison(changes,'delta')), ['first tie','second tie','small','zero','reduction','missing time']);
  assert.deepEqual(names(orderComparison(changes,'category')),prev.map(row=>row.name));
});

test('minimum increases include the rounded boundary and keep existing filters',()=>{
 const before=[timed('borde',5),timed('redondeado',0),timed('debajo',0),timed('omisión',1,'skipped'),timed('sin tiempo',null),timed('reducción',2)];
 const after=[timed('borde',5.01),timed('redondeado',0.0096),timed('debajo',0.0094),timed('omisión',2),timed('sin tiempo',3),timed('reducción',1)];
 const changes=compareReports(before,after);
 const names=rows=>rows.map(row=>row.after[0].name);
 assert.deepEqual(names(selectComparison(changes,'other','',true,10)),['borde','redondeado']);
 assert.deepEqual(names(selectComparison(changes,'other','BORDE',true,10)),['borde']);
 assert.deepEqual(names(selectComparison(changes,'new','',true,10)),[]);
 assert.deepEqual(names(selectComparison(changes,'all','',true,11)),[]);
 assert.deepEqual(names(selectComparison(changes,'all','',false,10)),after.map(item=>item.name));
 assert.deepEqual(names(selectComparison(changes,'all','',true)),['borde','redondeado','debajo']);
});
