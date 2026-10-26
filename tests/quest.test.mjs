import test from 'node:test';
import assert from 'node:assert/strict';
import { initialQuest, startQuest, rescueChicken, farmerReply } from '../dist/quest.js';
test('quest requires conversation, rejects invalid and duplicate chickens, and completes once', () => {
 let q=initialQuest();
 assert.equal(rescueChicken(q,'clover'),q);
 q=startQuest(q);q=rescueChicken(q,'clover');
 assert.equal(rescueChicken(q,'clover'),q);assert.equal(rescueChicken(q,'unknown'),q);
 q=rescueChicken(q,'pip');assert.equal(q.completed,false);
 q=rescueChicken(q,'pearl');assert.equal(q.completed,true);
 assert.equal(farmerReply(q,'hello').emotion,'happy');
 assert.deepEqual(initialQuest().rescued,[]);
});
