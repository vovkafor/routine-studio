import assert from 'node:assert/strict';
import test from 'node:test';
import {analyze, mine, report, simulate} from '../src/engine.mjs';
import {parseTraces, token, limits} from '../src/domain.mjs';
import {demoTraces,tickets,workflow} from '../src/demo.mjs';

test('the sample yields five traceable steps with four distinct subjects', () => {
  const traces = demoTraces();
  const {patterns,plan} = analyze(traces);
  assert.equal(patterns.length,1);
  assert.equal(plan.support,4);
  assert.equal(plan.steps.length,5);
  for (const [index,step] of plan.steps.entries()) {
    assert.equal(step.evidence.length,4);
    for (const {traceId,actionIndex} of step.evidence) {
      assert.equal(token(traces.find(item => item.id===traceId).actions[actionIndex]),patterns[0].steps[index]);
    }
  }
});

test('three recordings of one request count once', () => {
  const trace = demoTraces()[0];
  assert.deepEqual(mine([trace,{...trace,id:'other'},{...trace,id:'third'}]),[]);
});

test('multiple occurrences in one recording retain offsets without increasing support', () => {
  const traces = demoTraces().slice(0,3);
  traces[0].actions = [...traces[0].actions,...traces[0].actions];
  const {plan} = analyze(traces);
  assert.equal(plan.support,3);
  assert.equal(plan.steps[0].evidence.length,4);
  assert.equal(plan.steps[0].evidence[1].actionIndex,5);
});

test('same cohort can hide the workflow in a longer sequence without losing the typed plan', () => {
  const traces = demoTraces().slice(0,4).map(item => ({...item,actions:[{kind:'note'},...item.actions]}));
  const {plan,patterns} = analyze(traces);
  assert.equal(patterns[0].steps[0],'note');
  assert.equal(plan.steps[0].evidence[0].actionIndex,1);
});

test('repeated unsupported operations are discoverable but do not compile', () => {
  const traces = demoTraces().slice(0,4).map(item => ({...item,actions:[{kind:'open'},{kind:'inspect'},{kind:'note'}]}));
  const {plan,patterns} = analyze(traces);
  assert.equal(patterns[0].support,4);
  assert.equal(plan,null);
});

test('conflict quarantines the affected route even with a majority', () => {
  const traces = [...demoTraces(),{id:'conflict',subject:{...tickets[0],id:'conflicted'},actions:workflow('General')}];
  const run = simulate(traces,tickets[5]);
  assert.equal(run.status,'needs_input');
  assert.match(run.questions[0],/Finance/);
  assert.deepEqual(analyze(traces).plan.steps[3].operation.rules.map(rule=>rule.team),['it']);
});

test('one subject cannot substantiate a second route from an inconsistent snapshot', () => {
  const traces = demoTraces();
  traces.push({...traces[0],id:'new',subject:{...traces[0].subject,team:'IT'},actions:workflow('Access')});
  const rules = analyze(traces).plan.steps[3].operation.rules;
  assert.deepEqual(rules.flatMap(rule => rule.examples),['RQ-1051','RQ-1059']);
});

test('complete dry run projects only captured fields and never mutates inputs', () => {
  const traces = demoTraces();
  const ticket = {...tickets[5],team:'  FINANCE  '};
  const previous = structuredClone({traces,ticket});
  const run = simulate(traces,ticket);
  assert.deepEqual(run.expected,{draft:{title:ticket.title,requester:ticket.requester,category:'Billing'},status:'prepared'});
  assert.equal(run.applied,false);
  assert.deepEqual({traces,ticket},previous);
});

test('missing requester blocks its step and leaves downstream steps unexecuted', () => {
  const run = simulate(demoTraces(),tickets[6]);
  assert.deepEqual(run.steps.map(step=>step.state),['simulated','simulated','blocked','skipped','skipped']);
  assert.equal(run.expected,null);
  assert.equal(run.applied,false);
});

test('unknown and missing teams yield different clarification questions', () => {
  const unknown = simulate(demoTraces(),tickets[7]);
  const missing = simulate(demoTraces(),{...tickets[7],team:' '});
  assert.match(unknown.questions[0],/Procurement/);
  assert.match(missing.questions[0],/owns this request/);
});

test('untrusted actions, malformed arguments, duplicate IDs and trace overflow are rejected', () => {
  const [trace] = demoTraces();
  for (const input of [[trace,trace],[{...trace,actions:[{kind:'send'}]}],
    [{...trace,actions:[{kind:'copy',field:'password'}]}],Array(limits.traces+1).fill(trace)]) {
    assert.throws(() => parseTraces(input));
  }
});

test('audit corroborates a run or records discovery alone', () => {
  const traces = demoTraces();
  assert.deepEqual(report(traces,tickets[5]).run,simulate(traces,tickets[5]));
  assert.equal(report(traces,null).run,null);
  assert.equal(report([],tickets[5]).run,null);
});
