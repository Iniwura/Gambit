import './v4-private-recovery.css';
import {JsonRpcProvider,getAddress} from 'ethers';
import {discoverInjectedWallets} from '../chain/wallet-discovery.mjs';
import {readCorroboratedArenaV4} from '../chain/public-state-corroboration.mjs';
import {readArenaV4SelectedAccount} from './v4-fhe-preparation.mjs';
import {recoverArenaV4OwnSpent} from './v4-private-spent-recovery.mjs';
import {createArenaV4PrivateDecryptor} from './v4-private-sdk-session';
import {authorizeReviewedArenaV4Permit,arenaV4PermitConsentText} from './v4-private-approval.mjs';

type Wallet={request:(args:{method:string,params?:unknown})=>Promise<any>,
  on?:(event:string,listener:(value:any)=>void)=>unknown,
  removeListener?:(event:string,listener:(value:any)=>void)=>unknown};
type Choice={id:string,label:string,provider:Wallet};
type Snapshot=Awaited<ReturnType<typeof readCorroboratedArenaV4>>;

const manifest=Object.freeze({
  contract:'ArenaV4ConfidentialActivationResearch',version:4,chainId:11155111,
  address:getAddress('0x5F9e0030233370a913780EC9CCb58183C4672c13'),
  runtimeHash:'0x6f58a369687239e1398f8f5d943825b59a1c47326fd450171ec78e150408544d'
});
const providers=[
  new JsonRpcProvider('https://ethereum-sepolia-rpc.publicnode.com',11155111,{staticNetwork:true}),
  new JsonRpcProvider('https://gateway.tenderly.co/public/sepolia',11155111,{staticNetwork:true})
];

function element<T extends HTMLElement>(root:ParentNode,id:string):T{
  const value=root.querySelector<T>('#'+id);
  if(!value)throw Error('Arena V4 recovery control unavailable: '+id);
  return value;
}

/** Owner-operated D1 acceptance surface. Read-only except one explicit,
 * reviewed EIP-712 permit signature. It never sends a transaction. */
