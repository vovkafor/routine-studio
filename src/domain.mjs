// @ts-check
/** @typedef {'title'|'requester'|'team'} Field */
/** @typedef {'Billing'|'Access'|'General'} Category */
/** @typedef {{id:string,title:string,requester:string,team:string}} Ticket */
/** @typedef {{kind:'open'|'draft'|'inspect'|'note'}|{kind:'copy',field:Field}|{kind:'category',value:Category}} Action */
/** @typedef {{id:string, subject:Ticket, actions:Action[]}} Trace */
/** @typedef {{traceId:string,subjectId:string,offset:number}} Occurrence */
/** @typedef {{steps:string[],support:number,occurrences:Occurrence[]}} Pattern */
/** @typedef {{team:string, category:Category, examples:string[]}} Rule */
/** @typedef {{kind:'open'|'draft'}|{kind:'copy',field:Field}|{kind:'category',rules:Rule[]}} Operation */
/** @typedef {{version:1, support:number, steps:{operation:Operation,evidence:{traceId:string,actionIndex:number}[]}[]}} Plan */
/** @typedef {{draft:{title:string,requester:string,category:Category},status:'prepared'}} Projection */
/** @typedef {{index:number,label:string,state:'simulated'|'blocked'|'skipped',detail:string}} RunStep */
/** @typedef {{input:Ticket,status:'ready'|'needs_input',questions:string[],steps:RunStep[],expected:Projection|null,applied:false}} Run */

export const limits = Object.freeze({traces: 200, actions: 40, window: 8, length: 240});
/** @type {readonly Field[]} */
export const fields = Object.freeze(['title','requester','team']);
/** @type {readonly Category[]} */
export const categories = Object.freeze(['Billing','Access','General']);

/** @param {unknown} value @returns {Record<string,unknown>} */
function record(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object.');
  return /** @type {Record<string,unknown>} */ (value);
}

/** @param {unknown} value @param {string} field @param {boolean} [required] */
function string(value, field, required = true) {
  if (typeof value !== 'string' || value.length > limits.length || (required && !value.trim())) {
    throw new Error('Invalid ' + field + '.');
  }
  return value.trim();
}

/** @param {unknown} value @returns {Ticket} */
export function parseTicket(value) {
  const ticket = record(value);
  return {id: string(ticket.id,'ticket id'), title: string(ticket.title,'title',false),
    requester: string(ticket.requester,'requester',false), team: string(ticket.team,'team',false)};
}

/** @param {unknown} value @returns {Action} */
export function parseAction(value) {
  const action = record(value);
  switch (action.kind) {
    case 'open': case 'draft': case 'inspect': case 'note': return {kind: action.kind};
    case 'copy':
      if (fields.some(field => field === action.field)) return {kind: 'copy',field: /** @type {Field} */ (action.field)};
      break;
    case 'category':
      if (categories.some(category => category === action.value)) return {kind:'category',value: /** @type {Category} */ (action.value)};
  }
  throw new Error('Unsupported action or argument.');
}

/** @param {unknown} input @returns {Trace[]} */
export function parseTraces(input) {
  if (!Array.isArray(input) || input.length > limits.traces) throw new Error('Invalid trace collection.');
  const ids = new Set();
  return input.map(value => {
    const trace = record(value);
    const id = string(trace.id,'trace id');
    if (ids.has(id)) throw new Error('Duplicate trace ID: ' + id);
    ids.add(id);
    if (!Array.isArray(trace.actions) || !trace.actions.length || trace.actions.length > limits.actions) {
      throw new Error('Invalid action count for ' + id + '.');
    }
    return {id,subject:parseTicket(trace.subject),actions:trace.actions.map(parseAction)};
  });
}

/** @param {Action} action */
export function token(action) {
  return action.kind === 'copy' ? 'copy:' + action.field : action.kind;
}

/** @param {string} value */
export function label(value) {
  switch (value) {
    case 'open': return 'Open request';
    case 'copy:title': return 'Copy title';
    case 'copy:requester': return 'Copy requester';
    case 'copy:team': return 'Copy team';
    case 'category': return 'Assign category';
    case 'draft': return 'Prepare draft';
    case 'inspect': return 'Inspect timeline';
    case 'note': return 'Review notes';
    default: return value;
  }
}

/** @param {string} value */
export function teamKey(value) {
  return value.trim().toLowerCase();
}
