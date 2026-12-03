/**
 * Separate one-shot Arena V4 private SDK candidate, pinned to SDK 3.8.0.
 * This module does not prompt a wallet. The caller must provide an explicit
 * user-reviewed typed-data signing operation. The SDK receives the same
 * read-only wallet facade as ordinary preparation, never a signing facade.
 */
import {BrowserProvider,getAddress} from 'ethers';
import {ZamaSDK} from '@zama-fhe/sdk';
import {createConfig} from '@zama-fhe/sdk/ethers';
import {web} from '@zama-fhe/sdk/web';
import {sepolia} from '@zama-fhe/sdk/chains';
import {arenaV4ReadOnlyWallet,readArenaV4SelectedAccount} from './v4-fhe-preparation.mjs';
import {ARENA_V4_PRIVATE_RECOVERY_CONTRACT,createPrivateRecoveryStorage,reviewArenaV4PrivatePermit,verifyArenaV4PrivatePermitSignature} from './v4-private-permit.mjs';
import type {ArenaWallet} from './sdk-session';
import {awaitPrivateOperation} from './private-operation-boundary.mjs';

type Hex=`0x${string}`;
type Input={encryptedValue:Hex,contractAddress:Hex};
type ReviewedPermit=ReturnType<typeof reviewArenaV4PrivatePermit>;
type Options={wallet:ArenaWallet,expectedActor:string,contract:string,signal?:AbortSignal,
  authorizePermit:(review:ReviewedPermit)=>Promise<string>};

/** One explicit permit, one handle, one SDK instance, one operation.
 * The permit authorizes ACL-entitled values for this contract for one day;
 * this application requests only its independently recovered own-spent handle.
 * No integration may describe the permit itself as handle-specific.
 */
export function createArenaV4PrivateDecryptor({wallet,expectedActor,contract,signal,authorizePermit}:Options){
  const actor=getAddress(expectedActor) as Hex, target=getAddress(contract) as Hex;
  if(target!==ARENA_V4_PRIVATE_RECOVERY_CONTRACT)throw Error('ARENA_V4_PRIVATE_SESSION wrong pinned contract');
  let used=false;
  async function checkAccount(){
    const selected=await awaitPrivateOperation(
      ()=>readArenaV4SelectedAccount(wallet,signal),
      {signal,timeoutMs:10000,label:'wallet account check'}
    );
    if(selected!==actor)throw Error('ARENA_V4_PRIVATE_SESSION selected account changed');
  }
  return async (inputs:readonly Input[])=>{
    if(used)throw Error('ARENA_V4_PRIVATE_SESSION already used');
    used=true;
    if(inputs.length!==1||getAddress(inputs[0].contractAddress)!==target||
      !/^0x[0-9a-f]{64}$/i.test(inputs[0].encryptedValue)||/^0x0{64}$/i.test(inputs[0].encryptedValue))
      throw Error('ARENA_V4_PRIVATE_SESSION exact single handle required');
    await checkAccount();
    const ephemeral=createPrivateRecoveryStorage();
    const ethereum=arenaV4ReadOnlyWallet(wallet);
    const provider=new BrowserProvider(ethereum as any);
    const network=Object.freeze({request:ethereum.request.bind(ethereum),on:()=>{},removeListener:()=>{}});
    const liveSepolia={...sepolia,network:network as any};
    let sdk:ZamaSDK|undefined;
    const close=()=>ephemeral.close();
    signal?.addEventListener('abort',close,{once:true});
    try{
      await checkAccount();
      sdk=new ZamaSDK(createConfig({
        chains:[liveSepolia],ethereum:ethereum as any,provider,
        storage:ephemeral.storage,permitStorage:ephemeral.storage,
        permitTTL:1,transportKeyPairTTL:86400,telemetry:'off',
        relayers:{[liveSepolia.id]:web({offloadEncrypt:false})}
      }));
      const prepared=await awaitPrivateOperation(()=>sdk!.offline.preparePermit({signer:actor,contracts:[target],durationDays:1}),
        {signal,timeoutMs:45000,label:'permit preparation'});
      await checkAccount();
      const review=reviewArenaV4PrivatePermit({prepared,actor,contract:target,
        verifier:sepolia.verifyingContractAddressDecryption,now:Math.floor(Date.now()/1000)});
      // Explicit user authorization only. The SDK itself cannot sign, send,
      // request accounts or switch chains even if it attempts a permit retry.
      const rawSignature=await awaitPrivateOperation(()=>authorizePermit(review),
        {signal,timeoutMs:180000,label:'wallet authorization'});
      const signature=verifyArenaV4PrivatePermitSignature(review,rawSignature) as Hex;
      await checkAccount();
      await awaitPrivateOperation(()=>sdk!.permits.registerPermit(prepared,signature),
        {signal,timeoutMs:30000,label:'permit registration'});
      const permitReady=await awaitPrivateOperation(()=>sdk!.permits.hasPermit([target]),
        {signal,timeoutMs:10000,label:'permit verification'});
      if(!permitReady)throw Error('ARENA_V4_PRIVATE_SESSION permit unavailable');
      await checkAccount();
      const result=await awaitPrivateOperation(()=>sdk!.decryption.decryptValues(
        [{encryptedValue:inputs[0].encryptedValue,contractAddress:target}],
        {signal,timeout:30000}
      ),{signal,timeoutMs:35000,label:'private decryption'});
      await checkAccount();
      return result;
    }finally{
      signal?.removeEventListener('abort',close);
      try{sdk?.terminate();}finally{provider.destroy();ephemeral.close();}
    }
  };
}