export function mountArenaV4PrivateRecovery():void{
  if(document.getElementById('gambit-v4-private-recovery-open'))return;
  const launch=document.createElement('button');
  launch.id='gambit-v4-private-recovery-open';
  launch.type='button';
  launch.className='gambit-v4-recovery-launch';
  launch.textContent='ARENA V4 · PRIVATE RECOVERY';
  launch.setAttribute('aria-haspopup','dialog');
  launch.setAttribute('aria-expanded','false');

  const overlay=document.createElement('div');
  overlay.id='gambit-v4-private-recovery-overlay';
  overlay.className='gambit-v4-recovery-overlay';
  overlay.hidden=true;
  overlay.innerHTML=`
    <section class="gambit-v4-recovery-dialog" role="dialog" aria-modal="true"
      aria-labelledby="gambit-v4-recovery-title" tabindex="-1">
      <header class="gambit-v4-recovery-header">
        <div>
          <p class="gambit-v4-recovery-kicker">ZAMA · ETHEREUM SEPOLIA · RESEARCH ONLY</p>
          <h2 id="gambit-v4-recovery-title" tabindex="-1">Recover your own GAMBIT availability</h2>
        </div>
        <button type="button" id="gambit-v4-recovery-close" aria-label="Close">CLOSE</button>
      </header>
      <p class="gambit-v4-recovery-warning">
        This is a private, owner-operated acceptance test. It requests only your own
        spent-state handle. The Zama permit is contract-wide for one day, not
        single-handle scoped. This panel never creates a match or sends a transaction.
      </p>
      <label for="gambit-v4-recovery-wallet">INJECTED WALLET</label>
      <div class="gambit-v4-recovery-row">
        <select id="gambit-v4-recovery-wallet"><option value="">Discover wallets</option></select>
        <button type="button" id="gambit-v4-recovery-refresh">REFRESH</button>
        <button type="button" id="gambit-v4-recovery-connect">CONNECT</button>
      </div>
      <p id="gambit-v4-recovery-account" class="gambit-v4-recovery-muted">No wallet selected.</p>
      <label for="gambit-v4-recovery-match">ACTIVE ARENA V4 MATCH ID</label>
      <div class="gambit-v4-recovery-row">
        <input id="gambit-v4-recovery-match" inputmode="numeric" pattern="[0-9]*"
          placeholder="Enter an active match ID" autocomplete="off">
        <button type="button" id="gambit-v4-recovery-inspect" disabled>CHECK MATCH</button>
      </div>
      <section class="gambit-v4-recovery-match" aria-live="polite">
        <p id="gambit-v4-recovery-match-state">Connect your wallet, then inspect an active match.</p>
        <p id="gambit-v4-recovery-match-detail" class="gambit-v4-recovery-muted"></p>
      </section>
      <button type="button" id="gambit-v4-recovery-run" class="gambit-v4-recovery-primary" disabled>
        RECOVER MY AVAILABILITY
      </button>
      <p id="gambit-v4-recovery-status" role="status" aria-live="polite"></p>
      <p class="gambit-v4-recovery-foot">
        No private key or seed phrase is requested. No result, permit, signature or
        handle is written to browser storage, public history or telemetry. If the
        wallet displays a transaction instead of the exact typed-data request, reject it.
      </p>
    </section>`;
  document.body.append(launch,overlay);

  const discovery=discoverInjectedWallets(window as any);
  const walletSelect=element<HTMLSelectElement>(overlay,'gambit-v4-recovery-wallet');
  const matchInput=element<HTMLInputElement>(overlay,'gambit-v4-recovery-match');
  const inspectButton=element<HTMLButtonElement>(overlay,'gambit-v4-recovery-inspect');
  const runButton=element<HTMLButtonElement>(overlay,'gambit-v4-recovery-run');
  const accountLabel=element<HTMLElement>(overlay,'gambit-v4-recovery-account');
  const matchState=element<HTMLElement>(overlay,'gambit-v4-recovery-match-state');
  const matchDetail=element<HTMLElement>(overlay,'gambit-v4-recovery-match-detail');
  const status=element<HTMLElement>(overlay,'gambit-v4-recovery-status');
  let choices:Choice[]=[];
  let wallet:Wallet|null=null;
  let actor:string|null=null;
  let snapshot:Snapshot|null=null;
  let controller:AbortController|null=null;
  let open=false;
  let focusBefore:HTMLElement|null=null;

  const clearSnapshot=()=>{
    snapshot=null;
    inspectButton.disabled=!actor;
    runButton.disabled=true;
    matchState.textContent='Match state not checked.';
    matchDetail.textContent='';
  };
  const stop=()=>{
    controller?.abort();
    controller=null;
  };
  const invalidate=(reason:string)=>{
    stop();actor=null;clearSnapshot();
    accountLabel.textContent='Wallet authorization changed. Reconnect to continue.';
    status.textContent=reason;
  };
  const renderWallets=()=>{
    choices=discovery.list() as Choice[];
    const selectedId=walletSelect.value;
    walletSelect.replaceChildren();
    const first=document.createElement('option');first.value='';first.textContent='Select an injected wallet';
    walletSelect.append(first);
    for(const choice of choices){
      const option=document.createElement('option');
      option.value=choice.id;option.textContent=choice.label;
      walletSelect.append(option);
    }
    if(choices.some(choice=>choice.id===selectedId))walletSelect.value=selectedId;
  };
  const refreshWallets=()=>{
    discovery.refresh();
    renderWallets();
    status.textContent=choices.length?'Select your wallet, then connect.':'No injected wallet was detected.';
  };
  const detachWallet=()=>{
    if(wallet?.removeListener){
      wallet.removeListener('accountsChanged',onAccountsChanged);
      wallet.removeListener('chainChanged',onChainChanged);
    }
    wallet=null;actor=null;stop();clearSnapshot();
  };
  const onAccountsChanged=()=>invalidate('Wallet account changed. Previous recovery state was cleared.');
  const onChainChanged=()=>invalidate('Wallet network changed. Select Ethereum Sepolia and reconnect.');
  const isCurrent=(expectedWallet:Wallet,expectedActor:string,signal:AbortSignal)=>
    open&&!signal.aborted&&wallet===expectedWallet&&actor===expectedActor;
  const close=()=>{
    open=false;stop();actor=null;clearSnapshot();
    if(wallet?.removeListener){
      wallet.removeListener('accountsChanged',onAccountsChanged);
      wallet.removeListener('chainChanged',onChainChanged);
    }
    accountLabel.textContent=wallet?'Wallet selected. Reconnect when reopening.':'No wallet selected.';
    overlay.hidden=true;launch.setAttribute('aria-expanded','false');
    if(focusBefore?.isConnected)focusBefore.focus();
  };
  const begin=()=>{
    stop();controller=new AbortController();return controller;
  };

  discovery.subscribe(renderWallets);
  refreshWallets();
  launch.addEventListener('click',()=>{
    focusBefore=document.activeElement instanceof HTMLElement?document.activeElement:null;
    open=true;overlay.hidden=false;launch.setAttribute('aria-expanded','true');
    element<HTMLElement>(overlay,'gambit-v4-recovery-title').focus();
    refreshWallets();
  });
  element<HTMLButtonElement>(overlay,'gambit-v4-recovery-close').addEventListener('click',close);
  element<HTMLButtonElement>(overlay,'gambit-v4-recovery-refresh').addEventListener('click',refreshWallets);
  walletSelect.addEventListener('change',()=>{
    detachWallet();
    const choice=choices.find(item=>item.id===walletSelect.value);
    if(choice){wallet=choice.provider;accountLabel.textContent='Wallet selected. Click CONNECT to authorize this site.';}
    else accountLabel.textContent='No wallet selected.';
    status.textContent='';
    inspectButton.disabled=true;
  });
  element<HTMLButtonElement>(overlay,'gambit-v4-recovery-connect').addEventListener('click',async()=>{
    if(!wallet)return;
    const selected=wallet;
    const op=begin();
    try{
      // Account access is requested only from this explicit CONNECT click.
      await selected.request({method:'eth_requestAccounts'});
      if(op.signal.aborted||wallet!==selected)return;
      actor=await readArenaV4SelectedAccount(selected,op.signal);
      if(wallet!==selected||op.signal.aborted)return;
      accountLabel.textContent='Connected · '+actor+' · Ethereum Sepolia';
      inspectButton.disabled=false;clearSnapshot();
      selected.removeListener?.('accountsChanged',onAccountsChanged);
      selected.removeListener?.('chainChanged',onChainChanged);
      selected.on?.('accountsChanged',onAccountsChanged);
      selected.on?.('chainChanged',onChainChanged);
      status.textContent='Wallet connected. Enter an active Match ID and check its public state.';
    }catch{
      actor=null;clearSnapshot();
      accountLabel.textContent='Wallet not connected. Confirm Sepolia and try again.';
      status.textContent='Connection failed or the selected wallet is not on Ethereum Sepolia. No network switch was requested.';
    }
  });
  inspectButton.addEventListener('click',async()=>{
    if(!wallet||!actor)return;
    const id=Number(matchInput.value.trim());
    if(!Number.isSafeInteger(id)||id<1){status.textContent='Enter a valid positive match ID.';return;}
    const selected=wallet,selectedActor=actor,op=begin();
    clearSnapshot();status.textContent='Reading the pinned Arena V4 deployment through two independent public RPCs…';
    try{
      const view=await readCorroboratedArenaV4(providers,manifest,id,{signal:op.signal});
      if(!isCurrent(selected,selectedActor,op.signal))return;
      snapshot=view;
      const side=view.challenger===selectedActor?'challenger':view.defender===selectedActor?'defender':null;
      const current=view.rounds.at(-1);
      const ownSealed=side?current[side+'Sealed']:true;
      matchState.textContent='Match '+id+' · '+view.status+' · Round '+view.currentRound+'/5';
      matchDetail.textContent=side
        ?'Your seat: '+side+'. Your order: '+(ownSealed?'already sealed':'not sealed')+'.'
        :'Connected wallet is not a participant in this match.';
      const canRecover=!!side&&!ownSealed&&
        ['WAITING_FOR_BOTH','WAITING_FOR_OPPONENT'].includes(view.status);
      runButton.disabled=!canRecover;
      status.textContent=canRecover
        ?'Both RPCs agree. Your own private recovery is available before you seal this round.'
        :'Recovery is unavailable for this wallet or match state. Completed/expired matches cannot be used for D1.';
    }catch{
      if(isCurrent(selected,selectedActor,op.signal))
        status.textContent='Could not verify this match. Check the ID and retry later; no private handle was requested.';
    }
  });
  runButton.addEventListener('click',async()=>{
    if(!wallet||!actor||!snapshot)return;
    const selected=wallet,selectedActor=actor,view=snapshot,id=view.matchId,op=begin();
    runButton.disabled=true;inspectButton.disabled=true;
    status.textContent='Preparing one-time private recovery. Review the full permit scope before approving anything in your wallet.';
    try{
      const decryptOwn=createArenaV4PrivateDecryptor({
        wallet:selected,expectedActor:selectedActor,contract:manifest.address,signal:op.signal,
        authorizePermit:review=>authorizeReviewedArenaV4Permit({
          wallet:selected,review,expectedActor:selectedActor,expectedContract:manifest.address,
          signal:op.signal,isCurrent:()=>isCurrent(selected,selectedActor,op.signal),
          confirmReview:()=>window.confirm(arenaV4PermitConsentText(review))
        })
      });
      const ownSpent=await recoverArenaV4OwnSpent({
        wallet:selected,providers,manifest,matchId:id,expectedActor:selectedActor,
        expectedRound:view.currentRound,decryptOwn,signal:op.signal
      });
      if(!isCurrent(selected,selectedActor,op.signal))return;
      // The private boolean is used only for this immediate, local display.
      status.textContent=ownSpent
        ?'Verified: your own GAMBIT activation is already spent for this match.'
        :'Verified: your own GAMBIT activation is still available for this match.';
      matchDetail.textContent='Private recovery completed. No transaction was sent. Refreshing the public match state is required before any later action.';
      clearSnapshot();
    }catch{
      if(isCurrent(selected,selectedActor,op.signal)){
        status.textContent='Private recovery did not complete. Check wallet consent, account/network and active-round state. No transaction was sent.';
        runButton.disabled=false;
      }
    }finally{
      inspectButton.disabled=!actor;
    }
  });
  overlay.addEventListener('keydown',event=>{
    if((event as KeyboardEvent).key==='Escape')close();
  });
  return;
}
