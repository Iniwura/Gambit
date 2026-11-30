import {BrowserProvider} from 'ethers';
import {ZamaSDK} from '@zama-fhe/sdk';
import {createConfig} from '@zama-fhe/sdk/ethers';
import {web} from '@zama-fhe/sdk/web';
import {sepolia} from '@zama-fhe/sdk/chains';
import {arenaV4ReadOnlyWallet,readArenaV4SelectedAccount} from './v4-fhe-preparation.mjs';
import type {ArenaWallet} from './sdk-session';

/**
 * Real SDK preparation session for the pinned Arena V4 research contract.
 * The controller still owns the explicit signing and transaction gates; this
 * factory only creates a read-only SDK facade for encryption/public proof
 * preparation and never requests accounts, signs, or sends transactions.
 */
export async function createArenaV4SdkSession(wallet:ArenaWallet,signal?:AbortSignal){
  const actor=await readArenaV4SelectedAccount(wallet,signal);
  const ethereum=arenaV4ReadOnlyWallet(wallet);
  const provider=new BrowserProvider(ethereum as any);
  const network=Object.freeze({
    request:ethereum.request.bind(ethereum),
    on:()=>{},removeListener:()=>{}
  });
  const liveSepolia={...sepolia,network:network as any};
  const sdk=new ZamaSDK(createConfig({
    chains:[liveSepolia],ethereum:ethereum as any,
    telemetry:'off', // No SDK usage headers/query metadata leave the browser for this privacy-first game.
    relayers:{[liveSepolia.id]:web({offloadEncrypt:false})}
  }));
  return Object.freeze({actor,wallet:ethereum,provider,sdk});
}
