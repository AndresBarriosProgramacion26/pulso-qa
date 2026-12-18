import test from 'node:test';
import assert from 'node:assert/strict';
import {compareReports,orderComparison} from '../model.mjs';
import {durationCSV,durationRows,selectComparison} from '../comparison-csv.mjs';

test('exports all selected measurable pairs in order and keeps signed numeric seconds',()=>{
 const row=(name,seconds,status='passed')=>({identity:name,name,seconds,status,classname:'QA',suitePath:['=QA'],message:'PRIVADO'});
 const base=[row('Reducción',3),row('+B',1),row('C',null),row('D',1),row('dup',1),row('dup',2)];
 const next=[row('Reducción',1),row('+B',5),row('C',2),row('D',2,'skipped'),row('dup',2)];
 const changes=compareReports(base,next);
 const pairs=durationRows(orderComparison(selectComparison(changes),'delta'));
 assert.deepEqual(pairs.map(({item})=>item.name),['+B','Reducción']);
 const csv=durationCSV(pairs);
 assert.match(csv,/"'\=QA","QA","'\+B",1,5,4/);
 assert.match(csv,/"Reducción",3,1,-2/);
 assert.doesNotMatch(csv,/PRIVADO|dup/);
 assert.equal(durationRows(selectComparison(changes,'all','Reducción',true)).length,0);
});
