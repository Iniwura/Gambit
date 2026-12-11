import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlayerAccess,loadPlayerConfig} from './adapter.mjs';
const account='0x'+'1'.repeat(40);
function fixture({chain='0xaa36a7',accounts=[account],restored=null,failSwitch=false}={}){
 const calls=[];let state=chain;const provider={request:async({method})=>{calls.push(method);if(method==='eth_chainId')return state;if(method==='eth_accounts')return accounts;throw Error('Unexpected wallet method');}};
 const client={connection:restored,async init(){calls.push('init')},async connectTo(connector,opts){assert.equal(connector,'auth');assert.equal(opts.authConnection,'google');calls.push('google');this.connection={connectorName:'auth',ethereumProvider:provider};},async switchChain({chainId}){calls.push('switch');if(failSwitch)throw Error('Switch refused');state=chainId;},async logout(options){assert.equal(options.cleanup,true);calls.push('logout');this.connection=null;}};
 const access=createPlayerAccess({clientId:'test-client',authConnector:'auth',google:'google',makeClient:()=>client});return {access,client,provider,calls};
}
test('Google login, Sepolia switch, reused session and explicit logout',async()=>{const f=fixture({chain:'0x1'});assert.equal(await f.access.signIn(),f.provider);assert.equal(await f.access.signIn(),f.provider);assert.equal(f.calls.filter(x=>x==='google').length,1);assert.equal(f.calls.filter(x=>x==='switch').length,1);await f.access.signOut();assert.equal(f.calls.at(-1),'logout');assert.ok(f.calls.every(x=>['init','google','switch','eth_chainId','eth_accounts','logout'].includes(x)));});
test('rejects missing configuration before SDK init',async()=>{const access=createPlayerAccess({clientId:'',makeClient:()=>{throw Error('Must not initialize')}});await assert.rejects(access.signIn(),/configuration missing/);});
test('rejects restored external session',async()=>{const f=fixture({restored:{connectorName:'external'}});await assert.rejects(f.access.signIn(),/external account/);assert.deepEqual(f.calls,['init']);});
test('rejects empty or zero account',async()=>{for(const accounts of [[],['0x'+'0'.repeat(40)]])await assert.rejects(fixture({accounts}).access.signIn(),/not ready/);});
test('rejects chain switching failure',async()=>{await assert.rejects(fixture({chain:'0x1',failSwitch:true}).access.signIn(),/Switch refused/);});
test('runtime config fail closed',async()=>{const url='https://example.test/player-access/config.json';await assert.rejects(loadPlayerConfig(async()=>({ok:false}),url),/not installed/);await assert.rejects(loadPlayerConfig(async()=>({ok:true,json:async()=>({clientId:''})}),url),/missing/);assert.deepEqual(await loadPlayerConfig(async(u,opts)=>{assert.equal(u,url);assert.equal(opts.cache,'no-store');return {ok:true,json:async()=>({clientId:' public-client-id ',other:'discard'})};},url),{clientId:'public-client-id'});});
