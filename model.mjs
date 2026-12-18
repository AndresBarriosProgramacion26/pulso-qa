export const LIMIT = 2_000_000;
export const statuses = { passed:'Correcta', failed:'Fallida', error:'Error', skipped:'Omitida' };
// JUnit records test duration in seconds. Missing or malformed values are not zero.
export function parseDuration(value) {
  const token = value?.trim() ?? '';
  if (!/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(token)) return null;
  const seconds = Number(token);
  return Number.isFinite(seconds) ? seconds : null;
}

function suiteKey(item) { return JSON.stringify(item.suitePath ?? []); }

export function reportSuites(cases) {
  const suites = new Map();
  for (const item of cases) {
    const key = suiteKey(item);
    if (!suites.has(key)) {
      const label = (item.suitePath ?? []).map(part => part || '(sin nombre)').join(' / ') || '(sin nombre)';
      suites.set(key, {key, label, total:0, problems:0});
    }
    const suite = suites.get(key);
    suite.total++;
    suite.problems += Number(item.status === 'failed' || item.status === 'error');
  }
  // Keep the report order for suites with the same problem count.
  return [...suites.values()].sort((a, b) => b.problems - a.problems);
}

export const normalizeSearch=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const searchIndex=new WeakMap();
export function matchesCaseSearch(item,query){
 if(!searchIndex.has(item)){
  searchIndex.set(item,[item.name,item.suite,item.classname,(item.suitePath??[]).join(' / ')].map(normalizeSearch));
 }
 return searchIndex.get(item).some(value=>value.includes(query));
}
export function selectCases(cases, status, order, suite = '', search = '') {
  const query = normalizeSearch(search);
  const visible = cases.filter(item => (status === 'all' || item.status === status) &&
    (!suite || suiteKey(item) === suite) && (!query || matchesCaseSearch(item, query)));
  if (order === 'duration') {
    // Sort is stable: ties and unmeasured cases retain their order in the report.
    visible.sort((a, b) => (b.seconds ?? -1) - (a.seconds ?? -1));
  }
  return visible;
}

export function parseReport(xml, Parser = globalThis.DOMParser) {
  if (new TextEncoder().encode(xml).length > LIMIT) throw Error('El informe supera 2 MB.');
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(xml)) throw Error('No se permiten declaraciones DTD ni entidades.');
  const doc = new Parser().parseFromString(xml, 'text/xml');
  if (doc.getElementsByTagName('parsererror').length) throw Error('El XML no es válido.');
  const root = doc.documentElement;
  if (!['testsuite','testsuites'].includes(root.localName)) throw Error('La raíz debe ser testsuite o testsuites.');
  const cases = Array.from(root.getElementsByTagNameNS('*','testcase'));
  if (cases.length > 5000) throw Error('El informe supera 5.000 casos.');
  return cases.filter(node=>node.parentElement?.localName==='testsuite').map(node => {
    const children = Array.from(node.children);
    const detail = ['error','failure','skipped'].map(x=>children.find(el=>el.localName===x)).find(Boolean);
    const status = detail?.localName === 'failure' ? 'failed' : detail?.localName ?? 'passed';
    const duration = parseDuration(node.getAttribute('time'));
    const name=node.getAttribute('name') || '';
    const classname=node.getAttribute('classname') || '';
    const suitePath=[];
    for(let parent=node.parentElement;parent?.localName==='testsuite';parent=parent.parentElement){
      suitePath.push(parent.getAttribute('name') || '');
    }
    suitePath.reverse();
    const identity=name.trim() ? JSON.stringify([suitePath,classname,name]) : null;
    return { name:name || 'Sin nombre', identity, suitePath, classname, suite:classname || node.parentElement.getAttribute('name') || 'Sin grupo', status, seconds:duration,
      detail:detail ? [detail.getAttribute('message'), detail.textContent.trim()].filter(Boolean).join('\n').slice(0,12000) : '' };
  });
}
export function summarize(cases) {
  const totals = { passed:0, failed:0, error:0, skipped:0 };
  for (const item of cases) totals[item.status]++;
  return totals;
}

// Include only counters. Never carry names, filter text or diagnostics into the file.
export function reportSelectionSummary(cases) {
  const measured = cases.filter(item => Number.isFinite(item.seconds) && item.seconds >= 0 && item.status !== 'skipped').length;
  return { version:1, total:cases.length, statuses:summarize(cases), times:{measured, notMeasured:cases.length-measured} };
}

export const changeLabels = {new:'Nuevos fallos',fixed:'Corregidos',persistent:'Fallos persistentes',missing:'No aparecen ahora',ambiguous:'Sin emparejar',other:'Sin alerta de fallo'};
const bad=status=>status==='failed'||status==='error';
export function compareReports(before,after){
  const groups=new Map(), changes=[];
  for(const [side,cases] of [['before',before],['after',after]]){
    for(const item of cases){
      if(item.identity==null){
        changes.push({kind:'ambiguous',before:side==='before'?[item]:[],after:side==='after'?[item]:[],reason:'Caso sin nombre'});
        continue;
      }
      if(!groups.has(item.identity))groups.set(item.identity,{before:[],after:[]});
      groups.get(item.identity)[side].push(item);
    }
  }
  for(const pair of groups.values()){
    const {before,after}=pair;
    const prev=before[0]?.status, next=after[0]?.status;
    let kind='other',reason='';
    if(before.length>1||after.length>1){kind='ambiguous';reason='Identidad repetida en al menos un informe';}
    else if(!after.length)kind='missing';
    else if(bad(prev)&&bad(next))kind='persistent';
    else if(bad(prev)&&next==='passed')kind='fixed';
    else if(bad(next))kind='new';
    else if(bad(prev)&&next==='skipped')reason='Omitida ahora: no se comprobó la corrección';
    changes.push({...pair,kind,reason});
  }
  const rank=Object.keys(changeLabels);
  return changes.sort((a,b)=>rank.indexOf(a.kind)-rank.indexOf(b.kind));
}

// A time difference belongs to an unambiguously matched, measured execution on each side.
export function comparisonTiming(change) {
  if (change.kind === 'ambiguous' || change.before.length !== 1 || change.after.length !== 1) return null;
  const before = change.before[0].seconds, after = change.after[0].seconds;
  if (!Number.isFinite(before) || !Number.isFinite(after) || before < 0 || after < 0 ||
      change.before[0].status === 'skipped' || change.after[0].status === 'skipped') return null;
  return {before, after, delta: after - before};
}

export function orderComparison(changes, order) {
  if (order !== 'delta') return changes;
  return changes.map(change => ({change, delta: comparisonTiming(change)?.delta ?? -Infinity}))
    .sort((a, b) => a.delta === b.delta ? 0 : b.delta - a.delta)
    .map(({change}) => change);
}

export function countChanges(changes) {
  const counts = Object.fromEntries(Object.keys(changeLabels).map(key => [key, 0]));
  for (const {kind} of changes) counts[kind]++;
  return counts;
}

// Export aggregate counts only, leaving out case names and diagnostic text.
export function comparisonSummary(before, after, changes) {
  return {
    schemaVersion: 1,
    reports: {
      previous: {total: before.length, ...summarize(before)},
      current: {total: after.length, ...summarize(after)}
    },
    groups: {total: changes.length, ...countChanges(changes)}
  };
}
