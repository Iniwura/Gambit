import test from 'node:test';
import assert from 'node:assert/strict';
import {Wallet} from 'ethers';
import {ARENA_V4_PRIVATE_RECOVERY_CONTRACT,ARENA_V4_DECRYPTION_VERIFIER,reviewArenaV4PrivatePermit} from '../src/arena/v4-private-permit.mjs';
import {authorizeReviewedArenaV4Permit,arenaV4PrivateActivationAvailable,arenaV4PermitConsentText} from '../src/arena/v4-private-approval.mjs';
const C=ARENA_V4_PRIVATE_RECOVERY_CONTRACT,V=ARENA_V4_DECRYPTION_VERIFIER,OTHER='0x'+'3'.repeat(40),signer=Wallet.createRandom();
function fixture(){
 const now=Math.floor(Date.now()/1000),primary='UserDecryptRequestVerification';
 const fields=[{name:'publicKey',type:'bytes'},{name:'contractAddresses',type:'address[]'},{name:'startTimestamp',type:'uint256'},{name:'durationDays',type:'uint256'},{name:'extraData',type:'bytes'}];
 const review=reviewArenaV4PrivatePermit({actor:signer.address,contract:C,verifier:V,now,prepared:{version:1,signerAddress:signer.address,eip712:{
  domain:{name:'Decryption',version:'1',chainId:'11155111',verifyingContract:V},primaryType:primary,types:{[primary]:fields},
  message:{publicKey:'0x1234',contractAddresses:[C],startTimestamp:String(now),durationDays:'1',extraData:'0x'}}}});
 const f={actor:signer.address,chain:'0xaa36a7',current:true,approved:true,calls:[],confirmations:0};
 const wallet={async request({method,params}){
  f.calls.push(method);
  if(method==='eth_chainId')return f.chain;
  if(method==='eth_accounts')return [f.actor];
  assert.equal(method,'eth_signTypedData_v4');assert.deepEqual(params,[signer.address,review.json]);
  const p=JSON.parse(params[1]),{EIP712Domain,...types}=p.types;
  return signer.signTypedData(p.domain,types,p.message);
 }};
 return {f,args:{wallet,review,expectedActor:signer.address,expectedContract:C,isCurrent:()=>f.current,confirmReview:()=>{f.confirmations++;return f.approved;}}};
}
test('activation requires exact recovered false, unknown and spent fail closed',()=>{
 for(const x of [null,undefined,true,0,1,'false'])assert.equal(arenaV4PrivateActivationAvailable(x),false);
 assert.equal(arenaV4PrivateActivationAvailable(false),true);
});
test('only the exact reviewed typed data is signed after explicit confirmation',async()=>{
 const {f,args}=fixture();const signature=await authorizeReviewedArenaV4Permit(args);
 assert.match(signature,/^0x[0-9a-f]{130}$/i);assert.equal(f.confirmations,1);
 assert.equal(f.calls.filter(m=>m==='eth_signTypedData_v4').length,1);
 assert.ok(f.calls.every(m=>['eth_chainId','eth_accounts','eth_signTypedData_v4'].includes(m)));
});
test('declined, stale, wrong account, chain or contract never sign',async()=>{
 for(const change of [
  ({f})=>{f.approved=false;},({f})=>{f.current=false;},({f})=>{f.actor=OTHER;},
  ({f})=>{f.chain='0x1';},({args})=>{args.expectedContract=OTHER;},
  ({args})=>{args.review={...args.review,verifier:OTHER};},
  ({args})=>{const p=JSON.parse(args.review.json);p.domain.verifyingContract=OTHER;args.review={...args.review,verifier:OTHER,json:JSON.stringify(p)};},
  ({args})=>{const p=JSON.parse(args.review.json);p.message.startTimestamp='1';args.review={...args.review,json:JSON.stringify(p)};}
 ]){
  const c=fixture();change(c);await assert.rejects(authorizeReviewedArenaV4Permit(c.args));
  assert.ok(!c.f.calls.includes('eth_signTypedData_v4'));
 }
});
test('state or account change during explicit confirmation blocks wallet signature',async()=>{
 for(const change of [f=>{f.current=false;},f=>{f.actor=OTHER;},f=>{f.chain='0x1';}]){
  const {f,args}=fixture();args.confirmReview=()=>{change(f);return true;};
  await assert.rejects(authorizeReviewedArenaV4Permit(args));assert.ok(!f.calls.includes('eth_signTypedData_v4'));
 }
});
test('abort before confirmation blocks all wallet calls',async()=>{
 const {f,args}=fixture(),controller=new AbortController();controller.abort();args.signal=controller.signal;
 await assert.rejects(authorizeReviewedArenaV4Permit(args));assert.deepEqual(f.calls,[]);
});

test('permit consent summary states exact signer, chain, verifier, contract-wide scope and expiry',()=>{
 const {args}=fixture();const text=arenaV4PermitConsentText(args.review);assert.ok(text.includes('\n'));
 for(const part of ['Ethereum Sepolia (chain 11155111)',args.review.actor,args.review.verifier,
  args.review.contract,'NOT single-handle scoped','one encrypted GAMBIT spent-state handle',
  'one day','EIP-712 signature only','no gas','not an on-chain transaction'])
  assert.ok(text.includes(part),'missing consent disclosure: '+part);
});
