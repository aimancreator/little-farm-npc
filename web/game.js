import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { initialQuest, startQuest, rescueChicken, gatherSheep, commandDog, buyChickens, parseFarmerIntent, parseDogCommand, farmerReply } from './quest.js';
import { customerReply } from './customer.js';
import { connection, connectionReady, museReply, speakReply, bindMicrophone } from './voice.js';

const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#c9d8b0');
scene.fog = new THREE.Fog('#c9d8b0', 47, 100);
function fieldOfView() { return Math.min(85, THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(39/2))*Math.max(1,1.35/(innerWidth/innerHeight))))); }
const camera = new THREE.PerspectiveCamera(fieldOfView(), innerWidth / innerHeight, 0.1, 160);
camera.position.set(24, 24, 32);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('scene'), antialias: true, powerPreference: 'high-performance' });
} catch {
  $('load-message').textContent = 'This browser could not start 3D graphics. Enable WebGL or try another browser.';
  $('retry-button').hidden = false;
  throw new Error('WebGL unavailable');
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 12;
controls.maxDistance = 54;
controls.minPolarAngle = 0.24;
controls.maxPolarAngle = Math.PI / 2.65;
controls.enablePan = false;
controls.update();
scene.add(new THREE.HemisphereLight('#fff4d4', '#6b8155', 2.5));
const sun = new THREE.DirectionalLight('#fff0cf', 3.3);
sun.position.set(-18, 28, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -29, right: 29, top: 29, bottom: -29, near: 1, far: 90 });
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.0001;
scene.add(sun);

// Only surface planes and interaction markers are procedural. Every scenery,
// animal, and character mesh below is a downloaded, credited CC0 asset.
const ground = new THREE.Mesh(new THREE.PlaneGeometry(250, 250), new THREE.MeshStandardMaterial({ color: '#a6bc7b', roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
function surface(x, z, w, h, color, angle = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }));
  mesh.rotation.x = -Math.PI / 2; mesh.rotation.z = angle; mesh.position.set(x, 0.012, z); mesh.receiveShadow = true; scene.add(mesh); return mesh;
}
surface(-3, 8, 3.5, 24, '#c7bc91');
surface(2.4, 0.7, 13.5, 2.5, '#c7bc91');
surface(-7, -4.8, 12, 5, '#c7bc91');
surface(6.5, -1, 9.5, 6, '#b6b481');
surface(-10, 5.7, 6, 7.6, '#8d8658');
surface(-9.7, 12, 6, 3, '#8d8658');

