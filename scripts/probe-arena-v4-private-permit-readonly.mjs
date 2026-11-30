/**
 * Real pinned SDK unsigned permit compatibility probe, NO wallet signature,
 * KMS private decryption, transaction or relayer write. An ephemeral fixture
 * address is used; no user's account is involved. Public Sepolia reads only.
 * This is not owner wallet acceptance.
 */
import assert from 'node:assert/strict';
import {BrowserProvider,JsonRpcProvider} from 'ethers';
import {ZamaSDK} from '@zama-fhe/sdk';
import {createConfig} from '@zama-fhe/sdk/ethers';
import {node} from '@zama-fhe/sdk/node';
import {sepolia} from '@zama-fhe/sdk/chains';
import {arenaV4ReadOnlyWallet} from '../src/arena/v4-fhe-preparation.mjs';
import {createPrivateRecoveryStorage,reviewArenaV4PrivatePermit} from '../src/arena/v4-private-permit.mjs';
import {RESEARCH_DEBRIEF_PINS,RESEARCH_DEBRIEF_RPC} from '../src/architecture/research-debrief.mjs';

const actor='0x1111111111111111111111111111111111111111';
const contract=RESEARCH_DEBRIEF_PINS.arena.address;
const rpc=new JsonRpcProvider(RESEARCH_DEBRIEF_RPC[0]);
const methods=[];
const wallet=arenaV4ReadOnlyWallet({
 async request({method,params=[]}){
  methods.push(method);
  if(method==='eth_accounts')return [actor];
  return rpc.send(method,params);
 }
});
const provider=new BrowserProvider(wallet);
const ephemeral=createPrivateRecoveryStorage();
const chain={...sepolia,network:{request:wallet.request.bind(wallet),on(){},removeListener(){}}};
let sdk,stage='configuration';
try{
 sdk=new ZamaSDK(createConfig({chains:[chain],ethereum:wallet,provider,
  storage:ephemeral.storage,permitStorage:ephemeral.storage,permitTTL:1,transportKeyPairTTL:86400,
  telemetry:'off',relayers:{[chain.id]:node({timeout:30000})}}));
 stage='prepare unsigned real SDK permit';
 const prepared=await sdk.offline.preparePermit({signer:actor,contracts:[contract],durationDays:1});
 stage='review real SDK permit';
 const reviewed=reviewArenaV4PrivatePermit({prepared,actor,contract,
  verifier:sepolia.verifyingContractAddressDecryption,now:Math.floor(Date.now()/1000)});
 const payload=JSON.parse(reviewed.json);
 assert.equal(reviewed.actor,actor);
 assert.equal(reviewed.contract,contract);
 assert.equal(reviewed.durationDays,1);
 assert.equal(payload.primaryType,'UserDecryptRequestVerification');
 assert.ok(methods.every(method=>!['eth_sendTransaction','eth_signTypedData_v4','personal_sign','eth_requestAccounts'].includes(method)));
 console.log('GAMBIT_PRIVATE_PERMIT_REAL_SDK '+JSON.stringify({chain:11155111,sdk:'3.8.0',reviewed:true,contractScope:1,durationDays:1,walletSignatures:0,transactions:0,privateDecryptions:0}));
}catch(error){
 // Print only a sanitized stage and the allowlisted validation error, never
 // generated credential material, raw payloads, or RPC error objects.
 const label=typeof error?.message==='string'&&/^ARENA_V4_PRIVATE_PERMIT [a-z ]+$/.test(error.message)?error.message:'SDK or RPC unavailable';
 console.error('GAMBIT_PRIVATE_PERMIT_REAL_SDK_FAILED '+JSON.stringify({stage,label,walletSignatures:0,transactions:0}));
 process.exitCode=1;
}finally{
 try{sdk?.terminate();}finally{provider.destroy();rpc.destroy();ephemeral.close();}
}
