export const CHICKEN_IDS = ['clover','pip','pearl'];
export const SHEEP_IDS = ['fern','woolly','hazel'];
export function initialQuest() { return { started:false, job:null, rescued:[], sheepHome:[], dogUnlocked:false, dogMode:'stay', coins:50, ownedChickens:0, stock:8, price:10, completed:false }; }
export function startQuest(state, job='chickens') {
  if(!['chickens','sheep'].includes(job)) return state;
  return {...state,started:true,job,dogUnlocked:state.dogUnlocked||job==='sheep',completed:job==='chickens'?state.rescued.length===3:state.sheepHome.length===3};
}
export function rescueChicken(state,id) {
  if(!state.started||state.job!=='chickens'||!CHICKEN_IDS.includes(id)||state.rescued.includes(id))return state;
  const rescued=[...state.rescued,id];return {...state,rescued,completed:rescued.length===3};
}
export function gatherSheep(state,id) {
  if(state.job!=='sheep'||state.dogMode!=='gather'||!SHEEP_IDS.includes(id)||state.sheepHome.includes(id))return state;
  const sheepHome=[...state.sheepHome,id];return {...state,sheepHome,completed:sheepHome.length===3};
}
export function commandDog(state,mode) { return state.dogUnlocked&&['gather','follow','stay'].includes(mode)?{...state,dogMode:mode}:state; }
export function buyChickens(state,quantity) {
  if(!Number.isSafeInteger(quantity)||quantity<1||quantity>99)return {state,error:'quantity'};
  if(quantity>state.stock)return {state,error:'stock'};
  if(quantity*state.price>state.coins)return {state,error:'coins'};
  return {state:{...state,coins:state.coins-quantity*state.price,stock:state.stock-quantity,ownedChickens:state.ownedChickens+quantity},error:null};
}
export function parseFarmerIntent(text) {
  const t=text.toLowerCase().replace(/[’']/g,'').trim();
  if(/\b(free|give me|gift)\b/.test(t))return {type:'free'};
  if(/\b(gather|herd|round up|choose)\b.*\bsheep\b/.test(t)||t==='sheep')return {type:'sheep'};
  if(/\b(gather|catch|capture|choose)\b.*\bchickens?\b/.test(t)||t==='chickens')return {type:'chickens'};
  const words={a:1,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
  const m=t.match(/\b(?:buy|want|take|have|get|like)\s+(?:to buy\s+)?(\d+(?:\.\d+)?|a|one|two|three|four|five|six|seven|eight|nine|ten)\s*(?:chickens?|hens?|birds?)?\b/);
  if(m){const q=words[m[1]]??Number(m[1]);return {type:'buy',quantity:q};}
  if(/\b(buy|price|cost|sell|sale|purchase)\b/.test(t))return {type:'shop'};
  if(/\b(help|jobs?|work)\b/.test(t))return {type:'help'};
  if(/\b(where|find|look)\b/.test(t))return {type:'where'};
  return {type:'hello'};
}
export function parseDogCommand(text) {
  const t=text.toLowerCase();
  if(/\b(chicken|chickens|hens?)\b/.test(t))return null;
  if(/\b(stay|stop|wait)\b/.test(t))return 'stay';
  if(/\b(follow|come|heel)\b/.test(t))return 'follow';
  if(/\b(gather|herd|round up|fetch)\b/.test(t)&&/\bsheep\b/.test(t))return 'gather';
  return null;
}
export function farmerReply(state,topic='hello',detail={}) {
  if(topic==='free')return {emotion:'angry',text:`For free? I raise and feed these birds! They are ${state.price} coins each. Please respect an honest farmer's work.`};
  if(topic==='shop')return {emotion:'neutral',text:`Yes, I sell chickens. They cost ${state.price} coins each. I have ${state.stock} for sale. How many would you like?`};
  if(topic==='buy') {
    if(detail.error==='stock')return {emotion:'worried',text:`I only have ${state.stock} chickens for sale. Please choose a smaller number.`};
    if(detail.error==='coins')return {emotion:'neutral',text:`That costs ${detail.quantity*state.price} coins, but you have ${state.coins}. Each chicken is ${state.price} coins.`};
    if(detail.error)return {emotion:'neutral',text:'How many chickens? Please ask for a whole number from one to ninety-nine.'};
    return {emotion:'happy',text:`Done! ${detail.quantity} ${detail.quantity===1?'chicken is':'chickens are'} yours for ${detail.quantity*state.price} coins. You have ${state.coins} coins left.`};
  }
  if(topic==='help')return {emotion:'hopeful',text:'Yes! Three chickens escaped, and three sheep wandered out. Would you rather catch the chickens or gather the sheep? My dog Moss can help with the sheep.'};
  if(topic==='sheep')return {emotion:'hopeful',text:'Wonderful. Here is Moss, my sheepdog. Tell him “gather sheep” to bring them into the meadow pen. “Stay” stops him, and “follow me” calls him to your side.'};
  if(topic==='chickens')return {emotion:'hopeful',text:'Thank you! Catch Clover, Pip, and Pearl yourself and bring them home. Moss works with sheep; he will leave the chickens to you.'};
  if(topic==='where')return {emotion:'neutral',text:state.job==='sheep'?'The sheep are out in the meadow to the right. Moss will herd them to the fenced pen when you tell him to gather sheep.':'Clover likes the cornfield, Pip is near the well, and Pearl wanders by the back trees. Walk up and catch each one.'};
  if(state.completed)return {emotion:'happy',text:state.job==='sheep'?'All three sheep are in the pen! Good work, you and Moss. My chickens are still for sale if you need any.':"Clover, Pip, Pearl… all home! You've put this old farmer's heart at ease. Thank you, friend."};
  return {emotion:'neutral',text:'Morning, traveler. I sell chickens here, and I could use a hand around the farm. Are you looking to buy, or would you like to help?'};
}
