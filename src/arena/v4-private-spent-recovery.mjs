/**
 * Arena V4 private GAMBIT recovery boundary. No signer, signing RPC,
 * public decryption, logging or persistence. A view call's from is not
 * authentication: Zama ACL and actual wallet authorization remain necessary.
 * Caller supplies approved manifest and an isolated SDK decryptValues operation.
 */
import {Interface,getAddress} from 'ethers';
import {readArenaV4SelectedAccount} from './v4-fhe-preparation.mjs';
import {readArenaV4PublicMatch} from './v4-public-match-reader.mjs';
const ABI=new Interface(['function ownSpentHandle(uint256 id) view returns(bytes32)']);
const check=(ok,message)=>{if(!ok)throw Error('ARENA_V4_PRIVATE_RECOVERY '+message);};
const abort=signal=>check(!signal?.aborted,'aborted');
const stable=({blockTag,blockHash,...state})=>JSON.stringify(state);
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase();
async function account(wallet,actor,signal){
  abort(signal);
  check(await readArenaV4SelectedAccount(wallet,signal)===actor,'selected account changed');
}
async function canonical(providers,view,signal){
  abort(signal);
  const blocks=await Promise.all(providers.map(p=>p.getBlock(view.blockTag)));
  abort(signal);
  check(blocks.every(b=>equal(b?.hash,view.blockHash)),'canonical block disagreement');
}
async function readOwn(provider,view,actor,signal){
  abort(signal);
  const raw=await provider.call({to:view.contract,from:actor,blockTag:view.blockTag,
    data:ABI.encodeFunctionData('ownSpentHandle',[view.matchId])});
  abort(signal);
  let handle;
  try{handle=ABI.decodeFunctionResult('ownSpentHandle',raw)[0];}
  catch{throw Error('ARENA_V4_PRIVATE_RECOVERY invalid handle response');}
  check(typeof handle==='string'&&/^0x[0-9a-f]{64}$/i.test(handle)&&!/^0x0{64}$/i.test(handle),'missing own handle');
  return handle.toLowerCase();
}
async function snapshot(providers,manifest,matchId,actor,expectedRound,signal){
  const views=await Promise.all(providers.map(p=>readArenaV4PublicMatch(p,manifest,matchId,{signal})));
  abort(signal);
  check(views.every(v=>v.challenger===actor||v.defender===actor),'not a participant');
  check(views.every(v=>v.currentRound===expectedRound),'round changed');
  check(views.every(v=>['WAITING_FOR_BOTH','WAITING_FOR_OPPONENT'].includes(v.status)),
    'match is not accepting orders');
  check(views.every(v=>{
    const side=v.challenger===actor?'challenger':'defender';
    const current=v.rounds.at(-1);
    return current&&!current.finalized&&!current[side+'Sealed'];
  }),'participant already sealed');
  check(stable(views[0])===stable(views[1]),'public state disagreement');
  // Require both endpoints to recognize the newer anchor and corroborate
  // each endpoint's own latest handle. Lag or a fork fails closed.
  const latest=views[0].blockTag>=views[1].blockTag?views[0]:views[1];
  await Promise.all(views.map(v=>canonical(providers,v,signal)));
  const handles=await Promise.all(providers.map((p,i)=>readOwn(p,views[i],actor,signal)));
  check(handles[0]===handles[1],'own handle disagreement');
  const latestHandles=await Promise.all(providers.map(p=>readOwn(p,latest,actor,signal)));
  check(latestHandles.every(h=>h===handles[0]),'own handle changed at latest anchor');
  await Promise.all(views.map(v=>canonical(providers,v,signal)));
  return {view:latest,handle:handles[0]};
}
/** Caller must provide genuinely independent RPC clients and an authorized
 * user-decryption operation. This helper cannot prove wallet consent or SDK
 * storage isolation. Returns only a boolean; never expose in public state. */
export async function recoverArenaV4OwnSpent({
  wallet,providers,manifest,matchId,expectedActor,expectedRound,decryptOwn,signal
}){
  check(Array.isArray(providers)&&providers.length===2&&providers[0]!==providers[1],'two independent providers required');
  check(typeof decryptOwn==='function','private authorization operation required');
  check(Number.isSafeInteger(expectedRound)&&expectedRound>=1&&expectedRound<=5,'expected round');
  const actor=getAddress(expectedActor);
  await account(wallet,actor,signal);
  const before=await snapshot(providers,manifest,matchId,actor,expectedRound,signal);
  await account(wallet,actor,signal);
  let result;
  try{result=await decryptOwn([{encryptedValue:before.handle,contractAddress:before.view.contract}]);}
  catch{throw Error('ARENA_V4_PRIVATE_RECOVERY user decryption unavailable');}
  abort(signal);
  check(result&&typeof result==='object'&&!Array.isArray(result)&&Object.keys(result).length===1&&
    Object.hasOwn(result,before.handle),'exact private result required');
  const value=result[before.handle];
  check(value===true||value===false||value===0n||value===1n,'invalid encrypted boolean');
  await account(wallet,actor,signal);
  await canonical(providers,before.view,signal);
  const after=await snapshot(providers,manifest,matchId,actor,expectedRound,signal);
  check(after.view.blockTag>=before.view.blockTag&&stable(before.view)===stable(after.view)&&
    before.handle===after.handle,'match or own handle changed during decryption');
  await account(wallet,actor,signal);
  return value===true||value===1n;
}
