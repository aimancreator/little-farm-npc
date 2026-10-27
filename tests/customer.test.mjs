import test from 'node:test';import assert from 'node:assert/strict';import {customerReply} from '../web/customer.js';import {initialQuest} from '../web/quest.js';
test('customer refers both chicken buyers and job seekers to Theo without changing state',()=>{
 const state=initialQuest(),before=structuredClone(state);
 const buying=customerReply('Where can I buy chicken?',state);assert.match(buying.text,/Farmer Theo/);assert.match(buying.text,/buy chickens too/);assert.equal(buying.refersToTheo,true);
 const work=customerReply('Is there any free job I can do?',state);assert.match(work.text,/Farmer Theo/);assert.match(work.text,/chickens and gathering sheep/);assert.match(work.text,/Moss/);assert.deepEqual(state,before);
 const completed=customerReply('Any jobs?',{...state,rescued:['clover','pip','pearl'],sheepHome:['fern','woolly','hazel']});assert.match(completed.text,/already helped/);
});
