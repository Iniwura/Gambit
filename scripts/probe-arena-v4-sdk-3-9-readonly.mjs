/**
 * Isolated Zama SDK 3.9.0 compatibility probe.
 * Uses synthetic inputs and a read-only wallet facade. It exercises the
 * 3.9.0 Sepolia KMSGeneration public-key/CRS verification on first encryption.
 * No wallet signature, transaction, private decryption or contract write.
 */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BrowserProvider,JsonRpcProvider} from 'ethers';
import {ZamaSDK} from '@zama-fhe/sdk';
import {createConfig} from '@zama-fhe/sdk/ethers';
import {node} from '@zama-fhe/sdk/node';
import {sepolia} from '@zama-fhe/sdk/chains';
import {arenaV4ReadOnlyWallet} from '../src/arena/v4-fhe-preparation.mjs';
import {createPrivateRecoveryStorage,reviewArenaV4PrivatePermit} from '../src/arena/v4-private-permit.mjs';
import {RESEARCH_DEBRIEF_PINS,RESEARCH_DEBRIEF_RPC} from '../src/architecture/research-debrief.mjs';

const packageInfo=JSON.parse(await readFile(new URL('../node_modules/@zama-fhe/sdk/package.json',import.meta.url),'utf8'));
assert.equal(packageInfo.version,'3.9.0','compatibility job must install exact SDK 3.9.0');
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
assert.ok(chain.keyVerification,'3.9.0 Sepolia preset must configure KMSGeneration verification');
let sdk,stage='configuration';
try{
  sdk=new ZamaSDK(createConfig({
    chains:[chain],ethereum:wallet,provider,
    storage:ephemeral.storage,permitStorage:ephemeral.storage,
    permitTTL:1,transportKeyPairTTL:86400,telemetry:'off',
    relayers:{[chain.id]:node({timeout:60000})}
  }));

  stage='synthetic first encryption and KMSGeneration verification';
  const encrypted=await sdk.encrypt({
    contractAddress:contract,userAddress:actor,
    values:Array.from({length:11},(_,i)=>({value:BigInt(i%7),type:'euint8'}))
  });
  assert.ok(Array.isArray(encrypted?.encryptedValues)&&encrypted.encryptedValues.length===11);
  assert.ok(encrypted.encryptedValues.every(x=>/^0x[0-9a-f]{64}$/i.test(x)&&!/^0x0{64}$/i.test(x)));
  assert.ok(typeof encrypted.inputProof==='string'&&/^0x(?:[0-9a-f]{2})+$/i.test(encrypted.inputProof));

  stage='unsigned one-day permit compatibility';
  const prepared=await sdk.offline.preparePermit({signer:actor,contracts:[contract],durationDays:1});
  const review=reviewArenaV4PrivatePermit({
    prepared,actor,contract,verifier:sepolia.verifyingContractAddressDecryption,
    now:Math.floor(Date.now()/1000)
  });
  assert.equal(review.actor,actor);
  assert.equal(review.contract,contract);
  assert.equal(review.durationDays,1);

  const forbidden=new Set(['eth_sendTransaction','eth_sendRawTransaction','eth_signTransaction',
    'eth_signTypedData','eth_signTypedData_v4','personal_sign','eth_requestAccounts',
    'wallet_switchEthereumChain','wallet_addEthereumChain']);
  assert.ok(methods.every(method=>!forbidden.has(method)),
    'read-only SDK compatibility probe attempted a signing, account or transaction method');
  console.log('GAMBIT_ZAMA_SDK_3_9_COMPAT '+JSON.stringify({
    sdk:packageInfo.version,chainId:11155111,keyVerificationConfigured:true,
    syntheticEncryptedInputs:encrypted.encryptedValues.length,unsignedPermitReviewed:true,
    permitContractScope:1,permitDurationDays:1,telemetry:'off',
    walletSignatures:0,transactions:0,privateDecryptions:0,contractWrites:0
  }));
}catch(error){
  const name=typeof error?.name==='string'&&/^[A-Za-z0-9_]+$/.test(error.name)?error.name:'Error';
  const code=typeof error?.code==='string'&&/^[A-Z0-9_]+$/.test(error.code)?error.code:null;
  console.error('GAMBIT_ZAMA_SDK_3_9_COMPAT_FAILED '+JSON.stringify({
    stage,name,code,walletSignatures:0,transactions:0,privateDecryptions:0
  }));
  process.exitCode=1;
}finally{
  try{sdk?.terminate();}finally{provider.destroy();rpc.destroy();ephemeral.close();}
}
