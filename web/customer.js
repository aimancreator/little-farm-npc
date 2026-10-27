// A fellow shopper gives directions. She cannot sell birds or assign jobs.
export function customerReply(text,state) {
 const t=text.toLowerCase();
 if(/\b(job|jobs|work|help|task|tasks|errand|errands)\b/.test(t)) {
  const done=state.rescued.length===3&&state.sheepHome.length===3;
  return {emotion:'hopeful',text:done?'Farmer Theo is the one to ask about work. You and Moss have already helped with his animals, so check with him about what he needs next. He is beside the barn.':'Looking for a job? Ask Farmer Theo beside the barn. He needs help catching chickens and gathering sheep. His dog Moss helps with the sheep. I’ll show you where Theo is.',refersToTheo:true};
 }
 if(/\b(chicken|chickens|hen|hens|buy|sell|shop)\b/.test(t))return {emotion:'happy',text:'I’m here to buy chickens too! Farmer Theo sells them beside the big barn. Speak to him for the price and to choose how many you want. I’ll point him out for you.',refersToTheo:true};
 return {emotion:'neutral',text:'Hello! I’m Mira, another customer here. If you’re looking for chickens or a farm job, Farmer Theo is the person to ask. He’s beside the big barn.',refersToTheo:true};
}
