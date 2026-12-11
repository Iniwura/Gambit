import {Interface,JsonRpcProvider,getAddress,keccak256,toQuantity,formatEther} from 'ethers';
import {prepareArenaV4Create,releaseArenaV4Create} from './engine/src/arena/v4-create-intent.mjs';
import {readArenaV4SelectedAccount} from './engine/src/arena/v4-fhe-preparation.mjs';
const PIN=Object.freeze({"contract":"ArenaV4ConfidentialActivationResearch","version":4,"chainId":11155111,"address":"0x5F9e0030233370a913780EC9CCb58183C4672c13","runtimeHash":"0x6f58a369687239e1398f8f5d943825b59a1c47326fd450171ec78e150408544d"});
const URLS=["https://ethereum-sepolia-rpc.publicnode.com","https://gateway.tenderly.co/public/sepolia"];
const ABI=new Interface(['function createMatch(address invitedDefender) returns(uint256)','event MatchCreated(uint256 indexed matchId,address indexed challenger,address indexed defender)']);
const MAX=1000000000000000n;
const require=(ok,message)=>{if(!ok)throw Error(message)};
const validHash=x=>typeof x==='string'&&/^0x[0-9a-f]{64}$/i.test(x);
const same=(a,b)=>a?.toLowerCase()===b?.toLowerCase();
const feeMax=(a,b)=>a>b?a:b;
export function exactCreationRequest(intent,proposal){
 require(proposal.intentId===intent.id&&proposal.signed===false&&proposal.sent===false&&proposal.chainId===11155111&&proposal.value===0n&&same(proposal.from,intent.actor)&&same(proposal.to,PIN.address)&&keccak256(proposal.data)===intent.calldataHash,'Proposal does not match approved invitation');
 require(proposal.gasLimit===BigInt(intent.fee.gasLimit)&&proposal.maxFeePerGas===BigInt(intent.fee.maxFeePerGasWei)&&proposal.maxPriorityFeePerGas===BigInt(intent.fee.maxPriorityFeePerGasWei)&&proposal.gasLimit*proposal.maxFeePerGas<=BigInt(intent.fee.maximumTotalFeeWei)&&proposal.gasLimit*proposal.maxFeePerGas<=MAX,'Fee exceeds approved review');
 require(same(ABI.decodeFunctionData('createMatch',proposal.data)[0],intent.defender),'Defender changed');
 return Object.freeze({from:proposal.from,to:proposal.to,data:proposal.data,value:'0x0',chainId:'0xaa36a7',gas:toQuantity(proposal.gasLimit),maxFeePerGas:toQuantity(proposal.maxFeePerGas),maxPriorityFeePerGas:toQuantity(proposal.maxPriorityFeePerGas),type:'0x2'});
}
export function createInvitationSession(wallet,{storage=globalThis.localStorage,providers=URLS.map(url=>new JsonRpcProvider(url,11155111))}={}){
 let intent=null,actor=null,busy=false,disposed=false;
 const check=()=>require(!disposed,'Session closed');
 const key=a=>'gambit.v33.creation.'+a.toLowerCase();
 const load=a=>{const r=storage.getItem(key(a));return r?JSON.parse(r):null;};
 const save=(a,r)=>{storage.setItem(key(a),JSON.stringify(r));require(storage.getItem(key(a))===JSON.stringify(r),'Cannot retain transaction record');};
 const current=async()=>{check();const a=await readArenaV4SelectedAccount(wallet);if(actor)require(same(actor,a),'Account changed; reload');actor=a;return actor;};
 const sameIntent=(a,b)=>require(same(a.contract,b.contract)&&same(a.runtimeHash,b.runtimeHash)&&a.counter===b.counter&&a.calldataHash===b.calldataHash&& (a.blockTag!==b.blockTag||a.blockHash===b.blockHash),'Independent providers disagree on contract or match counter');
 async function prepare(defender){
  require(!busy,'Operation already running');busy=true;intent=null;
  try{
   const from=await current();require(!load(from),'Existing creation record must be reconciled before another invitation');
   const to=getAddress(defender.trim());require(!same(from,to)&&!/^0x0{40}$/i.test(to),'Choose a distinct, nonzero defender');
   const tx={from,to:PIN.address,data:ABI.encodeFunctionData('createMatch',[to]),value:0n};
   const estimates=await Promise.all(providers.map(async p=>{const chain=await p.getNetwork();require(chain.chainId===11155111n,'Wrong network');require(keccak256(await p.getCode(PIN.address))===PIN.runtimeHash,'Runtime mismatch');const [gas,fee,balance]=await Promise.all([p.estimateGas(tx),p.getFeeData(),p.getBalance(from)]);require(gas>0n&&fee.maxFeePerGas>0n&&fee.maxPriorityFeePerGas>=0n,'EIP-1559 quote unavailable');return{gas,fee,balance};}));
   const gas=(estimates.reduce((a,v)=>feeMax(a,v.gas),0n)*120n+99n)/100n,price=estimates.reduce((a,v)=>feeMax(a,v.fee.maxFeePerGas),0n),priority=estimates.reduce((a,v)=>feeMax(a,v.fee.maxPriorityFeePerGas),0n),budget=gas*price;
   require(budget>0n&&budget<=MAX&&priority<=price,'Quote exceeds development cap (0.001 Sepolia ETH)');
   require(estimates.every(x=>x.balance>=budget),'Insufficient Sepolia ETH for the reviewed fee; no sponsorship configured');
   const feeQuote={gasLimit:String(gas),maxFeePerGasWei:String(price),maxPriorityFeePerGasWei:String(priority),maximumTotalFeeWei:String(budget)};
   const [a,b]=await Promise.all(providers.map(provider=>prepareArenaV4Create({wallet,provider,manifest:PIN,expectedActor:from,defender:to,feeQuote})));sameIntent(a,b);await current();check();intent=a;return a;
  }finally{busy=false;}
 }
 async function submit(approval){
  require(!busy&&intent&&approval===intent.id,'Explicit exact approval required');busy=true;const reviewed=intent;intent=null;
  try{
   const from=await current();require(!load(from),'Previous submission retained; no automatic retry');
   const proposals=await Promise.all(providers.map(provider=>releaseArenaV4Create({wallet,provider,manifest:PIN,intent:reviewed,approval})));
   const req=exactCreationRequest(reviewed,proposals[0]);require(JSON.stringify(req)===JSON.stringify(exactCreationRequest(reviewed,proposals[1])),'Provider proposal disagreement');
   const estimates=await Promise.all(providers.map(async p=>({gas:await p.estimateGas({from:req.from,to:req.to,data:req.data,value:0n}),balance:await p.getBalance(from)})));
   require(estimates.every(x=>x.gas>0n&&x.gas<=BigInt(reviewed.fee.gasLimit)&&x.balance>=BigInt(reviewed.fee.maximumTotalFeeWei)),'Fee or balance changed; no transaction submitted');
   await current();check();
   const record={state:'DISPATCHED_UNKNOWN',intent:reviewed,hash:null};
   // Persistent reservation precedes the sole write RPC. No retries on ambiguous outcomes.
   save(from,record);
   try{const hash=await wallet.request({method:'eth_sendTransaction',params:[req]});require(validHash(hash),'Invalid transaction hash');const pending={...record,state:'HASH_RECEIVED',hash:hash.toLowerCase()};save(from,pending);return pending;}catch{return record;}
  }finally{busy=false;}
 }
 async function reconcile(){
  require(!busy,'Operation already running');busy=true;
  try{
   const from=await current(),r=load(from);require(r&&validHash(r.hash),'No known transaction hash; do not retry an uncertain submission');const i=r.intent;
   require(same(i.actor,from)&&same(i.contract,PIN.address)&&i.chainId===11155111,'Stored record context mismatch');
   const results=await Promise.all(providers.map(async p=>{
    require((await p.getNetwork()).chainId===11155111n,'Wrong chain');
    const [tx,rc]=await Promise.all([p.getTransaction(r.hash),p.getTransactionReceipt(r.hash)]);
    if(!tx||!rc)return null;
    require(same(tx.hash,r.hash)&&same(rc.hash,r.hash)&&same(tx.from,i.actor)&&same(rc.from,i.actor)&&same(tx.to,PIN.address)&&same(rc.to,PIN.address)&&tx.chainId===11155111n&&tx.value===0n&&keccak256(tx.data)===i.calldataHash,'Receipt transaction identity mismatch');
    require(tx.type===2&&tx.gasLimit<=BigInt(i.fee.gasLimit)&&tx.maxFeePerGas<=BigInt(i.fee.maxFeePerGasWei)&&tx.maxPriorityFeePerGas<=BigInt(i.fee.maxPriorityFeePerGasWei)&&rc.gasUsed<=tx.gasLimit&&rc.gasPrice<=tx.maxFeePerGas&&rc.gasUsed*rc.gasPrice<=BigInt(i.fee.maximumTotalFeeWei),'Receipt fee mismatch');
    require(rc.blockNumber>i.blockTag&&tx.blockNumber===rc.blockNumber&&same(tx.blockHash,rc.blockHash),'Receipt block mismatch');
    const [origin,block,height,code]=await Promise.all([p.getBlock(i.blockTag),p.getBlock(rc.blockNumber),p.getBlockNumber(),p.getCode(PIN.address,rc.blockNumber)]);
    require(same(origin?.hash,i.blockHash)&&same(block?.hash,rc.blockHash)&&keccak256(code)===PIN.runtimeHash,'Receipt canonical/runtime mismatch');if(height-rc.blockNumber<2)return null;
    const fee=String(rc.gasUsed*rc.gasPrice);require(rc.status===0||rc.status===1,'Unknown receipt status');
    if(rc.status===0)return {state:'CONFIRMED_REVERTED',blockNumber:rc.blockNumber,blockHash:rc.blockHash,fee};
    const logs=rc.logs.filter(x=>same(x.address,PIN.address)&&same(x.topics[0],ABI.getEvent('MatchCreated').topicHash));require(logs.length===1,'Expected exactly one match creation event');
    const log=logs[0];require(!log.removed&&same(log.transactionHash,r.hash)&&same(log.blockHash,rc.blockHash)&&log.blockNumber===rc.blockNumber,'Event identity mismatch');const event=ABI.decodeEventLog('MatchCreated',log.data,log.topics);
    require(event.matchId>0n&&same(event.challenger,i.actor)&&same(event.defender,i.defender),'Event participant mismatch');
    require(same((await p.getBlock(rc.blockNumber))?.hash,rc.blockHash),'Receipt block changed');
    return {state:'CONFIRMED',matchId:String(event.matchId),blockNumber:rc.blockNumber,blockHash:rc.blockHash,fee};
   }));
   await current();if(results.some(x=>!x))return {...r,state:'UNCONFIRMED'};require(JSON.stringify(results[0])===JSON.stringify(results[1]),'Independent receipt disagreement');
   const result={...r,...results[0]};save(from,result);return result;
  }finally{busy=false;}
 }
 return Object.freeze({prepare,submit,reconcile,record:async()=>load(await current()),close(){disposed=true;intent=null;for(const p of providers)p.destroy?.();}});
}
export const formatTestEth=wei=>formatEther(BigInt(wei));
