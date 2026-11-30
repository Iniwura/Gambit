import test from 'node:test';
import assert from 'node:assert/strict';
import {Interface,keccak256} from 'ethers';
import {FIRST_SEAL} from '../scripts/verify-first-squad-seal-readonly.mjs';
import {getLogsWithRangeFallback,recoverFirstDuelPublic,recoverFirstDuelPublicFromProviders} from '../scripts/recover-first-duel-readonly.mjs';

const CONTRACT='0x493aBFFE41869135d153D6EEfCCA4BcdC61d5134';
const ABI=new Interface([
 'function nextDuelId() view returns (uint256)',
 'function squadStatus(uint256 id) view returns (address owner,address allowedOpponent,bool active,bool claimed)',
 'function duelForSquad(uint256 id) view returns (uint256)',
 'function duelStatus(uint256 id) view returns (uint256 squadId,address challenger,bool submitted,bool resolved,bool finalized,bool expired,uint8 packedScore,uint64 openedAt)',
 'function openDuel(uint256 squadId) returns (uint256 duelId)',
 'event DuelOpened(uint256 indexed duelId,uint256 indexed squadId,address indexed challenger)'
]);
function fixture(opened=true){
  const runtime='0x60016002';
  const manifest={
    chainId:11155111,contract:'SquadGambit',
    contractAddress:CONTRACT,
    runtimeKeccak256:keccak256(runtime),
    runtimeBytes:(runtime.length-2)/2
  };
  const event=ABI.encodeEventLog(ABI.getEvent('DuelOpened'),[1n,1n,FIRST_SEAL.challenger]);
  const transactionHash='0x'+'12'.repeat(32);
  const blockHash='0x'+'ab'.repeat(32);
  const logs=opened?[{
    ...event,transactionHash,blockHash,blockNumber:12182000,
    address:CONTRACT
  }]:[];
  const calls=[];
  const provider={
    async send(method){calls.push(method);if(method==='eth_chainId')return '0xaa36a7';throw Error('unexpected method')},
    async getBlock(){return {number:12182020,timestamp:100050}},
    async getCode(){return runtime},
    async call({data,to,blockTag}){
      assert.equal(to,CONTRACT);
      assert.equal(blockTag,12182020);
      const method=ABI.parseTransaction({data}).name;
      calls.push(method);
      if(method==='squadStatus')
        return ABI.encodeFunctionResult(method,[FIRST_SEAL.owner,FIRST_SEAL.challenger,true,opened]);
      if(method==='duelForSquad')
        return ABI.encodeFunctionResult(method,[opened?1n:0n]);
      if(method==='nextDuelId')
        return ABI.encodeFunctionResult(method,[opened?1n:0n]);
      if(method==='duelStatus')
        return ABI.encodeFunctionResult(method,[1n,FIRST_SEAL.challenger,false,false,false,false,0,100000]);
      throw Error('unexpected view '+method);
    },
    async getLogs(filter){
      assert.equal(filter.address,CONTRACT);
      assert.equal(filter.topics.length,4);
      return logs;
    },
    async getTransactionReceipt(){
      calls.push('receipt');
      return {status:1,from:FIRST_SEAL.challenger,to:CONTRACT,blockHash,
        gasUsed:100000n,gasPrice:30n};
    },
    async getTransaction(){
      calls.push('transaction');
      return {from:FIRST_SEAL.challenger,to:CONTRACT,blockHash,value:0n,
        data:ABI.encodeFunctionData('openDuel',[1n])};
    }
  };
  return {provider,manifest,calls,logs};
}

test('read-only canonical recovery confirms a used invite and actual event+receipt',async()=>{
  const f=fixture(true);
  const result=await recoverFirstDuelPublic(f.provider,f.manifest);
  assert.equal(result.state,'OPENED_ONCHAIN');
  assert.equal(result.duelId,'1');
  assert.equal(result.openDuelTransactionHash,'0x'+'12'.repeat(32));
  assert.equal(result.actualFeeWei,'3000000');
  assert.equal(result.underApprovedOpenCap,true);
  assert.equal(result.submissionWindowOpen,true);
  assert.equal(result.transactionSent,false);
  assert.equal(result.balanceQueried,false);
  assert.ok(f.calls.includes('duelStatus'));
  assert.ok(!f.calls.includes('eth_getBalance'));
});

