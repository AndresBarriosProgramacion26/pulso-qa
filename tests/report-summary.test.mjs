import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reportSelectionSummary,selectCases} from '../model.mjs';

test('only numeric fields leave the report; zero is measured, skips and invalid times are not',()=>{
  const secret={name:'PRIVATE_NAME',suitePath:['PRIVATE_SUITE'],classname:'PRIVATE_CLASS',detail:'PRIVATE_TRACE'};
  const cases=[{...secret,status:'passed',seconds:0},{...secret,status:'failed',seconds:1.1},
    {...secret,status:'skipped',seconds:1},{...secret,status:'error',seconds:null},
    {...secret,status:'passed',seconds:Infinity}];
  const info=reportSelectionSummary(cases);
  assert.deepEqual(info,{version:1,total:5,statuses:{passed:2,failed:1,error:1,skipped:1},times:{measured:2,notMeasured:3}});
  assert.doesNotMatch(JSON.stringify(info),/PRIVATE/);
});

test('the selected suite, status and search apply before counting and order is irrelevant',()=>{
  const inputs=[{name:'café',suitePath:['A'],status:'passed',seconds:0},
    {name:'café',suitePath:['B'],status:'passed',seconds:1},
    {name:'té',suitePath:['A'],status:'passed',seconds:3},
    {name:'café',suitePath:['A'],status:'failed',seconds:4}];
  const key=JSON.stringify(['A']);
  const selected=(order)=>reportSelectionSummary(selectCases(inputs,'passed',order,key,'CAFE'));
  assert.equal(selected('report').total,1);
  assert.deepEqual(selected('duration'),selected('report'));
  assert.equal(reportSelectionSummary(selectCases(inputs,'all','report','','no-match')).total,0);
});
