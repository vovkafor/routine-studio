// @ts-check
import {label, limits, parseTicket, parseTraces, teamKey, token} from './domain.mjs';
/** @import {Pattern, Occurrence, Trace, Plan, Rule, Operation, Run, RunStep, Category, Ticket} from './domain.mjs' */

export const policy = Object.freeze({minSupport:3, minRuleExamples:2, minLength:3});

/** @param {unknown} input @param {number} [minSupport] @param {boolean} [collapse] @returns {Pattern[]} */
export function mine(input, minSupport = policy.minSupport, collapse = true) {
  if (!Number.isInteger(minSupport) || minSupport < 2) throw new Error('Support must be an integer of at least two.');
  const traces = parseTraces(input);
  /** @type {Map<string,{steps:string[],occurrences:Occurrence[],subjects:Set<string>}>} */
  const windows = new Map();
  for (const {id,subject,actions} of traces) {
    const tokens = actions.map(token);
    for (let offset = 0; offset <= tokens.length - policy.minLength; offset++) {
      for (let size = policy.minLength; size <= limits.window && offset + size <= tokens.length; size++) {
        const steps = tokens.slice(offset,offset+size);
        const key = JSON.stringify(steps);
        const group = windows.get(key) ?? {steps,occurrences:[],subjects:new Set()};
        group.occurrences.push({traceId:id,subjectId:subject.id,offset});
        group.subjects.add(subject.id);
        windows.set(key, group);
      }
    }
  }
  const ranked = [...windows.values()].filter(item => item.subjects.size >= minSupport)
    .sort((a,b) => b.steps.length - a.steps.length || b.subjects.size - a.subjects.size ||
      a.steps.join('|').localeCompare(b.steps.join('|'),'en'));
  const cohorts = new Map();
  /** @type {Pattern[]} */
  const patterns = [];
  for (const item of ranked) {
    const cohort = JSON.stringify([...item.subjects].sort());
    const key = item.steps.join('|');
    /** @type {Set<string>} */
    const covered = cohorts.get(cohort) ?? new Set();
    if (collapse && covered.has(key)) continue;
    patterns.push({steps:item.steps,support:item.subjects.size,occurrences:item.occurrences});
    for (let offset = 0; offset < item.steps.length; offset++) {
      for (let end = offset + policy.minLength; end <= item.steps.length; end++) {
        covered.add(item.steps.slice(offset,end).join('|'));
      }
    }
    cohorts.set(cohort,covered);
  }
  return patterns;
}

/** @param {Trace[]} traces @returns {Rule[]} */
function inferRules(traces) {
  /** @type {Map<string, Map<Category,Set<string>>>} */
  const votes = new Map();
  const tracesBySubject = new Map();
  for (const trace of traces) {
    const team = teamKey(trace.subject.team);
    if (!team) continue;
    const seenTeams = tracesBySubject.get(trace.subject.id) ?? new Set();
    seenTeams.add(team);
    tracesBySubject.set(trace.subject.id,seenTeams);
    const choices = votes.get(team) ?? new Map();
    for (const action of trace.actions) {
      if (action.kind !== 'category') continue;
      const examples = choices.get(action.value) ?? new Set();
      examples.add(trace.subject.id);
      choices.set(action.value,examples);
    }
    votes.set(team,choices);
  }
  /** @type {Rule[]} */
  const rules = [];
  for (const [team,choices] of votes) {
    if (choices.size !== 1) continue;
    for (const [category,subjects] of choices) {
      // Ambiguous identity cannot contribute evidence for multiple routes.
      const examples = [...subjects].filter(id => tracesBySubject.get(id)?.size === 1).sort();
      if (examples.length >= policy.minRuleExamples) rules.push({team,category,examples});
    }
  }
  return rules.sort((a,b) => a.team.localeCompare(b.team,'en'));
}

const grammar = 'open|copy:title|copy:requester|category|draft';
/** @param {Pattern} pattern */
const isSupported = pattern => pattern.steps.join('|') === grammar;
/** @param {unknown} input */
export function analyze(input) {
  const traces = parseTraces(input);
  const patterns = mine(traces);
  const selected = patterns.find(isSupported) ?? mine(traces,policy.minSupport,false).find(isSupported);
  if (!selected) return {patterns,plan:null,reason:'No supported request workflow reached the distinct request threshold.'};
  const byId = new Map(traces.map(trace => [trace.id,trace]));
  const examples = selected.occurrences.flatMap(({traceId,offset}) => {
    const trace = byId.get(traceId);
    return trace ? [{...trace,actions:trace.actions.slice(offset,offset+selected.steps.length)}] : [];
  });
  const rules = inferRules(examples);
  if (!rules.length) return {patterns,plan:null,reason:'No team has enough consistent category examples.'};
  /** @type {Operation[]} */
  const operations = [{kind:'open'},{kind:'copy',field:'title'},{kind:'copy',field:'requester'},
    {kind:'category',rules},{kind:'draft'}];
  /** @type {Plan} */
  const plan = {version:1,support:selected.support,steps:operations.map((operation,index) => ({
    operation,evidence:selected.occurrences.map(item => ({traceId:item.traceId,actionIndex:item.offset+index}))
  }))};
  return {patterns,plan,reason:null};
}

/** @param {unknown} traces @param {unknown} input @returns {Run} */
export function simulate(traces,input) {
  const plan = analyze(traces).plan;
  if (!plan) throw new Error('Record a supported workflow before running a preview.');
  return execute(plan,parseTicket(input));
}

/** @param {Plan} plan @param {Ticket} input @returns {Run} */
function execute(plan,input) {
  /** @type {RunStep[]} */
  const steps = [];
  const questions = [];
  /** @type {Category|null} */
  let category = null;
  const captured = {title:'',requester:''};
  for (const [index,{operation}] of plan.steps.entries()) {
    const name = label(operation.kind === 'copy' ? token(operation) : operation.kind);
    if (questions.length) {
      steps.push({index,label:name,state:'skipped',detail:'Waiting for the previous step.'});
      continue;
    }
    let detail = '';
    switch (operation.kind) {
      case 'open':
        detail = 'Load ' + input.id + ' from the supplied input.';
        break;
      case 'copy':
        if (!input[operation.field]) questions.push(operation.field === 'requester' ? 'Who requested this?' : 'What is the request ' + operation.field + '?');
        if (operation.field !== 'team') captured[operation.field] = input[operation.field];
        detail = input[operation.field];
        break;
      case 'category': {
        const rule = operation.rules.find(rule => rule.team === teamKey(input.team));
        if (!input.team) questions.push('Which team owns this request?');
        else if (!rule) questions.push('Which category should be used for team “' + input.team + '”?');
        else {
          category = rule.category;
          detail = category + ' · supported by ' + rule.examples.join(', ');
        }
        break;
      }
      case 'draft':
        detail = 'Preview a prepared draft with the captured fields.';
    }
    steps.push({index,label:name,state:questions.length?'blocked':'simulated',detail:questions.at(-1) ?? detail});
  }
  return {input,status:questions.length?'needs_input':'ready',questions,steps,applied:false,
    expected:category && !questions.length ? {draft:{...captured,category},status:'prepared'} : null};
}

/** @param {unknown} input @param {unknown} ticket */
export function report(input,ticket) {
  const traces = parseTraces(input);
  const analysis = analyze(traces);
  return {schemaVersion:1,policy,source:traces,analysis,run:analysis.plan && ticket != null ? execute(analysis.plan,parseTicket(ticket)) : null};
}