test('finalized Duel #1 warning does not request fresh submission authorization',async()=>{
  const f=fixture(true),original=f.provider.call;
  f.provider.call=async({data,to,blockTag})=>{
    const method=ABI.parseTransaction({data}).name;
    if(method==='duelStatus')
      return ABI.encodeFunctionResult(method,[1n,FIRST_SEAL.challenger,true,true,true,false,0,100000]);
    return original({data,to,blockTag});
  };
  const result=await recoverFirstDuelPublic(f.provider,f.manifest);
  assert.equal(result.submitted,true);
  assert.equal(result.resolved,true);
  assert.equal(result.finalized,true);
  assert.equal(result.submissionWindowOpen,false);
  assert.match(result.warning,/already submitted, resolved and finalized/);
  assert.doesNotMatch(result.warning,/requires fresh authorization/);
  assert.equal(result.transactionSent,false);
});

test('not-opened state is reported as evidence, never sends a transaction',async()=>{
  const f=fixture(false);
  const result=await recoverFirstDuelPublic(f.provider,f.manifest);
  assert.equal(result.state,'NOT_OPENED');
  assert.equal(result.duelId,null);
  assert.equal(result.transactionSent,false);
});

test('fail closed for claimed invitation with no event',async()=>{
  const f=fixture(true);
  f.logs.length=0;
  await assert.rejects(recoverFirstDuelPublic(f.provider,f.manifest),/missing first DuelOpened event/);
});

test('fail closed for altered event identity or wrong receipt sender',async()=>{
  const f=fixture(true);
  const bad=ABI.encodeEventLog(ABI.getEvent('DuelOpened'),[1n,1n,FIRST_SEAL.owner]);
  f.logs[0].topics=bad.topics;
  await assert.rejects(recoverFirstDuelPublic(f.provider,f.manifest),/decoded event/);
  const g=fixture(true);
  g.provider.getTransactionReceipt=async()=>({
    status:1,from:FIRST_SEAL.owner,to:CONTRACT,
    blockHash:g.logs[0].blockHash,gasUsed:100000n,gasPrice:30n
  });
  await assert.rejects(recoverFirstDuelPublic(g.provider,g.manifest),/receipt addresses/);
});

test('fail closed on invalid chain or wrong runtime',async()=>{
  const f=fixture(true);
  f.provider.send=async()=> '0x1';
  await assert.rejects(recoverFirstDuelPublic(f.provider,f.manifest),/network/);
  const g=fixture(true);
  g.manifest.runtimeKeccak256='0x'+'0'.repeat(64);
  await assert.rejects(recoverFirstDuelPublic(g.provider,g.manifest),/contract runtime/);
});

test('splits the exact Sepolia maximum-block-range error and preserves contiguous coverage',async()=>{
  const successfulRanges=[],requests=[];
  const provider={getLogs:async request=>{
    const from=Number(request.fromBlock),to=Number(request.toBlock);
    requests.push([from,to]);
    assert.equal(request.address,CONTRACT);
    assert.equal(request.topics[0],ABI.getEvent('DuelOpened').topicHash);
    if(to-from+1>50000){
      const error=Error('could not coalesce error');
      error.error={code:-32701,message:'exceed maximum block range: 50000'};
      throw error;
    }
    successfulRanges.push([from,to]);
    return [{blockNumber:from}];
  }};
  const logs=await getLogsWithRangeFallback(provider,{
    address:CONTRACT,fromBlock:1000,toBlock:101000,topics:[ABI.getEvent('DuelOpened').topicHash]
  });
  successfulRanges.sort((a,b)=>a[0]-b[0]);
  assert.equal(successfulRanges[0][0],1000);
  for(let i=1;i<successfulRanges.length;i++)
    assert.equal(successfulRanges[i][0],successfulRanges[i-1][1]+1);
  assert.equal(successfulRanges.at(-1)[1],101000);
  assert.ok(successfulRanges.every(([from,to])=>to-from+1<=50000));
  assert.deepEqual(logs.map(log=>log.blockNumber),
    successfulRanges.map(([from])=>from));
  assert.ok(requests.length<=256);
});

