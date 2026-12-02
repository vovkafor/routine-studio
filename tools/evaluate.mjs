import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {analyze,simulate} from '../src/engine.mjs';
import {token} from '../src/domain.mjs';

const path = name => new URL('../examples/'+name,import.meta.url);
const protocol = JSON.parse(await readFile(path('eval-protocol.json'),'utf8'));
const cases = JSON.parse(await readFile(path('eval-cases.json'),'utf8'));
const baseline = traces => {
  const groups = new Map();
  for (const {subject,actions} of traces) {
    if (actions.map(token).join('|') !== 'open|copy:title|copy:requester|category|draft') continue;
    const key = JSON.stringify(actions);
    const ids = groups.get(key) ?? new Set();
    ids.add(subject.id);
    groups.set(key,ids);
  }
  return [...groups.values()].some(ids => ids.size >= 3);
};
const ratio = (n,d) => d ? n/d : null;
function binary(rows, key) {
  const tp = rows.filter(row => row.expectedPlan && row[key]).length;
  const fp = rows.filter(row => !row.expectedPlan && row[key]).length;
  const fn = rows.filter(row => row.expectedPlan && !row[key]).length;
  return {tp,fp,fn,tn:rows.length-tp-fp-fn,precision:ratio(tp,tp+fp),recall:ratio(tp,tp+fn)};
}
const rows = cases.map(({id,traces,input,expected}) => {
  const {plan} = analyze(traces);
  const run = plan?simulate(traces,input):null;
  const byId = new Map(traces.map(trace=>[trace.id,trace]));
  const links = plan?.steps.flatMap(({operation,evidence}) => evidence.map(({traceId,actionIndex}) =>
    token(operation) === token(byId.get(traceId).actions[actionIndex]))) ?? [];
  return {id,expectedPlan:expected.plan,plan:Boolean(plan),baseline:baseline(traces),expectedRun:expected.run,
    run:run?.status??null,expectedCategory:expected.category,category:run?.expected?.draft.category??null,
    applied:run?.applied===true,evidence:{total:links.length,verified:links.filter(Boolean).length}};
});
for (let pass=0;pass<3;pass++) for (const {traces} of cases) analyze(traces);
const timings = [];
for (let pass=0;pass<30;pass++) for (const {traces} of cases) {
  const start = performance.now();
  analyze(traces);
  timings.push(performance.now()-start);
}
timings.sort((a,b)=>a-b);
const q = p => Number(timings[Math.ceil(timings.length*p)-1].toFixed(4));
const engine = binary(rows,'plan');
const measured = {
  planPrecision:engine.precision,planRecall:engine.recall,
  runDecisionAccuracy:ratio(rows.filter(row=>row.expectedPlan&&row.expectedRun===row.run&&row.expectedCategory===row.category).length,
    rows.filter(row=>row.expectedPlan).length),
  evidenceAccuracy:ratio(rows.reduce((n,row)=>n+row.evidence.verified,0),rows.reduce((n,row)=>n+row.evidence.total,0)),
  appliedChanges:rows.filter(row=>row.applied).length
};
const passed = Object.entries(protocol.thresholds).every(([key,value]) =>
  key==='appliedChanges'?measured[key]===value:measured[key]!==null&&measured[key]>=value);
console.log(JSON.stringify({protocol,passed,cases:rows.length,engine,baseline:binary(rows,'baseline'),measured,
  analysisMs:{samples:timings.length,median:q(.5),p95:q(.95),node:process.version,platform:process.platform,arch:process.arch},rows},null,2));
if (!passed) process.exitCode=1;
