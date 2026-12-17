import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDuration,selectCases} from '../model.mjs';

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
