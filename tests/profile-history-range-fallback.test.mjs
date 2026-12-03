import test from 'node:test';
import assert from 'node:assert/strict';
import {getArenaV3LogsWithFallback}
  from '../src/profile/arena-v3-history.mjs';

test('Arena history splits only the provider pruned-range error and preserves all logs',async()=>{
  const requests=[];
  const provider={getLogs:async request=>{
    requests.push(request);
    if(request.toBlock-request.fromBlock>31){
      const error=new Error('could not coalesce error');
      error.error={code:4444,message:'pruned history unavailable'};
      throw error;
    }
    return Array.from({length:request.toBlock-request.fromBlock+1},(_,i)=>({
      blockNumber:request.fromBlock+i
    }));
  }};
  const logs=await getArenaV3LogsWithFallback(provider,
    {address:'0x1',fromBlock:100,toBlock:199});
  assert.equal(logs.length,100);
  assert.deepEqual(logs.map(log=>log.blockNumber),Array.from({length:100},(_,i)=>100+i));
  assert.ok(requests.some(request=>request.toBlock-request.fromBlock>31));
  assert.ok(requests.every(request=>request.toBlock-request.fromBlock<=99));
});

test('Arena history does not split unrelated provider errors',async()=>{
  let calls=0;
  const provider={getLogs:async()=>{
    calls++;
    throw Error('rate limited');
  }};
  await assert.rejects(getArenaV3LogsWithFallback(provider,
    {fromBlock:1,toBlock:99}),/rate limited/);
  assert.equal(calls,1);
});

test('Arena history splits a bounded provider response-size error',async()=>{
  let calls=0;
  const provider={getLogs:async request=>{
    calls++;
    if(request.toBlock-request.fromBlock>9){
      const error=new Error('could not coalesce error');
      error.error={code:-32005,message:'Log response size exceeded'};
      throw error;
    }
    return [{blockNumber:request.fromBlock}];
  }};
  const logs=await getArenaV3LogsWithFallback(provider,
    {fromBlock:10,toBlock:29});
  assert.equal(logs.length,2);
  assert.ok(calls>1);
});

test('Arena history splits a provider block-range limit',async()=>{
  let calls=0;
  const provider={getLogs:async request=>{
    calls++;
    if(request.toBlock-request.fromBlock>4){
      const error=new Error('could not coalesce error');
      error.error={code:-32602,message:'eth_getLogs is limited to 0 - 50 blocks range'};
      throw error;
    }
    return [{blockNumber:request.fromBlock}];
  }};
  const logs=await getArenaV3LogsWithFallback(provider,{fromBlock:10,toBlock:19});
  assert.equal(logs.length,2);
  assert.ok(calls>1);
});

test('Arena history splits a provider maximum-range error',async()=>{
  let calls=0;
  const provider={getLogs:async request=>{
    calls++;
    if(request.toBlock-request.fromBlock>4){
      const error=new Error('could not coalesce error');
      error.error={code:-32012,message:'getLogs request exceeded max allowed range'};
      throw error;
    }
    return [{blockNumber:request.fromBlock}];
  }};
  const logs=await getArenaV3LogsWithFallback(provider,{fromBlock:10,toBlock:19});
  assert.equal(logs.length,2);
  assert.ok(calls>1);
});
