import test from 'node:test';import assert from 'node:assert/strict';import {handleAPI} from '../worker/api.js';
test('API reports configuration without exposing credentials and rejects unconfigured calls',async()=>{
 const status=await handleAPI(new Request('https://farm.test/api/status'),{MODEL_API_KEY:'do-not-expose'});assert.deepEqual(await status.json(),{meta:true,tts:false});
 const noKey=await handleAPI(new Request('https://farm.test/api/dialogue',{method:'POST',body:'{}'}),{});assert.equal(noKey.status,503);
 const external=await handleAPI(new Request('https://farm.test/api/dialogue',{method:'POST',headers:{origin:'https://other.test'},body:'{}'}),{MODEL_API_KEY:'secret'});assert.equal(external.status,403);
});
test('Muse calls include game facts, validate output, and never expose provider errors',async()=>{
 const original=globalThis.fetch;try{
  globalThis.fetch=async(url,options)=>{assert.equal(url,'https://api.meta.ai/v1/chat/completions');const body=JSON.parse(options.body);assert.match(body.messages[0].content,/never change balances/i);return Response.json({choices:[{message:{content:JSON.stringify({reply:'Ten coins each, friend.',emotion:'neutral'})}}]});};
  const response=await handleAPI(new Request('https://farm.test/api/dialogue',{method:'POST',body:JSON.stringify({text:'Can I buy chickens?',state:{coins:50,price:10},event:'shop'})}),{MODEL_API_KEY:'fake'});assert.equal(response.status,200);assert.equal((await response.json()).source,'Muse');
  globalThis.fetch=async()=>Response.json({choices:[{message:{content:'not-json'}}]});const invalid=await handleAPI(new Request('https://farm.test/api/dialogue',{method:'POST',body:JSON.stringify({text:'hello'})}),{MODEL_API_KEY:'fake'});assert.equal(invalid.status,502);
 }finally{globalThis.fetch=original;}
});
test('transcription proxy builds the documented WAV multipart request',async()=>{
 const original=globalThis.fetch;try{globalThis.fetch=async(url,options)=>{assert.match(url,/api.meta.ai\/v1\/asr\/transcribe\?sessionId=/);const settings=JSON.parse(await options.body.get('request').text());assert.equal(settings.mode,'PUSH_TO_TALK');assert.equal(settings.audioEncoding,'WAV');assert.equal(settings.model,'muse-voice-transcribe-1.0');assert.equal(options.body.get('audio').type,'audio/wav');return Response.json({transcript:'Gather sheep'});};const wav=new Uint8Array(48);wav.set(new TextEncoder().encode('RIFF'));const r=await handleAPI(new Request('https://farm.test/api/transcribe',{method:'POST',body:wav}),{MODEL_API_KEY:'fake'});assert.equal(r.status,200);assert.deepEqual(await r.json(),{transcript:'Gather sheep'});}finally{globalThis.fetch=original;}
});
test('customer dialogue uses Mira persona rather than the farmer sales role',async()=>{
 const original=globalThis.fetch;try{globalThis.fetch=async(url,options)=>{const body=JSON.parse(options.body);assert.match(body.messages[0].content,/You are Mira/);assert.match(body.messages[0].content,/cannot sell birds/);assert.match(body.messages[0].content,/Farmer Theo sells them/);return Response.json({choices:[{message:{content:JSON.stringify({reply:'Theo sells chickens beside the barn. I am buying some too!',emotion:'happy'})}}]});};const response=await handleAPI(new Request('https://farm.test/api/dialogue',{method:'POST',body:JSON.stringify({npc:'customer',text:'Where can I buy chickens?',state:{coins:50}})}),{MODEL_API_KEY:'fake'});assert.equal(response.status,200);assert.match((await response.json()).reply,/Theo/);}finally{globalThis.fetch=original;}
});
