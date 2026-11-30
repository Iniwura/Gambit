import test from 'node:test';
import assert from 'node:assert/strict';
import {Interface,keccak256} from 'ethers';
import {recoverArenaV4OwnSpent} from '../src/arena/v4-private-spent-recovery.mjs';
import {ARENA_V4_READ_ONLY_ABI} from '../src/arena/v4-public-match-reader.mjs';
const A='0x'+'1'.repeat(40),B='0x'+'2'.repeat(40),C='0x'+'3'.repeat(40);
const CONTRACT='0x'+'4'.repeat(40),CODE='0x6080604052600080fd';
const H='0x'+'5'.repeat(64),RIVAL='0x'+'6'.repeat(64),NEXT='0x'+'7'.repeat(64);
const blockHash=n=>'0x'+n.toString(16).padStart(64,'0');
const ABI=new Interface([...ARENA_V4_READ_ONLY_ABI,'function ownSpentHandle(uint256 id) view returns(bytes32)']);
const MANIFEST=Object.freeze({version:4,contract:'ArenaV4ConfidentialActivationResearch',chainId:11155111,address:CONTRACT,runtimeHash:keccak256(CODE)});
function fixture(){
  const f={actor:A,chain:'0xaa36a7',rpcChain:11155111n,height:100,code:CODE,
    handleA:H,handleB:RIVAL,otherHandle:null,reorg:false,
    challengerSealed:false,defenderSealed:false,
    otherChallengerSealed:null,otherDefenderSealed:null,
    lag:false,requests:[],decrypts:[],walletCalls:[]};
  const wallet={async request({method}){
    f.walletCalls.push(method);
    if(method==='eth_chainId')return f.chain;
    if(method==='eth_accounts')return [f.actor];
    throw Error('unexpected wallet method');
  }};
  const provider=side=>({
    async getNetwork(){return {chainId:f.rpcChain};},
    async getBlockNumber(){return f.height-(side===1&&f.lag?1:0);},
    async getBlock(n){return n<=f.height-(side===1&&f.lag?1:0)?{number:n,hash:blockHash(n+(f.reorg?10000:0)),timestamp:100000}:null;},
    async getCode(){return f.code;},
    async call(tx){
      assert.equal(tx.to,CONTRACT);assert.ok(Number.isSafeInteger(tx.blockTag));
      const p=ABI.parseTransaction({data:tx.data});
      assert.equal(p.args[0],7n);
      if(p.name==='matchStatus')return ABI.encodeFunctionResult(p.name,[A,B,1,false,false,0,0]);
      if(p.name==='roundStatus')return ABI.encodeFunctionResult(p.name,[100000,186400,
        side===1&&f.otherChallengerSealed!==null?f.otherChallengerSealed:f.challengerSealed,
        side===1&&f.otherDefenderSealed!==null?f.otherDefenderSealed:f.defenderSealed,
        false,false,0]);
      if(p.name==='ownSpentHandle'){
        f.requests.push({side,from:tx.from});
        assert.ok(tx.from===A||tx.from===B);
        return ABI.encodeFunctionResult(p.name,[side===1&&f.otherHandle!==null?f.otherHandle:tx.from===A?f.handleA:f.handleB]);
      }
      throw Error('unexpected RPC');
    }
  });
  const providers=[provider(0),provider(1)];
  const decryptOwn=async inputs=>{
    f.decrypts.push(inputs);
    assert.deepEqual(inputs,[{encryptedValue:f.actor===A?f.handleA:f.handleB,contractAddress:CONTRACT}]);
    return {[inputs[0].encryptedValue]:1n};
  };
  return {f,args:{wallet,providers,manifest:MANIFEST,matchId:7,expectedActor:A,expectedRound:1,decryptOwn}};
}
test('each participant recovers only their own current handle with no signing or send RPC',async()=>{
  for(const actor of [A,B]){
    const {f,args}=fixture();f.actor=actor;args.expectedActor=actor;
    assert.equal(await recoverArenaV4OwnSpent(args),true);
    assert.equal(f.decrypts.length,1);assert.equal(f.requests.length,8);
    assert.ok(f.requests.every(r=>r.from===actor));
    assert.ok(f.walletCalls.every(x=>x==='eth_accounts'||x==='eth_chainId'));
  }
});
test('strict false boolean is not treated as unknown or truthy',async()=>{
  const {args}=fixture();
  for(const value of [false,0n]){
    args.decryptOwn=async()=>({[H]:value});
    assert.equal(await recoverArenaV4OwnSpent(args),false);
  }
});
test('private recovery is refused after this participant seals or the round enters resolution',async()=>{
  const cases=[
    {actor:A,change:f=>{f.challengerSealed=true;}},
    {actor:B,change:f=>{f.defenderSealed=true;}},
    {actor:A,change:f=>{f.challengerSealed=true;f.defenderSealed=true;}}
  ];
  for(const scenario of cases){
    const {f,args}=fixture();f.actor=scenario.actor;args.expectedActor=scenario.actor;scenario.change(f);
    await assert.rejects(recoverArenaV4OwnSpent(args));
    assert.equal(f.requests.length,0);assert.equal(f.decrypts.length,0);
  }
});
test('a participant can recover while only the opponent has sealed',async()=>{
  const {f,args}=fixture();f.defenderSealed=true;
  assert.equal(await recoverArenaV4OwnSpent(args),true);
  assert.equal(f.decrypts.length,1);
});

