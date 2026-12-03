/**
 * Private recovery's one-use SDK storage and EIP-712 permit review.
 * No RPC methods are forwarded here. Never persist or log the returned
 * signing payload, signature, key material or decrypted values.
 */
import {getAddress,TypedDataEncoder,verifyTypedData} from 'ethers';
import {sepolia} from '@zama-fhe/sdk/chains';

export const ARENA_V4_PRIVATE_RECOVERY_CONTRACT=getAddress('0x5F9e0030233370a913780EC9CCb58183C4672c13');
export const ARENA_V4_DECRYPTION_VERIFIER=getAddress(sepolia.verifyingContractAddressDecryption);

const check=(ok,label)=>{if(!ok)throw Error('ARENA_V4_PRIVATE_PERMIT '+label);};
const hex=x=>typeof x==='string'&&/^0x(?:[0-9a-f]{2})*$/i.test(x);
const primary='UserDecryptRequestVerification';
const fieldTypes={publicKey:'bytes',contractAddresses:'address[]',startTimestamp:'uint256',durationDays:'uint256',extraData:'bytes'};
const domainKeys=['name','version','chainId','verifyingContract'];
const exactKeys=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
  Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const integer=x=>typeof x==='number'||typeof x==='bigint'||(typeof x==='string'&&/^(?:\d+|0x[0-9a-f]+)$/i.test(x))?Number(x):NaN;

/** @returns {{storage: {get: <T=unknown>(key:string)=>Promise<T|null>, set: <T=unknown>(key:string,value:T)=>Promise<void>, delete:(key:string)=>Promise<void>}, close:()=>void}} */
export function createPrivateRecoveryStorage(){
  const entries=new Map();let closed=false;
  const open=()=>check(!closed,'storage closed');
  const storage=Object.freeze({
    async get(key){open();return entries.has(key)?entries.get(key):null;},
    async set(key,value){open();entries.set(key,value);},
    async delete(key){open();entries.delete(key);}
  });
  return Object.freeze({storage,close(){closed=true;entries.clear();}});
}

/** Review only direct, one-contract, one-day, fresh V1 permit data. The
 * underlying FHE SDK still verifies the signed permit and ACL. This check
 * is deliberately narrow; a changed SDK/protocol shape must fail closed.
 * The protocol permit is CONTRACT scoped, not handle scoped.
 */
export function reviewArenaV4PrivatePermit({prepared,actor,contract,verifier,now}){
  check(prepared?.version===1&&getAddress(prepared.signerAddress)===getAddress(actor),'wrong permit signer or version');
  const normalizedContract=getAddress(contract),normalizedVerifier=getAddress(verifier);
  check(normalizedContract===ARENA_V4_PRIVATE_RECOVERY_CONTRACT,'wrong Arena V4 contract');
  const e=prepared.eip712,d=e?.domain,m=e?.message,t=e?.types;
  check(e?.primaryType===primary,'not direct user decryption');
  check(exactKeys(d,domainKeys)&&d.name==='Decryption'&&d.version==='1'&&
    integer(d.chainId)===11155111&&normalizedVerifier===ARENA_V4_DECRYPTION_VERIFIER&&
    getAddress(d.verifyingContract)===ARENA_V4_DECRYPTION_VERIFIER,'wrong pinned permit domain');
  check(t&&Object.keys(t).every(k=>k===primary||k==='EIP712Domain')&&Object.hasOwn(t,primary),'wrong typed data');
  const fields=t[primary];
  check(Array.isArray(fields)&&fields.length===Object.keys(fieldTypes).length&&
    new Set(fields.map(f=>f?.name)).size===fields.length&&
    fields.every(f=>exactKeys(f,['name','type'])&&Object.hasOwn(fieldTypes,f.name)&&fieldTypes[f.name]===f.type),'unexpected permit fields');
  check(exactKeys(m,Object.keys(fieldTypes))&&Array.isArray(m.contractAddresses)&&
    m.contractAddresses.length===1&&getAddress(m.contractAddresses[0])===normalizedContract,'wrong contract scope');
  check(hex(m.publicKey)&&m.publicKey.length>2&&m.publicKey.length<=16386&&hex(m.extraData)&&m.extraData.length<=4098,'invalid permit bytes');
  const start=integer(m.startTimestamp);
  check(Number.isSafeInteger(now)&&Number.isSafeInteger(start)&&Math.abs(now-start)<=120&&integer(m.durationDays)===1,'stale or widened permit');
  const payload=TypedDataEncoder.getPayload(d,{[primary]:fields},m);
  // Reconstruct the domain type rather than forwarding an SDK-provided
  // EIP712Domain definition. Only the validated message may be signed.
  return Object.freeze({actor:getAddress(actor),contract:normalizedContract,verifier:ARENA_V4_DECRYPTION_VERIFIER,durationDays:1,json:JSON.stringify(payload)});
}

/** Local EOA signature verification; no wallet or chain calls. */
export function verifyArenaV4PrivatePermitSignature(review,signature){
  check(typeof signature==='string'&&/^0x[0-9a-f]{130}$/i.test(signature),'invalid signature');
  const payload=JSON.parse(review.json);
  const {EIP712Domain,...types}=payload.types;
  check(getAddress(verifyTypedData(payload.domain,types,payload.message,signature))===review.actor,'signature account mismatch');
  return signature;
}
