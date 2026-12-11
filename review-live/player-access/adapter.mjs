export function createPlayerAccess({makeClient,authConnector,google,clientId,initMs=30000,loginMs=120000,pollMs=200}){
 let client=null,init=null,ready=false,busy=false,blocked=false;
 const required=()=>{if(typeof clientId!=='string'||!clientId.trim()||/YOUR_|PLACEHOLDER/i.test(clientId))throw Error('Developer sign-in configuration missing');};
 function bound(p,ms,label){let timer;return Promise.race([Promise.resolve(p),new Promise((_,reject)=>{timer=setTimeout(()=>{blocked=true;reject(Error(label+' timed out. Reload before trying again.'));},ms);})]).finally(()=>clearTimeout(timer));}
 const validate=()=>{if(client.connection&&client.connection.connectorName!==authConnector)throw Error('Sign out the existing external account first');};
 const connector=()=>client.getConnector(authConnector,'eip155');
 const isReady=()=>client.status==='ready'&&connector()?.status==='ready';
 async function initialize(){
  required();if(blocked)throw Error('Authentication session timed out. Reload before trying again.');
  if(ready)return;
  if(!init){
   init=bound((async()=>{
    client=makeClient(clientId);await client.init();validate();
    while(!client.connection&&!isReady()){
     if(blocked)throw Error('Initialization cancelled');
     if(client.status==='errored'||connector()?.status==='errored')throw Error('Authentication connector reported an error');
     if(!connector())throw Error('Google auth connector missing. Check project authentication settings.');
     await new Promise(r=>setTimeout(r,pollMs));
    }
    if(blocked)throw Error('Initialization cancelled');ready=true;
   })(),initMs,'SDK initialization').catch(err=>{blocked=true;throw err;});
  }
  return init;
 }
 async function signIn(){
  required();if(blocked)throw Error('Authentication session requires reload.');if(!ready)throw Error('Initialize player access before signing in');if(busy)throw Error('Sign-in already in progress');busy=true;
  try{
   validate();
   if(!client.connection){if(!isReady())throw Error('Google auth connector is not ready. Reload and check initialization.');await bound(client.connectTo(authConnector,{authConnection:google}),loginMs,'Google sign-in');}
   validate();if(client.connection?.connectorName!==authConnector)throw Error('Embedded account not established');
   let provider=client.connection.ethereumProvider;if(!provider||typeof provider.request!=='function')throw Error('Embedded EVM account unavailable');
   const chain=await bound(provider.request({method:'eth_chainId'}),10000,'Network check');
   if(typeof chain!=='string'||!/^0x[0-9a-f]+$/i.test(chain))throw Error('Invalid network');
   if(BigInt(chain)!==11155111n)await bound(client.switchChain({chainId:'0xaa36a7'}),15000,'Network switch');
   provider=client.connection?.ethereumProvider;if(!provider||client.connection.connectorName!==authConnector)throw Error('Embedded account changed');
   const confirmed=await bound(provider.request({method:'eth_chainId'}),10000,'Network confirmation'),accounts=await bound(provider.request({method:'eth_accounts'}),10000,'Account check');
   if(typeof confirmed!=='string'||!/^0x[0-9a-f]+$/i.test(confirmed)||BigInt(confirmed)!==11155111n||!Array.isArray(accounts)||!/^0x[0-9a-f]{40}$/i.test(accounts[0]||'')||/^0x0{40}$/i.test(accounts[0]))throw Error('Sepolia account not ready');
   return provider;
  }finally{busy=false;}
 }
 async function signOut(){if(busy||blocked)throw Error('Reload before attempting session cleanup');if(client?.connection)await bound(client.logout({cleanup:true}),15000,'Sign-out');client=null;init=null;ready=false;}
 return Object.freeze({initialize,signIn,signOut});
}
/** The deployment config is public, but must belong to this game origin. */
export async function loadPlayerConfig(fetchConfig,url){
 const response=await fetchConfig(url,{cache:'no-store',credentials:'same-origin'});
 if(!response.ok)throw Error('Player sign-in configuration not installed');
 const data=await response.json();
 if(!data||typeof data.clientId!=='string'||!data.clientId.trim()||/YOUR_|PLACEHOLDER/i.test(data.clientId)||data.clientId.length>512)throw Error('Developer sign-in configuration missing');
 return Object.freeze({clientId:data.clientId.trim()});
}