test('outsider, incorrect account, wrong network, round or runtime refuse before handle or decrypt',async()=>{
  for(const change of [
    ({f,args})=>{f.actor=C;args.expectedActor=C;},
    ({f})=>{f.actor=B;},({f})=>{f.chain='0x1';},
    ({f})=>{f.rpcChain=1n;},({args})=>{args.expectedRound=2;},({f})=>{f.code='0x1234';}
  ]){
    const c=fixture();change(c);await assert.rejects(recoverArenaV4OwnSpent(c.args));
    assert.equal(c.f.requests.length,0);assert.equal(c.f.decrypts.length,0);
  }
});
test('provider disagreement, lag and missing handle prevent private decryption',async()=>{
  for(const change of [
    ({f})=>{f.otherHandle=RIVAL;},({f})=>{f.otherChallengerSealed=true;},({f})=>{f.lag=true;},
    ({f})=>{f.handleA='0x'+'0'.repeat(64);},({args})=>{args.providers=[args.providers[0],args.providers[0]];}
  ]){
    const c=fixture();change(c);await assert.rejects(recoverArenaV4OwnSpent(c.args));
    assert.equal(c.f.decrypts.length,0);
  }
});
test('wrong, extra, missing, or malformed private result never escapes',async()=>{
  const {args}=fixture();
  for(const output of [null,{}, {[RIVAL]:1n},{[H]:1n,[RIVAL]:0n},{[H]:2n},{[H]:'1'},{[H]:1}]){
    args.decryptOwn=async()=>output;
    await assert.rejects(recoverArenaV4OwnSpent(args),/exact private result|invalid encrypted boolean/);
  }
});
test('authorization refusal sanitizes SDK error; abort cannot release private result',async()=>{
  const {args}=fixture();
  args.decryptOwn=async()=>{throw Error('private SDK details '+H);};
  await assert.rejects(recoverArenaV4OwnSpent(args),e=>e.message.endsWith('user decryption unavailable')&&!e.message.includes(H));
  const controller=new AbortController();args.signal=controller.signal;
  args.decryptOwn=async()=>{controller.abort();return {[H]:1n};};
  await assert.rejects(recoverArenaV4OwnSpent(args),/aborted/);
});
test('account, chain, canonical anchor, match or handle change after decryption fails closed',async()=>{
  for(const change of [f=>{f.actor=B;},f=>{f.chain='0x1';},f=>{f.reorg=true;},f=>{f.challengerSealed=true;},f=>{f.handleA=NEXT;},f=>{f.lag=true;}]){
    const {f,args}=fixture();args.decryptOwn=async()=>{change(f);return {[H]:1n};};
    await assert.rejects(recoverArenaV4OwnSpent(args));
  }
});
test('new canonical block with unchanged state can recover',async()=>{
  const {f,args}=fixture();
  args.decryptOwn=async()=>{f.height++;return {[H]:true};};
  assert.equal(await recoverArenaV4OwnSpent(args),true);
});
