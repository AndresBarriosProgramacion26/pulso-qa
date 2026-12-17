import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDuration,selectCases,reportSuites} from '../model.mjs';

test('distinguishes reported zero from missing or invalid JUnit durations',()=>{
  for(const v of [null,'',' ','NaN','Infinity','1e309','0x10','1,2','-1','2 s']) {
    assert.equal(parseDuration(v),null,v);
  }
  for(const [v,n] of [['0',0],['+0.00',0],[' 2.5 ',2.5],['.5',0.5],['5e-4',0.0005]]) {
    assert.equal(parseDuration(v),n,v);
  }
});

test('orders by duration before pagination without mutating report or ignoring status',()=>{
  const names=['unknown','tie1','zero','long','tie2','tiny','unknown2'];
  const seconds=[null,2,0,10,2,0.0001,null];
  const cases=names.map((name,i)=>({name,seconds:seconds[i],status:i===3?'failed':'passed'}));
  assert.deepEqual(selectCases(cases,'all','report').map(c=>c.name),names);
  assert.deepEqual(selectCases(cases,'all','duration').map(c=>c.name),['long','tie1','tie2','tiny','zero','unknown','unknown2']);
  assert.deepEqual(selectCases(cases,'passed','duration').map(c=>c.name),['tie1','tie2','tiny','zero','unknown','unknown2']);
  assert.deepEqual(cases.map(c=>c.name),names);
});

test('summarizes exact nested suite paths and combines suite, status and duration',()=>{
 const item=(suitePath,status,seconds)=>({suitePath,status,seconds});
 const auth=item(['App','Auth'],'passed',1), admin=item(['Admin','Auth'],'failed',3);
 const err=item(['Admin','Auth'],'error',7), blank=item([''],'skipped',0);
 const passed=item(['Admin','Auth'],'passed',50);
 const cases=[auth,admin,err,blank,passed];
 const suites=reportSuites(cases);
 assert.deepEqual(suites.map(({label,total,problems})=>[label,total,problems]),[
  ['Admin / Auth',3,2], ['App / Auth',1,0], ['(sin nombre)',1,0]
 ]);
 assert.deepEqual(selectCases(cases,'all','duration',suites[0].key),[passed,err,admin]);
 assert.deepEqual(selectCases(cases,'failed','duration',suites[0].key),[admin]);
 assert.deepEqual(selectCases(cases,'failed','duration',suites[1].key),[]);
});
