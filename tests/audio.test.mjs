import test from 'node:test';import assert from 'node:assert/strict';import {encodeWav} from '../web/voice.js';
test('microphone samples become mono 24kHz signed 16-bit WAV across chunks',()=>{
 const wav=encodeWav([new Float32Array([0,1]),new Float32Array([0,-1])],24000);const v=new DataView(wav);assert.equal(new TextDecoder().decode(wav.slice(0,4)),'RIFF');assert.equal(v.getUint16(22,true),1);assert.equal(v.getUint32(24,true),24000);assert.equal(v.getUint16(34,true),16);assert.equal(v.getUint32(40,true),8);assert.equal(v.getInt16(46,true),32767);assert.equal(v.getInt16(50,true),-32768);
 const resampled=encodeWav([new Float32Array(480)],48000);assert.equal(new DataView(resampled).getUint32(40,true),480);
});
