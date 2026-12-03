import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Interface,keccak256} from 'ethers';
import {RESEARCH_DEBRIEF_PINS} from '../src/architecture/research-debrief.mjs';
import {reconcileConfidentialReplacement} from '../src/chain/confidential-execution.mjs';

const A='0x'+'1'.repeat(40),B='0x'+'2'.repeat(40),H='0x'+'4'.repeat(64),H2='0x'+'5'.repeat(64);
const pin=RESEARCH_DEBRIEF_PINS.arena;
const artifact=JSON.parse(readFileSync(new URL('../fhe/artifacts/contracts/ArenaV4ConfidentialActivationResearch.sol/ArenaV4ConfidentialActivationResearch.json',import.meta.url),'utf8'));
const abi=new Interface([...artifact.abi.map(item=>item.type==='function'?'function '+item.name+'('+item.inputs.map(x=>x.type).join(',')+')':'').filter(Boolean),
 'event MatchCreated(uint256 indexed matchId,address indexed challenger,address indexed defender)']);

test('same-intent wallet speed-up is receipt-verified as the reviewed action',async()=>{
 const data=abi.encodeFunctionData('createMatch',[B]),txHash=H2;
 const tx={hash:txHash,from:A,to:pin.address,chainId:11155111n,value:0n,nonce:1,data,blockNumber:43,blockHash:H2,type:2,
  maxFeePerGas:1100n,maxPriorityFeePerGas:3n,gasLimit:1000000n,gasPrice:1000n};
 const event=abi.encodeEventLog(abi.getEvent('MatchCreated'),[7n,A,B]);
 const receipt={hash:txHash,from:A,to:pin.address,status:1,blockNumber:43,blockHash:H2,gasUsed:100n,gasPrice:1000n,
  logs:[{...event,address:pin.address,transactionHash:txHash,blockNumber:43,blockHash:H2,removed:false}]};
 const record={mode:'arena',action:'CREATE_MATCH',actor:A,contract:pin.address,runtimeHash:pin.runtimeHash,chainId:11155111,
  intentId:H,defender:B,calldataHash:keccak256(data),id:null,step:null,gasLimit:'1000000',maxFeePerGasWei:'1000',
  maxPriorityFeePerGasWei:'2',maximumFeeWei:'2000000000',observedBlock:42,observedBlockHash:H,nonce:1,state:'HASH_RECEIVED',transactionHash:'0x'+'3'.repeat(64)};
 const provider={
  getNetwork:async()=>({chainId:11155111n}),getTransaction:async()=>tx,getTransactionReceipt:async()=>receipt,
  getBlock:async block=>({hash:block===42?H:H2}),getBlockNumber:async()=>45,getCode:async()=>artifact.deployedBytecode,
  getTransactionCount:async()=>2
 };
 const result=await reconcileConfidentialReplacement(provider,record,txHash);
 assert.equal(result.state,'CONFIRMED_SAME_INTENT_REPLACEMENT');
 assert.equal(result.originalIntentId,record.intentId);
});
