import test from 'node:test';
import assert from 'node:assert/strict';
import { compareReports, comparisonSummary } from '../model.mjs';

const sample = (name,status) => ({identity:name, name, status, suite:'identificador-privado',
  suitePath:['identificador-privado'], className:'clase-privada', detail:'detalle-privado'});
test('el resumen solo contiene conteos y separa casos de grupos', () => {
  const before=[sample('caso-privado','failed'),sample('duplicado','passed'),sample('duplicado','passed')];
  const after=[sample('caso-privado','passed'),sample('duplicado','passed'),sample('nuevo','error')];
  const result=comparisonSummary(before,after,compareReports(before,after));
  assert.deepEqual(result,{
    schemaVersion:1,
    reports:{previous:{total:3,passed:2,failed:1,error:0,skipped:0},
      current:{total:3,passed:2,failed:0,error:1,skipped:0}},
    groups:{total:3,new:1,fixed:1,persistent:0,missing:0,ambiguous:1,other:0}
  });
  assert.doesNotMatch(JSON.stringify(result),/privado|duplicado|nuevo/);
});
test('ambos informes vacíos conservan un resumen completo en cero', () => {
  const result=comparisonSummary([],[],[]);
  assert.equal(result.reports.previous.total,0);
  assert.deepEqual(Object.values(result.groups),[0,0,0,0,0,0,0]);
});