test('does not split unrelated RPC errors',async()=>{
  let calls=0;
  const provider={getLogs:async()=>{
    calls++;
    throw Error('rate limited');
  }};
  await assert.rejects(getLogsWithRangeFallback(provider,
    {fromBlock:1,toBlock:100}),/rate limited/);
  assert.equal(calls,1);
});

test('fails closed when the bounded range-split request budget is exhausted',async()=>{
  let calls=0;
  const provider={getLogs:async()=>{
    calls++;
    const error=Error('could not coalesce error');
    error.error={code:-32701,message:'exceed maximum block range: 50000'};
    throw error;
  }};
  await assert.rejects(getLogsWithRangeFallback(provider,
    {fromBlock:1,toBlock:100},{remaining:2}),/log range request budget exhausted/);
  assert.equal(calls,2);
});

test('requires two matching independent providers and skips only an incomplete historical receipt',async()=>{
  const incomplete=fixture(true),first=fixture(true),second=fixture(true);
  incomplete.provider.getTransactionReceipt=async()=>null;
  const result=await recoverFirstDuelPublicFromProviders([
    {id:'publicnode',provider:incomplete.provider},
    {id:'ethpandaops',provider:first.provider},
    {id:'tenderly',provider:second.provider}
  ],first.manifest);
  assert.equal(result.state,'OPENED_ONCHAIN');
  assert.equal(result.independentProviderCount,2);
  assert.deepEqual(result.independentProviders,['ethpandaops','tenderly']);
  assert.deepEqual(result.incompleteProviders,['publicnode']);
  assert.equal(result.transactionSent,false);
});

test('fails closed when independent providers disagree about canonical receipt evidence',async()=>{
  const first=fixture(true),second=fixture(true);
  second.provider.getTransactionReceipt=async()=>({
    status:1,from:FIRST_SEAL.challenger,to:CONTRACT,
    blockHash:second.logs[0].blockHash,gasUsed:101000n,gasPrice:30n
  });
  await assert.rejects(recoverFirstDuelPublicFromProviders([
    {id:'provider-a',provider:first.provider},
    {id:'provider-b',provider:second.provider}
  ],first.manifest),/independent provider evidence disagreement/);
});

test('fails closed if fewer than two independent providers verify the receipt',async()=>{
  const good=fixture(true),missing=fixture(true);
  missing.provider.getTransactionReceipt=async()=>null;
  await assert.rejects(recoverFirstDuelPublicFromProviders([
    {id:'provider-a',provider:good.provider},
    {id:'provider-b',provider:missing.provider}
  ],good.manifest),/fewer than two independent providers/);
});

test('skips a provider that explicitly reports pruned history and requires two independent confirmations',async()=>{
  const pruned=fixture(true),first=fixture(true),second=fixture(true);
  pruned.provider.getLogs=async()=>{
    const error=Error('could not coalesce error');
    error.error={code:4444,message:'pruned history unavailable'};
    throw error;
  };
  const result=await recoverFirstDuelPublicFromProviders([
    {id:'pruned-archive',provider:pruned.provider},
    {id:'ethpandaops',provider:first.provider},
    {id:'tenderly',provider:second.provider}
  ],first.manifest);
  assert.equal(result.independentProviderCount,2);
  assert.deepEqual(result.independentProviders,['ethpandaops','tenderly']);
  assert.deepEqual(result.incompleteProviders,['pruned-archive']);
});

test('splits the ethpandaops maximum allowed range error',async()=>{
  const successful=[],provider={getLogs:async request=>{
    const from=Number(request.fromBlock),to=Number(request.toBlock);
    if(to-from+1>30000){
      const error=Error('could not coalesce error');
      error.error={code:-32012,message:'getLogs request exceeded max allowed range'};
      throw error;
    }
    successful.push([from,to]);
    return [{blockNumber:from}];
  }};
  const logs=await getLogsWithRangeFallback(provider,{fromBlock:500,toBlock:90500});
  successful.sort((a,b)=>a[0]-b[0]);
  assert.equal(successful[0][0],500);
  for(let i=1;i<successful.length;i++)
    assert.equal(successful[i][0],successful[i-1][1]+1);
  assert.equal(successful.at(-1)[1],90500);
  assert.ok(successful.every(([from,to])=>to-from+1<=30000));
  assert.deepEqual(logs.map(log=>log.blockNumber),successful.map(([from])=>from));
});
