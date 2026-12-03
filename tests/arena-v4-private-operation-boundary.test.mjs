import test from 'node:test';
import assert from 'node:assert/strict';
import {awaitPrivateOperation} from '../src/arena/private-operation-boundary.mjs';
test('successful private operation returns its result',async()=>{
 assert.equal(await awaitPrivateOperation(async()=>42,{timeoutMs:100,label:'permit preparation'}),42);
});
test('pre-aborted operation never starts',async()=>{
 const controller=new AbortController();controller.abort();let called=false;
 await assert.rejects(awaitPrivateOperation(()=>{called=true;return 1;},{signal:controller.signal,timeoutMs:100,label:'private decryption'}),/aborted/);
 assert.equal(called,false);
});
test('abort promptly rejects a pending operation',async()=>{
 const controller=new AbortController();
 const pending=awaitPrivateOperation(()=>new Promise(()=>{}),{signal:controller.signal,timeoutMs:1000,label:'permit registration'});
 controller.abort();
 await assert.rejects(pending,/aborted permit registration/);
});
test('timeout rejects a hung operation without exposing its late result',async()=>{
 let release;
 const pending=awaitPrivateOperation(()=>new Promise(resolve=>{release=resolve;}),{timeoutMs:15,label:'private decryption'});
 await assert.rejects(pending,/timed out private decryption/);
 release('late private result');
});
test('operation failures are sanitized and invalid labels or deadlines are refused',async()=>{
 await assert.rejects(awaitPrivateOperation(()=>Promise.reject(Error('secret handle 0xabc')),{timeoutMs:100,label:'permit preparation'}),e=>e.message==='ARENA_V4_PRIVATE_OPERATION failed permit preparation');
 assert.throws(()=>awaitPrivateOperation(()=>1,{timeoutMs:0,label:'private decryption'}),/invalid boundary/);
 assert.throws(()=>awaitPrivateOperation(()=>1,{timeoutMs:100,label:'arbitrary operation'}),/invalid boundary/);
});
