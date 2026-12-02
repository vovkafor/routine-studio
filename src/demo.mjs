// @ts-check
/** @import {Ticket,Trace,Category,Action} from './domain.mjs' */

/** @type {Ticket[]} */
export const tickets = [
  {id:'RQ-1042',title:'Update billing contact',requester:'Jordan Lee',team:'Finance'},
  {id:'RQ-1048',title:'Fix invoice address',requester:'Maya Chen',team:'Finance'},
  {id:'RQ-1051',title:'Request a workspace seat',requester:'Sam Rivera',team:'IT'},
  {id:'RQ-1059',title:'Restore reporting access',requester:'Drew Patel',team:'IT'},
  {id:'RQ-1061',title:'Review recent timeline',requester:'Alex Morgan',team:'Operations'},
  {id:'RQ-1073',title:'Send invoice to new address',requester:'Casey Brooks',team:'Finance'},
  {id:'RQ-1074',title:'Correct invoice reference',requester:'',team:'Finance'},
  {id:'RQ-1075',title:'Review supplier onboarding',requester:'Riley Jay',team:'Procurement'},
];

/** @param {Category} value @returns {Action[]} */
export function workflow(value) {
  return [{kind:'open'},{kind:'copy',field:'title'},{kind:'copy',field:'requester'},
    {kind:'category',value},{kind:'draft'}];
}

/** @returns {Trace[]} */
export function demoTraces() {
  return tickets.slice(0,5).map((subject,index) => ({id:'REC-0'+(index+1),subject,
    actions:index===4?[{kind:'open'},{kind:'inspect'},{kind:'note'}]:
      workflow(index<2?'Billing':'Access')}));
}