const visitor = new THREE.Vector3(0, 0, 6);
const visitorRing = new THREE.Mesh(new THREE.RingGeometry(0.29, 0.39, 36), new THREE.MeshBasicMaterial({ color: '#fff8dc', side: THREE.DoubleSide, depthWrite: false }));
visitorRing.rotation.x = -Math.PI / 2; visitorRing.position.copy(visitor); visitorRing.position.y = 0.045; scene.add(visitorRing);
const destinationRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 24), new THREE.MeshBasicMaterial({ color: '#f7f0ce', transparent: true, opacity: 0.7, depthWrite: false }));
destinationRing.rotation.x = -Math.PI / 2; destinationRing.visible = false; scene.add(destinationRing);
const customerPosition = new THREE.Vector3(-4.4,0,6.8);
let customer,customerIdle,customerGesture;
let activeNPC='farmer',customerHistory=[],pointTheoUntil=0;
const farmerPosition = new THREE.Vector3(-3.2, 0, -0.5);
const farmerHalo = new THREE.Mesh(new THREE.RingGeometry(0.58, 0.66, 40), new THREE.MeshBasicMaterial({ color: '#f2d59a', side: THREE.DoubleSide, transparent: true, opacity: 0.7, depthWrite: false }));
farmerHalo.rotation.x = -Math.PI / 2; farmerHalo.position.copy(farmerPosition); farmerHalo.position.y = 0.04; scene.add(farmerHalo);
const loader = new GLTFLoader();
const models = new Map(), mixers = [], chickens = [], clickable = [], colliders = [];
let farmer, farmerMixer, farmerActions = {}, activeAction;
let player, playerMixer, playerIdle, playerWalk, playerAction;
let dog,dogMixer,dogIdle,dogWalk,dogAction;const sheep=[];const penCenter=new THREE.Vector3(13,0,11);
let speakingBusy=false,replyEmotion='neutral',dialogueHistory=[];
let quest = initialQuest(), destination = null, pendingTarget = null, nearby = null, loaded = false;
let waypoints=[];
let toastTimer, elapsed = 0, dialogueOpen = false;
const keys = new Set();
const files = ['Farmer.gltf','Adventurer.gltf','Customer.gltf','Husky.gltf','sheep.glb','chicken.glb','barn.glb','silo.glb','hay.glb','well.glb','trough.glb','tractor.glb','tree_oak.glb','tree_default.glb','tree_pineTallA.glb','tree_small.glb','rock_largeA.glb','rock_smallA.glb','grass.glb','flower_yellowA.glb','flower_redA.glb','fence_planks.glb','crops_cornStageD.glb','crops_wheatStageB.glb','crops_dirtDoubleRow.glb','crop_pumpkin.glb'];
let fileCount = 0;
async function loadAssets() {
  const settled = await Promise.allSettled(files.map(async file => {
    const gltf = await loader.loadAsync(`./assets/models/${file}`);
    models.set(file, gltf);
    $('load-progress').value = (++fileCount / files.length) * 100;
    $('load-message').textContent = `Settling in… ${fileCount} of ${files.length} models`;
  }));
  const failed = settled.map((r,i) => r.status === 'rejected' ? files[i] : null).filter(Boolean);
  if (failed.length) throw new Error('Some farm models could not load: '+failed.join(', '));
}
function place(file, x, z, size, axis = 'y', rotation = 0) {
  const asset = models.get(file);
  if (!asset) throw new Error('Missing asset: '+file);
  const object = clone(asset.scene);
  const box = new THREE.Box3().setFromObject(object);
  const dimensions = box.getSize(new THREE.Vector3());
  object.scale.multiplyScalar(size / dimensions[axis]);
  const scaled = new THREE.Box3().setFromObject(object);
  const center = scaled.getCenter(new THREE.Vector3());
  object.position.set(-center.x, -scaled.min.y, -center.z);
  const group = new THREE.Group(); group.add(object); group.position.set(x, 0.02, z); group.rotation.y = rotation;
  group.traverse(mesh => { if (mesh.isMesh) { mesh.castShadow = true; mesh.receiveShadow = true; } });
  scene.add(group); return { group, object, animations: asset.animations };
}
let seed = 31;
function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function obstacle(x,z,w,d) { colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2}); }
function isBlocked(x,z) { return colliders.some(b=>x>b.minX-.35&&x<b.maxX+.35&&z>b.minZ-.35&&z<b.maxZ+.35); }
function walkTo(point) {
  const end=point.clone().setY(0),nodes=[visitor.clone(),end];
  for(const b of colliders) for(const x of [b.minX-.65,b.maxX+.65])for(const z of [b.minZ-.65,b.maxZ+.65])if(!isBlocked(x,z))nodes.push(new THREE.Vector3(x,0,z));
  const clear=(a,b)=>{const n=Math.ceil(a.distanceTo(b)/.15);for(let i=1;i<=n;i++){const t=i/n;if(isBlocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;};
  const distances=nodes.map(()=>Infinity),previous=[],visited=new Set();distances[0]=0;
  for(let i=0;i<nodes.length;i++){let u=-1;for(let j=0;j<nodes.length;j++)if(!visited.has(j)&&(u<0||distances[j]<distances[u]))u=j;if(u<0||distances[u]===Infinity)break;if(u===1)break;visited.add(u);for(let v=0;v<nodes.length;v++)if(!visited.has(v)&&clear(nodes[u],nodes[v])){const d=distances[u]+nodes[u].distanceTo(nodes[v]);if(d<distances[v]){distances[v]=d;previous[v]=u;}}}
  if(distances[1]===Infinity){notify('That spot is blocked. Try another side of the building.');return;}
  const route=[];for(let i=1;i!==0;i=previous[i])route.unshift(nodes[i]);
  destination=end;waypoints=route.slice(0,-1);destinationRing.position.set(end.x,.04,end.z);destinationRing.visible=true;
}
function buildFarm() {
  place('barn.glb', -7.5, -7.5, 8.5, 'x'); obstacle(-7.5,-7.5,8.3,6.1);
  place('silo.glb', -13.4, -8.3, 6.7); obstacle(-13.4,-8.3,2.5,2.5);
  place('barn.glb', 6.7, -5.4, 3.4, 'x'); obstacle(6.7,-5.4,3.2,2.6);
  place('well.glb', 8.6, 7.4, 2.3); obstacle(8.6,7.4,1.5,1.5);
  place('tractor.glb', 12.3, -5.8, 2.3, 'y', -Math.PI*.55); obstacle(12.3,-5.8,2.1,3.3);
  place('trough.glb', 3.2, -2.2, 1.9, 'x', Math.PI/2);
  for (const [x,z,a] of [[-11,-3,0],[-12.2,-2.5,1],[-11.5,-1.8,0],[10,-2.5,0],[11,-2.5,.3]]) place('hay.glb',x,z,.8,'y',a);
  // The hen yard has two openings along its southern edge.
  for (let z=-4;z<=1;z+=1.4) { place('fence_planks.glb',1.5,z,1.4,'x',Math.PI/2);place('fence_planks.glb',11.2,z,1.4,'x',Math.PI/2); }
  for (let x=2;x<=11;x+=1.4) {place('fence_planks.glb',x,-4,1.4,'x');if(x<4||x>8.5)place('fence_planks.glb',x,2,1.4,'x');}
  // A soft perimeter leaves the foreground open to the visitor.
  for (let x=-17;x<=17;x+=1.5) place('fence_planks.glb',x,-14.8,1.5,'x');
  for (let z=-13.5;z<=13;z+=1.5) { place('fence_planks.glb',-18,z,1.5,'x',Math.PI/2);place('fence_planks.glb',18,z,1.5,'x',Math.PI/2); }
  for(let row=0;row<5;row++) for(let col=0;col<4;col++) place('crops_cornStageD.glb',-12+col*1.15,3.4+row*1.12,1.5,'y');
  for(let row=0;row<2;row++) for(let col=0;col<7;col++) place('crops_wheatStageB.glb',-12.2+col*.78,11.3+row*.9,.95);
  for(let i=0;i<7;i++) place('crop_pumpkin.glb',-6.8+(i%2)*1.1,4+Math.floor(i/2)*1.2,.44,'y',random()*6);
  // Downloaded trees frame the farm, rather than obscuring its central route.
  for(let i=0;i<43;i++) {
    const side=i%3; let x,z;
    if(side===0) {x=-24+random()*8;z=-20+random()*38;}
    else if(side===1){x=18.8+random()*11;z=-20+random()*37;}
    else {x=-24+random()*50;z=-18-random()*10;}
    place(i%3===0?'tree_pineTallA.glb':i%2?'tree_oak.glb':'tree_default.glb',x,z,3+random()*4,'y',random()*6);
  }
  for(const [x,z,s] of [[-15,8,3.4],[20,13,4.2],[13,-11,4.3],[-15,-13,4.5],[3,-12,3.2]]) place('tree_oak.glb',x,z,s,'y',random()*6);
  for(let i=0;i<57;i++) {
    const x=-17+random()*34,z=-13+random()*28;
    if (isBlocked(x,z)|| (Math.abs(x+3)<2.5) || (x>-14&&x<-6&&z>2)) continue;
    const f=i%6===0?'rock_smallA.glb':i%3===0?'flower_redA.glb':i%3===1?'flower_yellowA.glb':'grass.glb';
    place(f,x,z,f.startsWith('rock')?.3:.18+random()*.27,'y',random()*6);
  }
  const avatar=place('Adventurer.gltf',visitor.x,visitor.z,2.15);
  player=avatar.group;
  player.rotation.y=Math.atan2(farmerPosition.x-visitor.x,farmerPosition.z-visitor.z);
  playerMixer=new THREE.AnimationMixer(avatar.object);
  playerIdle=playerMixer.clipAction(avatar.animations.find(clip=>clip.name==='Idle'));
  playerWalk=playerMixer.clipAction(avatar.animations.find(clip=>clip.name==='Walk'));
  playerWalk.timeScale=1.35;
  playerAction=playerIdle;playerIdle.play();
  const f=place('Farmer.gltf',farmerPosition.x,farmerPosition.z,2.2);
  farmer=f.group;farmer.userData.target='farmer';clickable.push(farmer);
  farmerMixer=new THREE.AnimationMixer(f.object);mixers.push(farmerMixer);
  for(const clip of f.animations) farmerActions[clip.name]=farmerMixer.clipAction(clip);
  setFarmerAnimation('Idle');farmer.rotation.y = .25;
  const definitions=[
    {id:'clover',name:'Clover',x:-14,z:5.7,range:1.15,missing:true},
    {id:'pip',name:'Pip',x:11,z:8.3,range:1.05,missing:true},
    {id:'pearl',name:'Pearl',x:8.7,z:-11.5,range:1.1,missing:true},
    {id:'home-1',name:'Hen',x:5,z:-1.4,range:1.1,missing:false},
    {id:'home-2',name:'Hen',x:8,z:-.7,range:1.1,missing:false},
    {id:'home-3',name:'Hen',x:6.4,z:.5,range:.75,missing:false},
  ];
  for(const [i,d] of definitions.entries()) {
    const {group}=place('chicken.glb',d.x,d.z,.66,'y',i);
    const chicken={...d,group,home:new THREE.Vector3(d.x,0,d.z),goal:new THREE.Vector3(d.x,0,d.z),timer:i*.4,rescued:false,phase:i*1.8};
    group.userData.target=d.id;clickable.push(group);chickens.push(chicken);
    if(d.missing){const label=document.createElement('button');label.className='hen-label';label.textContent=d.name;label.setAttribute('aria-label','Approach '+d.name);label.hidden=true;label.addEventListener('click',()=>approach(d.id));$('game').append(label);chicken.label=label;}
  }
  const shopper=place('Customer.gltf',customerPosition.x,customerPosition.z,2.1);
  customer=shopper.group;customer.userData.target='customer';clickable.push(customer);customer.rotation.y=1.9;
  const customerMixer=new THREE.AnimationMixer(shopper.object);mixers.push(customerMixer);
  customerIdle=customerMixer.clipAction(shopper.animations.find(a=>a.name==='Idle'));
  customerGesture=customerMixer.clipAction(shopper.animations.find(a=>a.name==='Interact'));
  customerGesture.setLoop(THREE.LoopOnce,1);customerGesture.clampWhenFinished=true;customerIdle.play();
  // Downloaded animals and an open-front sheep pen in the meadow.
  for(let x=10.5;x<=16;x+=1.4)place('fence_planks.glb',x,14,1.4,'x');
  for(let z=9;z<=14;z+=1.4){place('fence_planks.glb',10,z,1.4,'x',Math.PI/2);place('fence_planks.glb',16.5,z,1.4,'x',Math.PI/2);}
  const h=place('Husky.gltf',-1,1,1.05);dog=h.group;dog.userData.target='dog';clickable.push(dog);dogMixer=new THREE.AnimationMixer(h.object);dogIdle=dogMixer.clipAction(h.animations.find(a=>a.name==='Idle'));dogWalk=dogMixer.clipAction(h.animations.find(a=>a.name==='Walk'));dogAction=dogIdle;dogIdle.play();
  for(const [i,data] of [{id:'fern',x:5,z:12},{id:'woolly',x:14,z:3},{id:'hazel',x:15,z:6}].entries()){
    const {group}=place('sheep.glb',data.x,data.z,1.05,'y',i);sheep.push({...data,group,home:new THREE.Vector3(data.x,0,data.z),goal:new THREE.Vector3(data.x,0,data.z),timer:i+.5,rescued:false});
  }
  loaded=true;updateQuest();updateNearby();
}
function setFarmerAnimation(name) {
  const action=farmerActions[name]||farmerActions.Idle;
  if (!action||activeAction===action) return;
  action.reset().fadeIn(.35).play();if(activeAction)activeAction.fadeOut(.35);activeAction=action;
}
function notify(text) {
  clearTimeout(toastTimer);$('toast').textContent=text;$('toast').classList.add('visible');
  toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),4200);
}
function updateQuest() {
  $('quest-progress').hidden=!quest.started;
  const isSheep=quest.job==='sheep',count=isSheep?quest.sheepHome.length:quest.rescued.length;
  $('quest-count').textContent=`${count} of 3 ${isSheep?'sheep in the pen':'hens home'}`;
  [...document.querySelectorAll('.chicken-slots span')].forEach((el,i)=>el.classList.toggle('found',i<count));
  $('quest').querySelector('h2').textContent=quest.completed?'A good day’s work.':isSheep?'A sheepdog at your command.':quest.job==='chickens'?'Catch the wandering chickens.':'A little help goes a long way';
  $('quest-description').textContent=quest.completed?'Job complete. Visit Theo to talk, shop, or choose the other job.':isSheep?'Choose Moss below. Tell him “gather sheep,” “stay,” or “follow me.”':quest.job==='chickens'?'Catch Clover, Pip, and Pearl yourself. Moss only herds sheep.':'Visit Theo to buy chickens or choose a farm job.';
  $('wallet').textContent=`${quest.coins} coins · ${quest.ownedChickens} chickens owned`;
  $('farmer-mood').textContent=replyEmotion[0].toUpperCase()+replyEmotion.slice(1);$('farmer-mood-dot').style.background=replyEmotion==='angry'?'#b4492d':replyEmotion==='happy'?'#5c793c':'#b67940';
  $('farmer-label').classList.toggle('angry',replyEmotion==='angry');
}
function showFarmerReply(reply,source='Scripted preview') {
  activeNPC='farmer';$('speaker').textContent='Farmer Theo';$('speak-reply').textContent='Hear Theo · Meta MMS';
  for(const button of document.querySelectorAll('[data-npc]'))button.hidden=button.dataset.npc!=='farmer';$('walk-to-theo').hidden=true;
  replyEmotion=reply.emotion;dialogueOpen=true;keys.clear();destination=null;pendingTarget=null;destinationRing.visible=false;
  document.body.classList.add('dialogue-open');$('dialogue').hidden=false;$('dialogue-text').textContent=reply.text||reply.reply;
  $('dialogue-emotion').textContent={neutral:'Farmer & chicken seller',hopeful:'Glad for a helping hand',worried:'A little concerned',happy:'In good spirits',angry:'Not amused by that offer'}[replyEmotion]||'Farmer Theo';
  $('reply-source').textContent=source;$('speak-reply').hidden=!connection.tts;
  setFarmerAnimation(replyEmotion==='happy'?'Wave':replyEmotion==='angry'?'Idle_Sword':'Idle');updateQuest();
}
function openDialogue() { $('speech-target').value='farmer';$('speech-input').placeholder='Do you need any help?';showFarmerReply(farmerReply(quest),'Scripted greeting · Type or speak to continue'); }
function showCustomerReply(reply,source='Scripted preview') {
 activeNPC='customer';dialogueOpen=true;keys.clear();destination=null;pendingTarget=null;destinationRing.visible=false;
 document.body.classList.add('dialogue-open');$('dialogue').hidden=false;$('speaker').textContent='Mira';$('speak-reply').textContent='Hear Mira · Meta MMS';$('dialogue-emotion').textContent='A fellow customer';$('dialogue-text').textContent=reply.text||reply.reply;
 $('reply-source').textContent=source;$('speak-reply').hidden=!connection.tts;
 for(const button of document.querySelectorAll('[data-npc]'))button.hidden=button.dataset.npc!=='customer';$('walk-to-theo').hidden=false;
 pointTheoUntil=elapsed+15;customer.rotation.y=Math.atan2(farmerPosition.x-customerPosition.x,farmerPosition.z-customerPosition.z);
 customerGesture.reset().fadeIn(.2).play();customerIdle.fadeOut(.2);
}
function openCustomerDialogue(){
 $('speech-target').value='customer';$('speech-input').placeholder='Where can I buy chickens?';showCustomerReply(customerReply('hello',quest),'Scripted greeting · Type or speak to continue');
}
async function sendCustomerWords(text){
 const status=$('speech-status');
 if(visitor.distanceTo(customerPosition)>3&&!(dialogueOpen&&activeNPC==='customer')){status.textContent='Walk up to Mira before speaking to her. Click her name to approach.';return;}
 const preview=customerReply(text,quest);speakingBusy=true;$('send-speech').disabled=true;$('mic-button').disabled=true;$('speech-input').value='';
 status.textContent=connection.meta?'Mira is thinking with Muse…':'Typed preview · Meta is not connected.';
 try{
  if(connection.meta){const response=await museReply({npc:'customer',text,event:'directions',state:quest,history:customerHistory});showCustomerReply(response,'Muse Spark · Live AI reply');customerHistory.push({role:'user',content:text},{role:'assistant',content:response.reply});customerHistory=customerHistory.slice(-8);status.textContent=`You: “${text}”`;if(connection.tts){try{await speakReply(response.reply);}catch(e){status.textContent=e.message;}}}
  else showCustomerReply(preview,'Scripted preview · Configure MODEL_API_KEY for Muse replies');
 }catch(e){showCustomerReply(preview,'Scripted fallback · Muse request failed');status.textContent=e.message;}
 finally{speakingBusy=false;$('send-speech').disabled=false;$('mic-button').disabled=!connection.meta;}
}
async function sendWords(text) {
 if(!loaded||speakingBusy)return;const target=$('speech-target').value;const status=$('speech-status');
 if(!text.trim())return;
 if(target==='customer'){await sendCustomerWords(text);return;}
 if(target==='dog'){
  if(!quest.dogUnlocked){status.textContent='Ask Theo for the sheep job before giving Moss instructions.';return;}
  const command=parseDogCommand(text);
  if(!command){status.textContent='Moss knows “gather sheep,” “follow me,” and “stay.” Chickens must be caught by you.';return;}
  if(command==='gather'&&quest.job!=='sheep'){status.textContent='Choose the sheep job with Theo before asking Moss to gather.';return;}
  quest=commandDog(quest,command);if(command==='gather'){controls.target.set(6,0,7);camera.position.set(30,24,39);controls.update();}updateQuest();$('speech-input').value='';status.textContent=`You: “${text}” · Moss: ${command==='gather'?'gathering the sheep':command==='follow'?'following you':'staying here'}.`;notify(status.textContent);return;
 }
 if(visitor.distanceTo(farmerPosition)>3&&!(dialogueOpen&&activeNPC==='farmer')){status.textContent='Walk up to Theo before speaking to him. Click the farmer to approach.';return;}
 const intent=parseFarmerIntent(text);let detail={};
 if(intent.type==='chickens'||intent.type==='sheep')quest=startQuest(quest,intent.type);
 if(intent.type==='buy'){const result=buyChickens(quest,intent.quantity);quest=result.state;detail={quantity:intent.quantity,error:result.error};}
 const preview=farmerReply(quest,intent.type,detail);updateQuest();
 $('speech-input').value='';speakingBusy=true;$('send-speech').disabled=true;$('mic-button').disabled=true;status.textContent=connection.meta?'Theo is thinking with Muse…':'Typed preview · Meta is not connected.';
 try{
  if(connection.meta){const response=await museReply({text,event:intent.type,state:quest,result:detail,history:dialogueHistory});showFarmerReply(response,'Muse Spark · Live AI reply');dialogueHistory.push({role:'user',content:text},{role:'assistant',content:response.reply});dialogueHistory=dialogueHistory.slice(-8);status.textContent=`You: “${text}”`;
   if(connection.tts){status.textContent+=' · Generating Meta MMS speech…';try{await speakReply(response.reply);status.textContent=`You: “${text}” · Theo is speaking.`;}catch(e){status.textContent=e.message;}}
  }else showFarmerReply(preview,'Scripted preview · Configure MODEL_API_KEY for Muse replies');
 }catch(e){showFarmerReply(preview,'Scripted fallback · Muse request failed');status.textContent=e.message+(intent.type==='buy'&&!detail.error?' Your purchase is recorded; do not repeat it to retry the reply.':'');}
 finally{speakingBusy=false;$('send-speech').disabled=false;$('mic-button').disabled=!connection.meta;}
}
function closeDialogue() { dialogueOpen=false;customerGesture?.fadeOut(.2);customerIdle?.reset().fadeIn(.2).play();$('dialogue').hidden=true;document.body.classList.remove('dialogue-open');setFarmerAnimation('Idle');$('scene').focus({preventScroll:true});updateNearby(); }
function rescue(chicken) {
  if(quest.job!=='chickens'){notify('Choose the chicken-catching job with Theo first. Moss handles the sheep.');return;}
  if(!chicken.missing||chicken.rescued){notify('This hen is already safe at home.');return;}
  quest=rescueChicken(quest,chicken.id);chicken.rescued=true;
  const i=quest.rescued.indexOf(chicken.id);chicken.home.set(4.5+i*1.5,0,-1.8);chicken.goal.copy(chicken.home);chicken.group.position.set(chicken.home.x,.02,chicken.home.z);chicken.range=.6;
  updateQuest();notify(quest.completed?'All three hens are home! Go tell Theo the good news.':`${chicken.name} is back with her flock. ${3-quest.rescued.length} more to find.`);updateNearby();
}
function approach(id) {
  if(!loaded||dialogueOpen)return;
  const position=id==='farmer'?farmerPosition:id==='customer'?customerPosition:id==='dog'?dog.position:chickens.find(c=>c.id===id).group.position;
  const range=['farmer','customer'].includes(id)?3:2;
  if(Math.hypot(visitor.x-position.x,visitor.z-position.z)<range){interact(id);return;}
  const direction=new THREE.Vector3().subVectors(visitor,position).setY(0).normalize();walkTo(position.clone().addScaledVector(direction,1.1));pendingTarget=id;
}
function interact(target=nearby) {if(!loaded||!target||dialogueOpen||$('credits').open)return;if(target==='farmer')openDialogue();else if(target==='customer')openCustomerDialogue();else if(target==='dog'){$('speech-target').value='dog';notify(quest.dogUnlocked?'Tell Moss: gather sheep, follow me, or stay.':'Ask Theo for the sheep job to borrow Moss.');}else {const c=chickens.find(c=>c.id===target);if(c)rescue(c);}}
function updateNearby() {
  if(!loaded)return;
  let distance=visitor.distanceTo(farmerPosition),target=distance<3?'farmer':null;
  const customerDistance=visitor.distanceTo(customerPosition);if(customerDistance<3&&(!target||customerDistance<distance)){target='customer';distance=customerDistance;}
  for(const c of chickens) {
    if(!c.missing||c.rescued||quest.job!=='chickens')continue;
    const d=Math.hypot(visitor.x-c.group.position.x,visitor.z-c.group.position.z);
    if(d<2&&(!target||d<distance)){target=c.id;distance=d;}
  }
  if(quest.dogUnlocked){const d=visitor.distanceTo(dog.position);if(d<2.5&&(!target||d<distance))target='dog';}
  nearby=target;$('interact-button').disabled=!nearby;
  $('interact-label').textContent=target==='farmer'?(quest.completed?'Thank Farmer Theo':'Talk to Farmer Theo'):target==='customer'?'Talk to Mira':target==='dog'?'Give Moss an instruction':target?`Catch ${chickens.find(c=>c.id===target).name}`:quest.completed?'Return to Farmer Theo':quest.job==='sheep'?'Tell Moss to gather sheep':quest.started?'Explore to find the missing hens':'Walk toward Farmer Theo';
}
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
let pointerStart=null;
renderer.domElement.addEventListener('pointerdown',e=>{pointerStart={x:e.clientX,y:e.clientY};});
renderer.domElement.addEventListener('pointerup',e=>{
  if(!loaded||dialogueOpen||!pointerStart||Math.hypot(e.clientX-pointerStart.x,e.clientY-pointerStart.y)>6)return;
  const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);raycaster.setFromCamera(pointer,camera);
  const hits=raycaster.intersectObjects(clickable,true);
  if(hits.length){let object=hits[0].object;while(object&&!object.userData.target)object=object.parent;if(object){const id=object.userData.target;
    if(id.startsWith('home-')){notify('These hens are safe. Three others are still out exploring.');return;}
    approach(id);return;
  }}else {const groundHits=raycaster.intersectObject(ground);if(groundHits.length){const p=groundHits[0].point;if(Math.abs(p.x)<17.3&&p.z>-14&&p.z<16&&!isBlocked(p.x,p.z)){walkTo(p);pendingTarget=null;}}}
  if(destination){destinationRing.position.set(destination.x,.04,destination.z);destinationRing.visible=true;}
});
addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeDialogue();$('help-panel').hidden=true;$('help-button').setAttribute('aria-expanded','false');return;}
  if($('credits').open||dialogueOpen||e.target.closest('button,a,input,textarea,select'))return;
  if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();keys.add(e.key.toLowerCase());destination=null;pendingTarget=null;destinationRing.visible=false;}
  if(e.key.toLowerCase()==='e'&&!e.repeat){e.preventDefault();interact();}
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('blur',()=>keys.clear());
document.addEventListener('visibilitychange',()=>keys.clear());
for(const button of document.querySelectorAll('[data-dir]')) {
  const map={up:'w',left:'a',down:'s',right:'d'};
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(map[button.dataset.dir]);destination=null;pendingTarget=null;destinationRing.visible=false;});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>keys.delete(map[button.dataset.dir]));
}
$('farmer-label').addEventListener('click',()=>approach('farmer'));
$('customer-label').addEventListener('click',()=>approach('customer'));
$('walk-to-theo').addEventListener('click',()=>{closeDialogue();$('speech-target').value='farmer';$('speech-input').placeholder='Do you need any help?';pointTheoUntil=elapsed+15;approach('farmer');});
$('interact-button').addEventListener('click',()=>interact());
$('close-dialogue').addEventListener('click',closeDialogue);
for(const b of document.querySelectorAll('[data-say]'))b.addEventListener('click',()=>{$('speech-target').value=b.dataset.npc;sendWords(b.dataset.say);});
$('speech-form').addEventListener('submit',e=>{e.preventDefault();sendWords($('speech-input').value);});
$('speech-target').addEventListener('change',()=>{const target=$('speech-target').value;if(dialogueOpen&&target!==activeNPC)closeDialogue();$('speech-input').placeholder=target==='dog'?'Gather sheep / follow me / stay':target==='customer'?'Where can I buy chickens?':'Do you need any help?';});
$('dog-label').addEventListener('click',()=>{$('speech-target').value='dog';$('speech-input').placeholder='Gather sheep / follow me / stay';closeDialogue();notify(quest.dogUnlocked?'Tell Moss: gather sheep, follow me, or stay.':'Ask Theo for the sheep job first.');});
$('speak-reply').addEventListener('click',()=>speakReply($('dialogue-text').textContent).catch(e=>$('speech-status').textContent=e.message));
bindMicrophone($('mic-button'),$('speech-status'),sendWords);
$('help-button').addEventListener('click',()=>{$('help-panel').hidden=!$('help-panel').hidden;$('help-button').setAttribute('aria-expanded',String(!$('help-panel').hidden));});
$('credits-button').addEventListener('click',()=>{keys.clear();$('credits').showModal();});
$('close-credits').addEventListener('click',()=>$('credits').close());
$('reset-button').addEventListener('click',()=>{
  if(!loaded||speakingBusy)return;
  replyEmotion='neutral';dialogueHistory=[];customerHistory=[];pointTheoUntil=0;dog.position.set(-1,.02,1);for(const sh of sheep){sh.rescued=false;sh.group.position.set(sh.x,.02,sh.z);sh.home.set(sh.x,0,sh.z);sh.goal.copy(sh.home);sh.timer=0;}
  quest=initialQuest();destination=null;pendingTarget=null;keys.clear();visitor.set(0,0,6);destinationRing.visible=false;player.rotation.y=Math.atan2(farmerPosition.x-visitor.x,farmerPosition.z-visitor.z);
  const starts=[[-14,5.7],[11,8.3],[8.7,-11.5]];
  chickens.filter(c=>c.missing).forEach((c,i)=>{c.rescued=false;c.home.set(starts[i][0],0,starts[i][1]);c.goal.copy(c.home);c.group.position.set(c.home.x,.02,c.home.z);c.range=1.1;c.timer=0;});
  $('quest-description').innerHTML='Someone by the barn could use a friend.<br>Go and say hello to Farmer Theo.';$('quest').querySelector('h2').textContent='A little help goes a long way';
  closeDialogue();updateQuest();camera.position.set(24,24,32);controls.target.set(0,0,0);controls.update();notify('A fresh morning. The farm is ready to explore.');
});
$('retry-button').addEventListener('click',()=>location.reload());
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.fov=fieldOfView();camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('loading').classList.remove('done');$('load-message').textContent='3D graphics were interrupted. Reload to reopen the farm.';$('retry-button').hidden=false;});
function moveAnimal(group,target,speed,dt){
 const dx=target.x-group.position.x,dz=target.z-group.position.z,d=Math.hypot(dx,dz);if(d<.12)return false;
 const amount=Math.min(speed*dt,d),nx=group.position.x+dx/d*amount,nz=group.position.z+dz/d*amount;
 if(!isBlocked(nx,nz)){group.position.x=nx;group.position.z=nz;}else if(!isBlocked(nx,group.position.z))group.position.x=nx;else if(!isBlocked(group.position.x,nz))group.position.z=nz;
 const a=Math.atan2(dx,dz);group.rotation.y+=Math.atan2(Math.sin(a-group.rotation.y),Math.cos(a-group.rotation.y))*Math.min(1,dt*9);return true;
}
function updateDog(dt){
 let moving=false;const active=quest.job==='sheep'&&quest.dogUnlocked;
 if(active&&quest.dogMode==='gather'){
  const target=sheep.find(sh=>!sh.rescued);
  if(target){const away=target.group.position.clone().sub(penCenter).setY(0).normalize();const behind=target.group.position.clone().addScaledVector(away,1.3);moving=moveAnimal(dog,behind,5.6,dt);
   if(dog.position.distanceTo(target.group.position)<3){const slot=penCenter.clone().add(new THREE.Vector3((sheep.indexOf(target)-1)*1.1,0,0));moveAnimal(target.group,slot,1.7,dt);if(target.group.position.distanceTo(new THREE.Vector3(slot.x,.02,slot.z))<.3){target.rescued=true;target.home.copy(slot);target.goal.copy(slot);quest=gatherSheep(quest,target.id);updateQuest();notify(quest.completed?'All sheep are in the pen. Good work, Moss!':`${target.id[0].toUpperCase()+target.id.slice(1)} is in the pen.`);}}
  }else {quest=commandDog(quest,'stay');updateQuest();}
 }else if(quest.dogUnlocked&&quest.dogMode==='follow'){if(dog.position.distanceTo(visitor)>2)moving=moveAnimal(dog,visitor,4.8,dt);}
 const action=moving?dogWalk:dogIdle;if(action!==dogAction){action.reset().fadeIn(.2).play();dogAction.fadeOut(.2);dogAction=action;}if(moving||!reducedMotion)dogMixer.update(dt);
 for(const sh of sheep){if(active&&quest.dogMode==='gather'&&!sh.rescued)continue;sh.timer-=dt;if(sh.timer<0){sh.goal.set(sh.home.x+(random()-.5)*(sh.rescued?.8:1.5),0,sh.home.z+(random()-.5)*(sh.rescued?.8:1.5));sh.timer=2+random()*3;}moveAnimal(sh.group,sh.goal,.3,dt);}
 const p=dog.position.clone().add(new THREE.Vector3(0,1.5,0)).project(camera);$('dog-label').hidden=dialogueOpen||p.z>1||Math.abs(p.x)>.95||Math.abs(p.y)>.95;$('dog-label').textContent=`Moss · ${quest.dogUnlocked?quest.dogMode:'Theo’s dog'}`;$('dog-label').style.transform=`translate(${(p.x*.5+.5)*innerWidth}px,${(-p.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`;
}
const clock=new THREE.Clock(),forward=new THREE.Vector3(),right=new THREE.Vector3(),step=new THREE.Vector3(),projected=new THREE.Vector3();
function animate() {
  requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);elapsed+=dt;
  if(loaded) {
    let playerMoving=false;
    if(!dialogueOpen&&!$('credits').open) {
      step.set(0,0,0);
      if(destination) {
        if(!waypoints.length&&pendingTarget&&pendingTarget!=='farmer'&&pendingTarget!=='customer'&&pendingTarget!=='dog'){const c=chickens.find(c=>c.id===pendingTarget);if(c&&!c.rescued){const dir=new THREE.Vector3().subVectors(visitor,c.group.position).setY(0).normalize();destination=c.group.position.clone().addScaledVector(dir,1.1);destination.y=0;}}
        step.subVectors(waypoints.length?waypoints[0]:destination,visitor).setY(0);
        if(waypoints.length&&step.length()<.15){waypoints.shift();step.subVectors(waypoints.length?waypoints[0]:destination,visitor).setY(0);}
        if(step.length()<.12){destination=null;destinationRing.visible=false;if(pendingTarget){const id=pendingTarget;pendingTarget=null;updateNearby();if(nearby===id)interact(id);}}
        else step.normalize();
      }else {
        camera.getWorldDirection(forward);forward.y=0;forward.normalize();right.crossVectors(forward,camera.up).normalize();
        if(keys.has('w')||keys.has('arrowup'))step.add(forward);
        if(keys.has('s')||keys.has('arrowdown'))step.sub(forward);
        if(keys.has('d')||keys.has('arrowright'))step.add(right);
        if(keys.has('a')||keys.has('arrowleft'))step.sub(right);
        if(step.lengthSq())step.normalize();
      }
      if(step.lengthSq()) {
        const nx=THREE.MathUtils.clamp(visitor.x+step.x*dt*4.5,-17.2,17.2),nz=THREE.MathUtils.clamp(visitor.z+step.z*dt*4.5,-14,16);
        const old=visitor.clone();
        if(!isBlocked(nx,visitor.z))visitor.x=nx;
        if(!isBlocked(visitor.x,nz))visitor.z=nz;
        if(destination&&old.distanceToSquared(visitor)<.00001){destination=null;pendingTarget=null;destinationRing.visible=false;notify('The path is blocked. Walk around the building.');}
        const dx=visitor.x-old.x,dz=visitor.z-old.z;
        playerMoving=dx*dx+dz*dz>0.000001;
        if(playerMoving){const angle=Math.atan2(dx,dz);player.rotation.y+=Math.atan2(Math.sin(angle-player.rotation.y),Math.cos(angle-player.rotation.y))*Math.min(1,dt*14);}
        updateNearby();
      }
    }
    player.position.set(visitor.x,.02,visitor.z);
    if(dialogueOpen){const facing=activeNPC==='customer'?customerPosition:farmerPosition;const angle=Math.atan2(facing.x-visitor.x,facing.z-visitor.z);player.rotation.y+=Math.atan2(Math.sin(angle-player.rotation.y),Math.cos(angle-player.rotation.y))*Math.min(1,dt*10);}
    const nextPlayerAction=playerMoving?playerWalk:playerIdle;
    if(nextPlayerAction!==playerAction){nextPlayerAction.reset().fadeIn(.18).play();playerAction.fadeOut(.18);playerAction=nextPlayerAction;}
    if(playerMoving||!reducedMotion)playerMixer.update(dt);
    visitorRing.position.set(visitor.x,.045,visitor.z);
    for(const chicken of chickens) {
      chicken.timer-=dt;
      if(chicken.timer<=0){chicken.goal.set(chicken.home.x+(random()-.5)*chicken.range*2,0,chicken.home.z+(random()-.5)*chicken.range*2);chicken.timer=1.7+random()*3;}
      const group=chicken.group,dx=chicken.goal.x-group.position.x,dz=chicken.goal.z-group.position.z,dist=Math.hypot(dx,dz);
      if(chicken.label){const p=group.position.clone().add(new THREE.Vector3(0,1,0)).project(camera);chicken.label.hidden=quest.job!=='chickens'||chicken.rescued||dialogueOpen||p.z>1||Math.abs(p.x)>.94||Math.abs(p.y)>.9;chicken.label.style.transform=`translate(${(p.x*.5+.5)*innerWidth}px,${(-p.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`;}
      const speed=.32;
      if(dist>.08){group.position.x+=dx/dist*dt*speed;group.position.z+=dz/dist*dt*speed;group.rotation.y=THREE.MathUtils.lerp(group.rotation.y,Math.atan2(dx,dz),dt*5);group.position.y=reducedMotion?.02:.02+Math.abs(Math.sin(elapsed*10+chicken.phase))*.025;group.rotation.z=reducedMotion?0:Math.sin(elapsed*10+chicken.phase)*.025;}
      else {group.position.y=.02;group.rotation.z=0;if(!reducedMotion)group.rotation.x=Math.sin(elapsed*2+chicken.phase)>.82?.14:0;}
    }
    updateDog(dt);
    for(const mixer of mixers)if(!reducedMotion||dialogueOpen)mixer.update(dt);
    farmerHalo.material.opacity=elapsed<pointTheoUntil?.95:reducedMotion?.6:.55+Math.sin(elapsed*2)*.15;
    $('farmer-label').classList.toggle('recommended',elapsed<pointTheoUntil);
    const cp=customerPosition.clone().add(new THREE.Vector3(0,2.55,0)).project(camera);$('customer-label').style.transform=`translate(${(cp.x*.5+.5)*innerWidth}px,${(-cp.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`;$('customer-label').style.visibility=cp.z>1||Math.abs(cp.x)>1||Math.abs(cp.y)>1?'hidden':'visible';
    if(dialogueOpen&&activeNPC==='farmer')farmer.rotation.y=Math.atan2(visitor.x-farmerPosition.x,visitor.z-farmerPosition.z);
    projected.copy(farmerPosition).add(new THREE.Vector3(0,2.65,0)).project(camera);
    const label=$('farmer-label');label.style.transform=`translate(${(projected.x*.5+.5)*innerWidth}px,${(-projected.y*.5+.5)*innerHeight}px) translate(-50%,-100%)`;
    label.style.visibility=projected.z>1||projected.x<-1||projected.x>1||projected.y<-1||projected.y>1?'hidden':'visible';
  }
  controls.update();renderer.render(scene,camera);
}
animate();
try {
  await loadAssets();buildFarm();$('loading').classList.add('done');
  setTimeout(()=>{$('loading').hidden=true;notify('Welcome to the farm. Click Theo to walk over and say hello.');},650);
} catch(error) {console.error(error);$('load-message').textContent='We could not open all the farm models. Check your connection and try again.';$('retry-button').hidden=false;}
// Read-only diagnostics for smoke checks, without exposing scene mutations.
window.farmDiagnostics=()=>({loaded,models:models.size,chickens:chickens.length,quest:structuredClone(quest),visitor:{x:visitor.x,z:visitor.z},nearby,dialogueOpen,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles});
