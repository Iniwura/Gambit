export function createPlayerAccess({makeClient,authConnector,google,clientId}){
 let client=null,init=null,busy=false;
 const required=()=>{if(typeof clientId!=='string'||!clientId.trim()||/YOUR_|PLACEHOLDER/i.test(clientId))throw Error('Developer sign-in configuration missing');};
 async function signIn(){
  required();if(busy)throw Error('Sign-in already in progress');busy=true;
  try{
   if(!client)client=makeClient(clientId);
   if(!init)init=Promise.resolve().then(()=>client.init()).catch(e=>{init=null;client=null;throw e;});
   await init;
   if(client.connection&&client.connection.connectorName!==authConnector)throw Error('Sign out the existing external account first');
   if(!client.connection)await client.connectTo(authConnector,{authConnection:google});
   if(client.connection?.connectorName!==authConnector)throw Error('Embedded account not established');
   let provider=client.connection.ethereumProvider;if(!provider||typeof provider.request!=='function')throw Error('Embedded EVM account unavailable');
   const chain=await provider.request({method:'eth_chainId'});
   if(typeof chain!=='string'||!/^0x[0-9a-f]+$/i.test(chain))throw Error('Invalid network');
   if(BigInt(chain)!==11155111n)await client.switchChain({chainId:'0xaa36a7'});
   provider=client.connection?.ethereumProvider;if(!provider||client.connection.connectorName!==authConnector)throw Error('Embedded account changed');
   const confirmed=await provider.request({method:'eth_chainId'}),accounts=await provider.request({method:'eth_accounts'});
   if(typeof confirmed!=='string'||!/^0x[0-9a-f]+$/i.test(confirmed)||BigInt(confirmed)!==11155111n||!Array.isArray(accounts)||!/^0x[0-9a-f]{40}$/i.test(accounts[0]||'')||/^0x0{40}$/i.test(accounts[0]))throw Error('Sepolia account not ready');
   return provider;
  }finally{busy=false;}
 }
 async function signOut(){if(busy)throw Error('Sign-in in progress');if(client){await client.logout({cleanup:true});client=null;init=null;}}
 return Object.freeze({signIn,signOut});
}

/** The deployment config is public, but must belong to this game origin. */
export async function loadPlayerConfig(fetchConfig,url){
 const response=await fetchConfig(url,{cache:'no-store',credentials:'same-origin'});
 if(!response.ok)throw Error('Player sign-in configuration not installed');
 const data=await response.json();
 if(!data||typeof data.clientId!=='string'||!data.clientId.trim()||/YOUR_|PLACEHOLDER/i.test(data.clientId)||data.clientId.length>512)throw Error('Developer sign-in configuration missing');
 return Object.freeze({clientId:data.clientId.trim()});
}
