import {Web3Auth,WEB3AUTH_NETWORK,WALLET_CONNECTORS,AUTH_CONNECTION} from '@web3auth/modal';
import {createPlayerAccess,loadPlayerConfig} from './adapter.mjs';
let access=null,pending=null;
async function instance(){
 if(access)return access;
 if(!pending)pending=(async()=>{const configured=import.meta.env.VITE_WEB3AUTH_CLIENT_ID?.trim();const config=configured?{clientId:configured}:await loadPlayerConfig(fetch,new URL('config.json',import.meta.url));return access=createPlayerAccess({clientId:config.clientId,authConnector:WALLET_CONNECTORS.AUTH,google:AUTH_CONNECTION.GOOGLE,makeClient:clientId=>new Web3Auth({clientId,web3AuthNetwork:WEB3AUTH_NETWORK.SAPPHIRE_DEVNET})});})().finally(()=>{pending=null;});
 return pending;
}
export async function initialize(){return (await instance()).initialize();}
export function signIn(){if(!access)throw Error('Initialize player access before signing in');return access.signIn();}
export async function signOut(){if(pending)await pending; if(access)await access.signOut();}

export async function testEncryption(provider,onStatus){const probe=await import('./fhe-probe.mjs');return probe.testEncryption(provider,onStatus);}

export async function createInvitationSession(provider){return (await import('./create-invitation.mjs')).createInvitationSession(provider);}
