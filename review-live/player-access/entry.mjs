import {Web3Auth,WEB3AUTH_NETWORK,WALLET_CONNECTORS,AUTH_CONNECTION} from '@web3auth/modal';
import {createPlayerAccess} from './adapter.mjs';
const access=createPlayerAccess({clientId:import.meta.env.VITE_WEB3AUTH_CLIENT_ID,authConnector:WALLET_CONNECTORS.AUTH,google:AUTH_CONNECTION.GOOGLE,makeClient:clientId=>new Web3Auth({clientId,web3AuthNetwork:WEB3AUTH_NETWORK.SAPPHIRE_DEVNET})});
export const signIn=access.signIn;
export const signOut=access.signOut;
