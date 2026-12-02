// @ts-check
import {categories, label, limits, parseAction, token} from './domain.mjs';
import {analyze, report, simulate} from './engine.mjs';
import {demoTraces, tickets} from './demo.mjs';
/** @import {Action,Trace,Run,Ticket} from './domain.mjs' */

/** @template {HTMLElement} T @param {string} id @param {{new():T}} type @returns {T} */
function get(id,type) {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error('Missing UI element: '+id);
  return element;
}
/** @template {keyof HTMLElementTagNameMap} T @param {T} tag @param {string} [value] @param {string} [className] */
function el(tag,value='',className='') {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

const discover = get('discover', HTMLElement);
const preview = get('preview', HTMLElement);
const discoverTab = get('tab-discover', HTMLButtonElement);
const previewTab = get('tab-preview', HTMLButtonElement);
const traceList = get('trace-list',HTMLElement);
const announce = get('announce',HTMLElement);
const result = get('result',HTMLElement);
const load = get('load',HTMLButtonElement);
const form = get('preview-form',HTMLFormElement);
const run = get('run',HTMLButtonElement);
const exportButton = get('export',HTMLButtonElement);
const scenario = get('scenario',HTMLSelectElement);
const recorder = get('recorder',HTMLDialogElement);
const recordTicket = get('record-ticket',HTMLSelectElement);
const capture = get('capture',HTMLElement);
const start = get('start',HTMLButtonElement);
const save = get('save',HTMLButtonElement);
const undo = get('undo',HTMLButtonElement);
const recStatus = get('rec-status',HTMLElement);
/** @type {Trace[]} */
let traces = [];
/** @type {Action[]} */
let actions = [];
/** @type {Ticket|null} */
let previewedInput = null;

/** @param {boolean} showPreview */
function selectTab(showPreview) {
  for (const [tab,active] of [[discoverTab,!showPreview],[previewTab,showPreview]]) {
    if (!(tab instanceof HTMLButtonElement)) continue;
    tab.setAttribute('aria-selected',String(active));
    tab.tabIndex = active ? 0 : -1;
  }
  discover.hidden = showPreview;
  preview.hidden = !showPreview;
}
discoverTab.onclick = () => selectTab(false);
previewTab.onclick = () => selectTab(true);
for (const tab of [discoverTab,previewTab]) tab.onkeydown = event => {
  if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  const showPreview = event.key === 'End' || (event.key !== 'Home' && tab === discoverTab);
  selectTab(showPreview);
  (showPreview?previewTab:discoverTab).focus();
};

/** @param {Action} action */
function actionText(action) {
  return label(token(action)) + (action.kind === 'category' ? ' → ' + action.value : '');
}

/** @param {string} traceId @param {number} index */
const anchor = (traceId,index) => traceId+'-action-'+index;

function renderTraces() {
  get('trace-count',HTMLElement).textContent = String(traces.length);
  traceList.replaceChildren();
  if (!traces.length) traceList.append(el('p','No recordings yet. Load the sample or record actions in the test inbox.','empty'));
  for (const trace of traces) {
    const details = el('details','','trace');
    const summary = el('summary');
    summary.append(el('strong',trace.subject.title || 'Untitled request'));
    details.append(summary,el('small',trace.id+' · '+trace.subject.id+' · '+trace.actions.length+' actions'));
    const list = el('ol');
    trace.actions.forEach((action,index) => {
      const item = el('li',actionText(action));
      item.id = anchor(trace.id,index);
      item.tabIndex = -1;
      list.append(item);
    });
    details.append(list);
    traceList.append(details);
  }
}

/** @param {number} number @param {string} name @param {string} [detail] */
function step(number,name,detail='') {
  const item = el('li');
  item.append(el('span',String(number).padStart(2,'0'),'step-num'),el('span',name,'step-name'),
    el('span',detail,'step-detail'));
  return item;
}

function renderDiscovery() {
  const {plan,patterns,reason} = analyze(traces);
  discover.replaceChildren();
  const heading = el('div','','panel-heading');
  const title = el('div','','heading-row');
  title.append(el('h2',plan?'Request preparation':'Workflow discovery'));
  if (plan) title.append(el('span',plan.support+' distinct requests','tag good'));
  heading.append(el('p',plan?'PROPOSED WORKFLOW':'RECORDED EVIDENCE','eyebrow'),title,el('p',plan?
    'This sequence repeats across recorded requests. Open an evidence link to inspect the original action.' :
    traces.length ? reason ?? '' : 'Start from five sample recordings or capture your own sequence in the test inbox.'));
  discover.append(heading);
  run.disabled = !plan;
  if (plan) {
    const list = el('ol','','steps');
    plan.steps.forEach(({operation,evidence},index) => {
      const item = step(index+1,operation.kind === 'category' ? label('category') : label(token(operation)));
      const links = item.lastElementChild;
      for (const {traceId,actionIndex} of evidence.slice(0,4)) {
        const link = el('a',traceId+' · '+(actionIndex+1));
        const id = anchor(traceId,actionIndex);
        link.href = '#'+id;
        link.onclick = event => {
          const source = document.getElementById(id);
          const parent = source?.closest('details');
          if (parent && source) {
            event.preventDefault();
            parent.open = true;
            source.focus();
            source.scrollIntoView({block:'nearest'});
          }
        };
        links?.append(link);
      }
      if (evidence.length>4) links?.append(el('span','+'+(evidence.length-4)+' in report'));
      list.append(item);
    });
    const routing = plan.steps.flatMap(({operation}) => operation.kind==='category'?operation.rules:[]);
    const parameters = el('p','Category rules: '+routing.map(item => item.team+' → '+item.category).join(' · '),'subline');
    const button = el('button','Open dry run ↗','primary');
    button.onclick = () => {selectTab(true); previewTab.focus();};
    discover.append(list,parameters,button);
  }
  if (patterns.length) {
    const details = el('details','','disclosure');
    details.append(el('summary','Detected sequences ('+patterns.length+')'));
    const examples = el('ul');
    for (const pattern of patterns.slice(0,12)) {
      examples.append(el('li',pattern.steps.map(label).join(' → ')+' · '+pattern.support+' distinct requests'));
    }
    if (patterns.length>12) examples.append(el('li','See all sequences in the audit report.'));
    details.append(examples);
    discover.append(details);
  }
}

/** @param {Run} rehearsal */
function renderRun(rehearsal) {
  const card = el('section','','run-result');
  const heading = el('div','','heading-row');
  heading.append(el('h3',rehearsal.expected?'Expected changes':'Preview paused'),
    el('span',rehearsal.expected?'SIMULATED':'NEEDS INPUT','tag '+(rehearsal.expected?'good':'wait')));
  card.append(heading);
  const steps = el('ol','','steps');
  for (const entry of rehearsal.steps) {
    const item = step(entry.index+1,entry.label,entry.state+' · '+entry.detail);
    if (entry.state==='blocked') item.className = 'blocked';
    steps.append(item);
  }
  card.append(steps);
  if (rehearsal.expected) card.append(el('pre',JSON.stringify(rehearsal.expected,null,2)));
  card.append(el('p','Applied changes: 0','subline'));
  result.replaceChildren(card);
  announce.textContent = rehearsal.expected ? 'Preview ready. No changes applied.' : rehearsal.questions[0];
}

/** @param {string} announcement */
function invalidate(announcement) {
  previewedInput = null;
  result.replaceChildren();
  exportButton.disabled = traces.length === 0;
  announce.textContent = announcement;
}

load.onclick = () => {
  traces = demoTraces();
  load.disabled = true;
  renderTraces();
  renderDiscovery();
  invalidate('Loaded five sample recordings.');
};

/** @param {string} name */
function inputField(name) {
  const field = form.elements.namedItem(name);
  if (!(field instanceof HTMLInputElement)) throw new Error('Missing field '+name);
  return field;
}
function selectedTicket() {
  return tickets[Number(scenario.value)];
}
function resetForm() {
  const ticket = selectedTicket();
  for (const name of /** @type {const} */ (['title','requester','team'])) inputField(name).value = ticket[name];
  invalidate('Preview inputs updated.');
}
scenario.onchange = resetForm;
form.oninput = () => invalidate('Preview inputs updated.');
form.addEventListener('submit', event => {
  event.preventDefault();
  const draft = {...selectedTicket(),title:inputField('title').value,
    requester:inputField('requester').value,team:inputField('team').value};
  const rehearsal = simulate(traces,draft);
  previewedInput = rehearsal.input;
  renderRun(rehearsal);
});
exportButton.onclick = () => {
  const audit = report(traces,previewedInput);
  const url = URL.createObjectURL(new Blob([JSON.stringify(audit,null,2)+'\n'],{type:'application/json'}));
  const link = el('a');
  link.href = url;
  link.download = 'routine-studio-audit.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
};

for (const [index,ticket] of tickets.slice(0,5).entries()) {
  const option = el('option',ticket.id+' · '+ticket.title);
  option.value = String(index);
  recordTicket.append(option);
}
recordTicket.onchange = () => {
  const ticket = tickets[Number(recordTicket.value)];
  get('ticket-detail',HTMLElement).textContent = ticket.requester+' · '+ticket.team;
};

function renderCapture() {
  get('capture-list',HTMLElement).replaceChildren(...actions.map(action => el('li',actionText(action))));
  save.disabled = actions.length === 0;
  undo.disabled = actions.length === 0;
  capture.querySelectorAll('button[data-kind]').forEach(button => {
    if (button instanceof HTMLButtonElement) button.disabled = actions.length >= limits.actions;
  });
}

get('record',HTMLButtonElement).onclick = () => {
  actions = [];
  capture.hidden = true;
  start.hidden = false;
  start.disabled = traces.length >= limits.traces;
  save.hidden = true;
  undo.hidden = true;
  recordTicket.disabled = false;
  if (typeof recordTicket.onchange === 'function') recordTicket.dispatchEvent(new Event('change'));
  recorder.showModal();
};

get('close',HTMLButtonElement).onclick = () => recorder.close();
start.onclick = () => {
  capture.hidden = false;
  start.hidden = true;
  save.hidden = false;
  undo.hidden = false;
  recordTicket.disabled = true;
  renderCapture();
  capture.querySelector('button')?.focus();
  recStatus.textContent = 'Recording started.';
};
capture.addEventListener('click', event => {
  const button = event.target;
  if (!(button instanceof HTMLButtonElement) || !button.dataset.kind || actions.length >= limits.actions) return;
  const action = parseAction({kind:button.dataset.kind,field:button.dataset.field,
    value:get('category',HTMLSelectElement).value || categories[0]});
  actions.push(action);
  renderCapture();
  recStatus.textContent = actionText(action)+' recorded.';
});
undo.onclick = () => {
  actions.pop();
  renderCapture();
  recStatus.textContent = 'Last action removed.';
};
save.onclick = () => {
  if (!actions.length || traces.length >= limits.traces) return;
  traces = [...traces,{id:'REC-'+String(traces.length+1).padStart(2,'0'),subject:tickets[Number(recordTicket.value)],actions:[...actions]}];
  load.disabled = true;
  recorder.close();
  renderTraces();
  renderDiscovery();
  invalidate('Saved recording '+traces.at(-1)?.id+'.');
};

renderTraces();
renderDiscovery();
resetForm();
