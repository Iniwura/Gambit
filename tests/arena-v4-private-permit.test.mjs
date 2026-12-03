import test from 'node:test';
import assert from 'node:assert/strict';
import {Wallet,TypedDataEncoder,getAddress} from 'ethers';
import {ARENA_V4_PRIVATE_RECOVERY_CONTRACT,ARENA_V4_DECRYPTION_VERIFIER,createPrivateRecoveryStorage,reviewArenaV4PrivatePermit,verifyArenaV4PrivatePermitSignature} from '../src/arena/v4-private-permit.mjs';

const C=ARENA_V4_PRIVATE_RECOVERY_CONTRACT,V=ARENA_V4_DECRYPTION_VERIFIER,R='0x'+'3'.repeat(40);
const now=1700000000,primary='UserDecryptRequestVerification';
const actor=Wallet.createRandom();
function fixture(){
 const fields=[{name:'publicKey',type:'bytes'},{name:'contractAddresses',type:'address[]'},
  {name:'startTimestamp',type:'uint256'},{name:'durationDays',type:'uint256'},{name:'extraData',type:'bytes'}];
 return {actor:actor.address,contract:C,verifier:V,now,prepared:{version:1,signerAddress:actor.address,
  eip712:{domain:{name:'Decryption',version:'1',chainId:'11155111',verifyingContract:V},
    primaryType:primary,types:{[primary]:fields},
    message:{publicKey:'0x1234',contractAddresses:[C],startTimestamp:String(now),durationDays:'1',extraData:'0x'}}}};
}
test('private credential store isolated per operation and closed against late writes',async()=>{
 const a=createPrivateRecoveryStorage(),b=createPrivateRecoveryStorage();
 await a.storage.set('secret',{value:1n});assert.deepEqual(await a.storage.get('secret'),{value:1n});
 assert.equal(await b.storage.get('secret'),null);
 a.close();a.close();
 await assert.rejects(a.storage.get('secret'),/storage closed/);
 await assert.rejects(a.storage.set('late',true),/storage closed/);
 await assert.rejects(a.storage.delete('secret'),/storage closed/);
 assert.equal(await b.storage.get('secret'),null);b.close();
});
test('direct permit review reconstructs exact typed data and verifies a synthetic EOA signature',async()=>{
 const f=fixture(),review=reviewArenaV4PrivatePermit(f);
 assert.equal(review.actor,actor.address);assert.equal(review.contract,C);assert.equal(review.durationDays,1);
 const p=JSON.parse(review.json),{EIP712Domain,...types}=p.types;
 assert.equal(p.primaryType,primary);
 assert.equal(getAddress(p.message.contractAddresses[0]),C);
 assert.equal(TypedDataEncoder.getPayload(p.domain,types,p.message).primaryType,primary);
 const signature=await actor.signTypedData(p.domain,types,p.message);
 assert.equal(verifyArenaV4PrivatePermitSignature(review,signature),signature);
 const rival=await Wallet.createRandom().signTypedData(p.domain,types,p.message);
 assert.throws(()=>verifyArenaV4PrivatePermitSignature(review,rival),/signature account mismatch/);
 assert.throws(()=>verifyArenaV4PrivatePermitSignature(review,'0x12'),/invalid signature/);
});
test('reject mismatched actor, version, chain, domain and verifier before any signature',()=>{
 for(const mutate of [
  f=>{f.prepared.signerAddress=R;},f=>{f.prepared.version=2;},
  f=>{f.prepared.eip712.domain.chainId='1';},f=>{f.prepared.eip712.domain.name='Permit';},
  f=>{f.prepared.eip712.domain.version='2';},f=>{f.prepared.eip712.domain.verifyingContract=R;},
  f=>{f.prepared.eip712.domain.salt='0x00';},f=>{f.verifier=R;},f=>{f.contract=R;}
 ]){const f=fixture();mutate(f);assert.throws(()=>reviewArenaV4PrivatePermit(f));}
});
test('reject widened contract, delegated or structurally changed typed data',()=>{
 for(const mutate of [
  f=>{f.prepared.eip712.message.contractAddresses=[C,R];},
  f=>{f.prepared.eip712.message.contractAddresses=[R];},
  f=>{f.prepared.eip712.primaryType='DelegatedUserDecryptRequestVerification';},
  f=>{f.prepared.eip712.message.delegatorAddress=R;},
  f=>{f.prepared.eip712.types.Other=[];},
  f=>{f.prepared.eip712.types[primary][0].type='string';},
  f=>{f.prepared.eip712.types[primary].pop();},
  f=>{f.prepared.eip712.types[primary][0].name='extraData';},
  f=>{f.prepared.eip712.message.publicKey='0x';}
 ]){const f=fixture();mutate(f);assert.throws(()=>reviewArenaV4PrivatePermit(f));}
});
test('reject stale, future, noninteger, and extended permit validity',()=>{
 for(const mutate of [
  f=>{f.prepared.eip712.message.startTimestamp=String(now-121);},
  f=>{f.prepared.eip712.message.startTimestamp=String(now+121);},
  f=>{f.prepared.eip712.message.startTimestamp='1e9';},
  f=>{f.prepared.eip712.message.durationDays='30';},
  f=>{f.prepared.eip712.message.durationDays='0';}
 ]){const f=fixture();mutate(f);assert.throws(()=>reviewArenaV4PrivatePermit(f));}
});
