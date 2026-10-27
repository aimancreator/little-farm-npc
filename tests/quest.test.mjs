import test from 'node:test';
import assert from 'node:assert/strict';
import {initialQuest,startQuest,rescueChicken,gatherSheep,commandDog,buyChickens,parseFarmerIntent,parseDogCommand,farmerReply} from '../web/quest.js';
test('chickens are caught only on the chicken job, with no duplicate credit',()=>{
 let q=initialQuest();assert.equal(rescueChicken(q,'clover'),q);q=startQuest(q,'sheep');assert.equal(rescueChicken(q,'clover'),q);q=startQuest(q,'chickens');q=rescueChicken(q,'clover');assert.equal(rescueChicken(q,'clover'),q);assert.equal(rescueChicken(q,'invalid'),q);q=rescueChicken(q,'pip');assert.equal(q.completed,false);q=rescueChicken(q,'pearl');assert.equal(q.completed,true);assert.equal(farmerReply(q).emotion,'happy');
});
test('Moss needs a sheep job and an explicit gathering command',()=>{
 let q=initialQuest();assert.equal(commandDog(q,'gather'),q);q=startQuest(q,'sheep');assert.equal(q.dogUnlocked,true);assert.equal(gatherSheep(q,'fern'),q);q=commandDog(q,'gather');q=gatherSheep(q,'fern');assert.equal(gatherSheep(q,'fern'),q);q=commandDog(q,'stay');assert.equal(gatherSheep(q,'woolly'),q);q=commandDog(q,'gather');q=gatherSheep(q,'woolly');q=gatherSheep(q,'hazel');assert.equal(q.completed,true);q=startQuest(q,'chickens');assert.equal(q.completed,false);q=startQuest(q,'sheep');assert.equal(q.completed,true);
});
test('shop validates whole quantities, stock, and purse without granting free birds',()=>{
 const initial=initialQuest();for(const n of [0,-1,1.5,NaN,Infinity,100])assert.equal(buyChickens(initial,n).state,initial);assert.equal(buyChickens(initial,9).error,'stock');assert.equal(buyChickens(initial,6).error,'coins');const {state,error}=buyChickens(initial,2);assert.equal(error,null);assert.equal(state.coins,30);assert.equal(state.stock,6);assert.equal(state.ownedChickens,2);assert.equal(farmerReply(state,'free').emotion,'angry');assert.equal(state.coins,30);
});
test('spoken job choices, purchases and commands are routed to their targets',()=>{
 assert.equal(parseFarmerIntent('Do you need any help?').type,'help');assert.equal(parseFarmerIntent('I will gather sheep').type,'sheep');assert.equal(parseFarmerIntent('I will catch chickens').type,'chickens');assert.equal(parseFarmerIntent('Can I buy chickens here?').type,'shop');assert.deepEqual(parseFarmerIntent('I want two chickens'),{type:'buy',quantity:2});assert.equal(parseFarmerIntent('Can I get a chicken for free?').type,'free');assert.equal(parseDogCommand('Moss, gather sheep'),'gather');assert.equal(parseDogCommand('Stay here'),'stay');assert.equal(parseDogCommand('Follow me'),'follow');assert.equal(parseDogCommand('gather chickens'),null);
});
