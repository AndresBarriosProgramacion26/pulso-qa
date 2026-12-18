import {changeLabels,statuses,normalizeSearch,matchesCaseSearch,comparisonTiming} from './model.mjs';

export function selectComparison(changes,kind='all',search='',increasesOnly=false,minimumMs=0){
 const query=normalizeSearch(search);
 return changes.filter(change=>{
  if(kind!=='all'&&change.kind!==kind)return false;
  if(increasesOnly){
   const delta=comparisonTiming(change)?.delta??0;
   if(delta<=0||Math.round(delta*1000)<minimumMs)return false;
  }
  return !query||change.before.some(item=>matchesCaseSearch(item,query))||change.after.some(item=>matchesCaseSearch(item,query));
 });
}
function excelText(value){
 let s=String(value??'');
 if(/^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(s))s="'"+s;
 return '"'+s.replaceAll('"','""')+'"';
}
function side(cases){
 if(!cases.length)return 'No figura';
 if(cases.length===1)return statuses[cases[0].status];
 const counts=Object.fromEntries(Object.keys(statuses).map(status=>[status,0]));
 for(const c of cases)counts[c.status]++;
 return Object.entries(counts).filter(([,n])=>n>0).map(([status,n])=>statuses[status]+': '+n).join('; ');
}
export function comparisonCSV(changes){
 const rows=[['Cambio','Suite','Clase','Prueba','Antes','Ahora','Casos antes','Casos ahora']];
 for(const change of changes){
  const item=change.after[0]??change.before[0];
  const scope=item.suitePath?.filter(x=>x).join(' / ')||'';
  rows.push([changeLabels[change.kind],scope,item.classname,item.name,side(change.before),side(change.after),change.before.length,change.after.length]);
 }
 return '\ufeff'+rows.map(row=>row.map(excelText).join(',')).join('\r\n')+'\r\n';
}
