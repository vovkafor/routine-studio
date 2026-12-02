import assert from 'node:assert/strict';
import test from 'node:test';
import {validate} from '../tools/advisory.mjs';

test('review advice is grounded in an exact quote and an allowed label',()=>{
  const note = 'Who opened this case?';
  assert.deepEqual(validate({label:'requester',quote:'Who opened'},note),{label:'requester',quote:'Who opened'});
  for (const response of [null,{}, {label:'__proto__',quote:'Who opened'},
    {label:'requester',quote:'inserted quote'},{label:'none',quote:'Who opened'},
    {label:'requester',quote:'Who opened',action:'send'}]) assert.equal(validate(response,note),null);
});
