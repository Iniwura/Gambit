import './confidential-controls.css';
import {confidentialPlayerGuide,CONFIDENTIAL_BRIEF} from './confidential-player-guide.mjs';
import {startingSquadPlans} from '../squad.mjs';
import {BrowserProvider,JsonRpcProvider,formatEther,parseEther,Interface} from 'ethers';
import {discoverInjectedWallets} from '../chain/wallet-discovery.mjs';
import {createArenaV4SdkSession} from '../arena/v4-sdk-session';
import {createArenaV4PrivateDecryptor} from '../arena/v4-private-sdk-session';
import {recoverArenaV4OwnSpent} from '../arena/v4-private-spent-recovery.mjs';
import {authorizeReviewedArenaV4Permit,arenaV4PrivateActivationAvailable,arenaV4PermitConsentText} from '../arena/v4-private-approval.mjs';
import {arenaV4ReadOnlyWallet,readArenaV4SelectedAccount} from '../arena/v4-fhe-preparation.mjs';
import {readCorroboratedArenaV4,readCorroboratedNeutralBlacksite} from '../chain/public-state-corroboration.mjs';
import {prepareConfidentialAction} from './confidential-action-controller.mjs';
import {RESEARCH_DEBRIEF_PINS,RESEARCH_DEBRIEF_RPC} from './research-debrief.mjs';
import {createConfidentialExecution,reconcileConfidentialAction,reconcileConfidentialReplacement} from '../chain/confidential-execution.mjs';
import {createConfidentialBrowserJournal,createConfidentialBrowserLock} from '../chain/confidential-browser-journal.mjs';
import {arenaV4MatchLink,parseArenaV4MatchLink} from '../arena/v4-links.mjs';
import {arenaV4Journey} from '../arena/v4-journey.mjs';
import {neutralBlacksiteMissionLink,parseNeutralBlacksiteMissionLink} from '../blacksite/neutral-links.mjs';
import {neutralBlacksiteJourney} from '../blacksite/neutral-journey.mjs';
type Mode='arena'|'blacksite';
type Wallet={request:(args:{method:string,params?:unknown})=>Promise<unknown>,on?:(event:string,fn:()=>void)=>unknown,removeListener?:(event:string,fn:()=>void)=>unknown};
type Prepared=Awaited<ReturnType<typeof prepareConfidentialAction>>;
type ArenaView={currentRound:number,challenger:string,defender:string,status:string,cumulative:{challenger:number,defender:number},rounds:readonly {round:number,deadlineAt:number,challengerSealed:boolean,defenderSealed:boolean,finalized:boolean,score:{challenger:number,defender:number}|null}[]};
type MissionView={operative:string,status:string,deadlineAt:number,recoveryDeadlineAt:number,attemptsUsed:number,heat:number,score:number,history:readonly {attempt:number,route:string,exact:number,misplaced:number|null}[]};
type View=ArenaView|MissionView;
type PlayerGuide={heading:string,detail:string,next:{id:string,label:string,button:string}|null,deadline:{kind:string,at:number}|null,terminal:boolean};
const ACTIONS=['STRIKE','GUARD','FLANK'],ROLES=['Scout','Guardian','Striker'];
const activeABI=new Interface(['function activeMission(address) view returns(uint256)']);
/** Greybox candidate. Explicit build opt-in is necessary for wallet dispatch
 * while browser acceptance is pending. Preparation is always unsigned.
 */
const SIGNING_ENABLED=import.meta.env.VITE_GAMBIT_CONFIDENTIAL_WRITES==='true';
// A separate local research opt-in. The default release never signs permits.
const PRIVATE_RECOVERY_ENABLED=import.meta.env.VITE_GAMBIT_PRIVATE_RECOVERY==='true';
export function mountConfidentialControls(){
 mountArenaConfidentialLauncher();
 mountBlacksiteConfidentialLauncher();
 for(const mode of ['arena','blacksite'] as const)mount(mode);
}
function mountArenaConfidentialLauncher(){
 if(document.getElementById('gambit-arena-confidential-open'))return;
 const existing=document.getElementById('gambit-arena-hotseat-open') as HTMLButtonElement|null;
 if(!existing)return;
 const launch=document.createElement('button');
 launch.id='gambit-arena-confidential-open';
 launch.type='button';
 launch.textContent='ARENA · CONFIDENTIAL RESEARCH';
 launch.setAttribute('aria-haspopup','dialog');
 launch.setAttribute('aria-controls','gambit-arena-hotseat-confidential');
 launch.setAttribute('aria-expanded','false');
 const mobile=launch.cloneNode(true) as HTMLButtonElement;
 mobile.id='gambit-arena-confidential-mobile-open';
 mobile.textContent='ARENA · CONFIDENTIAL RESEARCH';
 const reveal=()=>{
  existing.click();
  launch.setAttribute('aria-expanded','true');mobile.setAttribute('aria-expanded','true');
  window.setTimeout(()=>{
   const panel=document.getElementById('gambit-arena-hotseat-confidential') as HTMLDetailsElement|null;
   if(!panel)return;
   panel.open=true;
   panel.scrollIntoView({block:'start',behavior:'smooth'});
   panel.querySelector<HTMLElement>('summary')?.focus();
  },0);
 };
 launch.addEventListener('click',reveal);
 mobile.addEventListener('click',reveal);
 document.body.append(launch);
 const overlay=document.getElementById('gambit-arena-hotseat-overlay');
 if(overlay)new MutationObserver(()=>{
  const expanded=String(!overlay.hidden);launch.setAttribute('aria-expanded',expanded);mobile.setAttribute('aria-expanded',expanded);
 }).observe(overlay,{attributes:true,attributeFilter:['hidden']});
 const anchor=document.getElementById('gambit-arena-hotseat-mobile-open') ??
   document.querySelector('#gambit-mobile-deck .gambit-mobile-head');
 anchor?.after(mobile);
}
function mountBlacksiteConfidentialLauncher(){
 if(document.getElementById('gambit-blacksite-confidential-open'))return;
 const existing=document.getElementById('gambit-blacksite-open') as HTMLButtonElement|null;
 if(!existing)return;
 const launch=document.createElement('button');
 launch.id='gambit-blacksite-confidential-open';
 launch.type='button';
 launch.textContent='BLACKSITE · CONFIDENTIAL RESEARCH';
 launch.setAttribute('aria-haspopup','dialog');
 launch.setAttribute('aria-controls','gambit-blacksite-confidential');
 launch.setAttribute('aria-expanded','false');
 const mobile=launch.cloneNode(true) as HTMLButtonElement;
 mobile.id='gambit-blacksite-confidential-mobile-open';
 mobile.textContent='BLACKSITE · CONFIDENTIAL RESEARCH';
 const reveal=()=>{
  existing.click();
  launch.setAttribute('aria-expanded','true');mobile.setAttribute('aria-expanded','true');
  window.setTimeout(()=>{
   const panel=document.getElementById('gambit-blacksite-confidential') as HTMLDetailsElement|null;
   if(!panel)return;
   panel.open=true;
   panel.scrollIntoView({block:'start',behavior:'smooth'});
   panel.querySelector<HTMLElement>('summary')?.focus();
  },0);
 };
 launch.addEventListener('click',reveal);
 mobile.addEventListener('click',reveal);
 document.body.append(launch);
 const overlay=document.getElementById('gambit-blacksite-overlay');
 if(overlay)new MutationObserver(()=>{
  const expanded=String(!overlay.hidden);launch.setAttribute('aria-expanded',expanded);mobile.setAttribute('aria-expanded',expanded);
 }).observe(overlay,{attributes:true,attributeFilter:['hidden']});
 const anchor=document.getElementById('gambit-blacksite-mobile-open') ??
   document.querySelector('#gambit-mobile-deck .gambit-mobile-head');
 anchor?.after(mobile);
}
function mount(mode:Mode){
 const prefix=mode==='arena'?'gambit-arena-hotseat':'gambit-blacksite',id=prefix+'-confidential';
 const parentOverlay=document.getElementById(prefix+'-overlay'),host=document.getElementById(prefix+'-dialog');
 if(!parentOverlay||!host||document.getElementById(id))return;
 const overlay:HTMLElement=parentOverlay;
 const panel=document.createElement('details');panel.id=id;
 const summary=document.createElement('summary');summary.textContent=mode==='arena'?'Arena V4 · Confidential match':'BLACKSITE · Confidential mission';
 panel.append(summary);
 const content=document.createElement('section');
 content.innerHTML=`
 <p>Sepolia research mode · ${SIGNING_ENABLED?'explicit wallet approval per action':'unsigned preparation only; signing awaits browser acceptance'}</p>
 <details data-field="brief"><summary>How to play</summary><p data-field="goal"></p><ul data-field="rules"></ul></details>
 <label>Browser wallet <select data-field="wallet"><option value="">Choose wallet</option></select></label>
 <button type="button" data-action="find">FIND WALLETS</button>
 <button type="button" data-action="connect">AUTHORIZE SELECTED WALLET</button>
 <button type="button" data-action="inspect">CHECK ACCOUNT</button>
 <p data-field="status" role="status" aria-live="polite">Choose a wallet to begin.</p>
 <label>${mode==='arena'?'Match':'Mission'} ID <input data-field="record" type="number" min="1" step="1" inputmode="numeric"></label>
 <button type="button" data-action="read">READ CURRENT STATE</button>
 <p class="gambit-public-note">Public matches and missions can be inspected without a wallet. Connect an invited participant only to play.</p>
 ${mode==='arena'||mode==='blacksite'?'<button type="button" data-action="share" hidden>COPY PUBLIC '+(mode==='arena'?'MATCH':'MISSION')+' LINK</button>':''}
 ${mode==='blacksite'?'<button type="button" data-action="recover-active">RECOVER ACTIVE MISSION</button>':'<label>Invited defender <input data-field="defender" autocomplete="off" spellcheck="false" maxlength="42"></label>'}
 <h3 data-field="heading"></h3><p data-field="guide"></p><p data-field="deadline" hidden></p>
 ${mode==='arena'||mode==='blacksite'?'<nav data-field="journey" aria-label="'+(mode==='arena'?'Arena V4 match':'BLACKSITE mission')+' journey"><ol></ol><p data-field="journey-status" role="status" aria-live="polite"></p></nav>':''}
 <p data-field="view" role="status" aria-live="polite"></p>
 <dl data-field="public-summary" class="gambit-public-summary" aria-label="Corroborated public game statistics" hidden></dl>
 <ol data-field="history" aria-label="Finalized public results"></ol>
 <button type="button" data-action="new-record" hidden>START ANOTHER ${mode==='arena'?'MATCH':'MISSION'}</button>
 <label>Maximum transaction fee (Sepolia ETH) <input data-field="budget" type="text" inputmode="decimal" value="0.005"></label>
 <label>Action <select data-field="action"></select></label>
 <div data-field="planner"></div>
 ${mode==='arena'?'<section data-field="private-recovery" hidden><p data-field="private-state"></p><button type="button" data-action="private-recover">RECOVER MY GAMBIT AVAILABILITY</button></section>':''}
 <button type="button" data-action="prepare">PREPARE EXACT TRANSACTION</button>
 <section data-field="review" hidden><h3>Transaction review</h3><p data-field="consent"></p>
 <button type="button" data-action="send">OPEN WALLET AND SUBMIT ONCE</button>
 <button type="button" data-action="discard">DISCARD REVIEW</button></section>
 <section><h3>Pending transaction recovery</h3><p data-field="pending" role="status"></p>
 <label>Transaction hash (if known) <input data-field="hash" autocomplete="off" spellcheck="false" maxlength="66"></label>
 <button type="button" data-action="reconcile">CHECK RECEIPT WITH TWO PROVIDERS</button>
 <button type="button" data-action="replacement">VERIFY A KNOWN REPLACEMENT HASH</button>
 <p>Only use replacement recovery for a different transaction already confirmed at the reserved nonce. This does not send or cancel a transaction.</p></section>`;
 panel.append(content);host.append(panel);
 function field<T extends HTMLElement>(name:string){const node=content.querySelector<T>('[data-field="'+name+'"]');if(!node)throw Error('Missing confidential field');return node;}
 function btn(name:string){return content.querySelector<HTMLButtonElement>('[data-action="'+name+'"]');}
 const walletSelect=field<HTMLSelectElement>('wallet'),record=field<HTMLInputElement>('record'),action=field<HTMLSelectElement>('action'),planner=field<HTMLElement>('planner'),review=field<HTMLElement>('review'),status=field<HTMLElement>('status'),pendingText=field<HTMLElement>('pending');
 field('goal').textContent=CONFIDENTIAL_BRIEF[mode].goal;
 field('rules').replaceChildren(...CONFIDENTIAL_BRIEF[mode].rules.map((rule:string)=>{const li=document.createElement('li');li.textContent=rule;return li;}));
 let discovery:ReturnType<typeof discoverInjectedWallets>|null=null,selected:Wallet|null=null,actor:string|null=null,provider:BrowserProvider|null=null,view:View|null=null,prepared:Prepared|null=null,sdk:Awaited<ReturnType<typeof createArenaV4SdkSession>>|null=null;
 let revision=0,busy=false,controller:AbortController|null=null,linkPrefillApplied=false;
 // Volatile private tactical state. Never included in view, journal or public history.
 let ownSpent:boolean|null=null;
 const journal=()=>createConfidentialBrowserJournal(window.localStorage);
 const lock=()=>createConfidentialBrowserLock(navigator.locks);
 function report(s:string){status.textContent=s;}
 function clearReview(){prepared=null;review.hidden=true;field('consent').textContent='';}
 function clearPlans(){planner.replaceChildren();}
 function clearPrivate(){ownSpent=null;const section=content.querySelector<HTMLElement>('[data-field="private-recovery"]');if(section){section.hidden=true;field('private-state').textContent='';}}
 function clearView(){clearPrivate();view=null;const share=btn('share');if(share)share.hidden=true;field('view').textContent='';field('public-summary').replaceChildren();field('public-summary').hidden=true;field('history').replaceChildren();const next=btn('new-record');if(next)next.hidden=true;renderActions();}
 function cancel(){
  revision++;controller?.abort();controller=null;busy=false;clearReview();clearPlans();
  provider?.destroy();provider=null;if(sdk){sdk.sdk.terminate();sdk.provider.destroy();}sdk=null;actor=null;clearView();
 }
 const changed=()=>{cancel();report('Account or network changed. Check the selected wallet again.');syncPending();};
 function detach(){for(const name of ['accountsChanged','chainChanged','disconnect'])selected?.removeListener?.(name,changed);selected=null;}
 function selectWallet(){
  detach();cancel();selected=discovery?.list().find(w=>w.id===walletSelect.value)?.provider??null;
  for(const name of ['accountsChanged','chainChanged','disconnect'])selected?.on?.(name,changed);
  report(selected?'Check the selected Sepolia account.':'Choose a wallet.');
 }
 function renderWallets(){
  const old=walletSelect.value;walletSelect.replaceChildren(new Option('Choose wallet',''));
  for(const w of discovery?.list()??[])walletSelect.append(new Option(w.label,w.id));
  if(Array.from(walletSelect.options).some(o=>o.value===old))walletSelect.value=old;
  else selectWallet();
 }
 function find(){if(!discovery){discovery=discoverInjectedWallets(window);discovery.subscribe(renderWallets);}discovery.refresh();renderWallets();}
 function syncPending(){
  try{const p=journal().read();pendingText.textContent=p?p.state+' · '+p.mode+' · '+p.action:'No pending transaction.';
   if(p?.transactionHash&&!field<HTMLInputElement>('hash').value)field<HTMLInputElement>('hash').value=p.transactionHash;
   const send=btn('send');if(send)send.disabled=!SIGNING_ENABLED||!!p;
  }catch{pendingText.textContent='Recovery storage is unavailable or invalid. Signing is blocked.';const send=btn('send');if(send)send.disabled=true;}
 }
  function renderJourney(){
   const journey=mode==='arena'
    ?arenaV4Journey(view,actor,!!record.value.trim())
    :neutralBlacksiteJourney(view,actor,!!record.value.trim());
   const nav=field<HTMLElement>('journey'),list=nav.querySelector('ol');
   if(!list)throw Error('Missing Arena journey list');
   list.replaceChildren(...journey.steps.map(step=>{
    const item=document.createElement('li');item.dataset.state=step.state;item.textContent=step.label;return item;
   }));
   list.hidden=journey.state==='SPECTATE';
   field('journey-status').textContent=journey.title+' · '+journey.detail;
   nav.dataset.state=journey.state;
  }
  function renderActions(){
  const guide=confidentialPlayerGuide(mode,actor,view,!!record.value.trim()) as PlayerGuide;
  field('heading').textContent=guide.heading;field('guide').textContent=guide.detail;
  const deadline=field<HTMLElement>('deadline');deadline.hidden=!guide.deadline;
  deadline.textContent=guide.deadline?guide.deadline.kind+': '+new Date(guide.deadline.at*1000).toLocaleString():'';
  action.replaceChildren(guide.next?new Option(guide.next.label,guide.next.id):new Option('No available action',''));
  const prepare=btn('prepare');if(prepare){prepare.disabled=!guide.next;prepare.textContent=guide.next?guide.next.button:'No action available';}
  renderPlanner();
   renderJourney();
 }
 function selector(label:string,values:string[],name:string,value=0){
  const l=document.createElement('label');l.textContent=label+' ';
  const s=document.createElement('select');s.dataset.order=name;values.forEach((v,i)=>s.append(new Option(v,String(i))));s.value=String(value);l.append(s);planner.append(l);
 }
 function renderPlanner(){
  clearPlans();
  if(action.value==='SEAL_ROUND'){
   const defaults=startingSquadPlans();
   for(let i=0;i<3;i++){const p=defaults[i];selector(ROLES[i]+' opening',ACTIONS,'base'+i,p.base);selector(ROLES[i]+' if rival opens with',ACTIONS,'trigger'+i,p.trigger);selector(ROLES[i]+' respond with',ACTIONS,'response'+i,p.response);}
   selector('Formation',['HOLD','PIVOT','FEINT'],'formation');selector('GAMBIT request',arenaV4PrivateActivationAvailable(ownSpent)?['None','Sector 1','Sector 2','Sector 3']:['None'],'stake');
  }else if(action.value==='SUBMIT_ATTEMPT'){
   for(let i=0;i<5;i++)selector('Glyph '+(i+1),['0','1','2','3'],'glyph'+i);
   selector('Approach',['STEALTH · exact only · 0 heat','PROBE · exact + misplaced · +1 heat','BREACH · opens on 5 exact · +2 heat'],'route',1);
  }
   if((mode==='arena'||mode==='blacksite')&&!linkPrefillApplied){
   linkPrefillApplied=true;
   try{
    const linked=mode==='arena'?parseArenaV4MatchLink(window.location.href):parseNeutralBlacksiteMissionLink(window.location.href);
    if(linked!==null){record.value=linked.toString();report('Public '+(mode==='arena'?'Arena match':'BLACKSITE mission')+' link loaded. Read the current state before planning.');}
   }catch{report('Public '+(mode==='arena'?'Arena match':'BLACKSITE mission')+' link rejected. Enter an ID manually.');}
  }
  if(mode==='arena'){
   const section=field<HTMLElement>('private-recovery');section.hidden=action.value!=='SEAL_ROUND';
   field('private-state').textContent=ownSpent===true?'Your GAMBIT activation has been spent.':ownSpent===false?'Your GAMBIT activation is available in this round.':PRIVATE_RECOVERY_ENABLED?'Your activation availability is unknown. Recover it privately, or continue without activation.':'Private activation recovery awaits research-build acceptance. Ordinary encrypted orders remain available.';
   const recover=btn('private-recover');if(recover)recover.disabled=!PRIVATE_RECOVERY_ENABLED;
  }
 }
 function order(){
  const read=(name:string)=>Number(planner.querySelector<HTMLSelectElement>('[data-order="'+name+'"]')?.value);
  if(action.value==='SEAL_ROUND')return {plans:ROLES.map((_,i)=>({base:read('base'+i),trigger:read('trigger'+i),response:read('response'+i)})),formation:read('formation'),stakeSector:read('stake')===0?null:read('stake')-1};
  if(action.value==='SUBMIT_ATTEMPT')return {guess:Array.from({length:5},(_,i)=>read('glyph'+i)),route:['STEALTH','PROBE','BREACH'][read('route')]};
  return undefined;
 }
 async function run(work:(signal:AbortSignal,epoch:number)=>Promise<void>){
  if(busy||overlay.hidden||!panel.open)return;busy=true;controller=new AbortController();const epoch=revision,signal=controller.signal;
  try{await work(signal,epoch);}
  catch{if(epoch===revision&&!signal.aborted)report('Action could not be verified. Check wallet, network, current state and fee. Inspect pending recovery before retrying.');}
  finally{if(epoch===revision){busy=false;controller=null;syncPending();}}
 }
 const current=(epoch:number,signal:AbortSignal)=>epoch===revision&&!signal.aborted&&!overlay.hidden&&panel.open;
 async function inspect(signal:AbortSignal,epoch:number){
  if(!selected)throw Error('Choose wallet');const a=await readArenaV4SelectedAccount(selected,signal);
  if(!current(epoch,signal))return;
  provider?.destroy();if(sdk){sdk.sdk.terminate();sdk.provider.destroy();}provider=new BrowserProvider(arenaV4ReadOnlyWallet(selected) as any);actor=a;sdk=null;clearReview();clearView();report('Sepolia account: '+a);
 }
 async function readState(signal:AbortSignal,epoch:number){
  const n=Number(record.value);
  clearReview();clearView();
  if(!Number.isSafeInteger(n)||n<=0){report('Enter a valid positive '+(mode==='arena'?'match':'mission')+' ID.');return;}
  report('Checking public state through two independent Sepolia providers…');
  const readers=RESEARCH_DEBRIEF_RPC.map(url=>new JsonRpcProvider(url));
  let fresh:View;
  try{fresh=(mode==='arena'?await readCorroboratedArenaV4(readers,RESEARCH_DEBRIEF_PINS.arena,n,{signal}):await readCorroboratedNeutralBlacksite(readers,RESEARCH_DEBRIEF_PINS.blacksite,n,{signal})) as View;
  }finally{readers.forEach(reader=>reader.destroy());}
  if(!current(epoch,signal))return;
  view=fresh;clearReview();renderActions();
  // Only the two-provider public reader can populate this summary. No private
  // handles, guessed tactics, or wallet connection are needed for spectating.
  const stats='currentRound' in fresh?[
   ['Round',fresh.currentRound+' / 5'],
   ['Finalized',fresh.rounds.filter(r=>r.finalized).length+' / 5'],
   ['Challenger pressure',String(fresh.cumulative.challenger)],
   ['Defender pressure',String(fresh.cumulative.defender)]
  ]:[
   ['Finalized attempts',fresh.attemptsUsed+' / 4'],
   ['Heat',fresh.heat+' / 8'],
   ['Public score',String(fresh.score)],
   ['Mission status',fresh.status.replaceAll('_',' ')]
  ];
  const publicSummary=field<HTMLElement>('public-summary');
  publicSummary.replaceChildren(...stats.map(([label,value])=>{
   const card=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');
   term.textContent=label;detail.textContent=value;card.append(term,detail);return card;
  }));
  publicSummary.hidden=false;
  report(actor?'Public state corroborated by two providers.':'Public state corroborated by two providers. No wallet connected.');
  const share=btn('share');if(share)share.hidden=false;
  field('view').textContent='currentRound' in fresh?'Round '+fresh.currentRound+' / 5 · '+fresh.status+' · '+fresh.cumulative.challenger+' : '+fresh.cumulative.defender:fresh.status+' · '+fresh.attemptsUsed+' / 4 attempts · heat '+fresh.heat+' · score '+fresh.score;
  const rows='currentRound' in fresh?fresh.rounds.filter(r=>r.finalized&&r.score).map(r=>'Round '+r.round+' · '+r.score!.challenger+' : '+r.score!.defender):fresh.history.map(r=>'Attempt '+r.attempt+' · '+r.route+' · '+r.exact+' exact'+(r.misplaced===null?'':' · '+r.misplaced+' misplaced'));
  field('history').replaceChildren(...rows.map(text=>{const li=document.createElement('li');li.textContent=text;return li;}));
  const next=btn('new-record');if(next)next.hidden=!['COMPLETE','ABANDONED_UNSCORED','TECHNICAL_ABORT_UNSCORED','BREACHED','LOCKED','EXPIRED','TECHNICAL_ABORT'].includes(fresh.status);
 }
 walletSelect.addEventListener('change',selectWallet);
 action.addEventListener('change',()=>{clearReview();renderPlanner();});
 record.addEventListener('input',()=>{clearReview();clearView();});
 content.addEventListener('input',e=>{if(e.target!==record&&e.target!==walletSelect){const hadReview=!!prepared;clearReview();if(hadReview)renderActions();}});
 // Inputs edited while encryption or preparation runs invalidate the result.
 content.addEventListener('input',()=>{if(busy){revision++;controller?.abort();controller=null;busy=false;clearReview();}});
 action.addEventListener('change',()=>{if(busy){revision++;controller?.abort();controller=null;busy=false;clearReview();}});
 btn('find')?.addEventListener('click',find);
 btn('connect')?.addEventListener('click',()=>void run(async(signal,epoch)=>{if(!selected)throw Error('Choose wallet');await selected.request({method:'eth_requestAccounts'});if(current(epoch,signal))await inspect(signal,epoch);}));
 btn('inspect')?.addEventListener('click',()=>void run(inspect));
 btn('read')?.addEventListener('click',()=>void run(readState));
 btn('share')?.addEventListener('click',async()=>{if(!view)return;const id=Number(record.value);if(!Number.isSafeInteger(id)||id<=0)return;const link=mode==='arena'?arenaV4MatchLink(window.location.href,BigInt(id)):neutralBlacksiteMissionLink(window.location.href,BigInt(id));try{await navigator.clipboard.writeText(link);report('Public '+(mode==='arena'?'Arena match':'BLACKSITE mission')+' link copied. It contains only the '+(mode==='arena'?'match':'mission')+' ID.');}catch{record.focus();record.select();report('Copy this public '+(mode==='arena'?'Arena match':'BLACKSITE mission')+' link manually: '+link);}});
 btn('new-record')?.addEventListener('click',()=>{if(busy)return;record.value='';try{const url=new URL(window.location.href);url.searchParams.delete(mode==='arena'?'arena':'mission');window.history.replaceState(null,'',url.toString());}catch{/* browser history is optional */}clearReview();clearView();report('Choose a new action. The previous finalized record remains onchain.');});
 btn('recover-active')?.addEventListener('click',()=>void run(async(signal,epoch)=>{
  if(!provider||!actor)throw Error('Check account');const data=activeABI.encodeFunctionData('activeMission',[actor]),raw=await provider.call({to:RESEARCH_DEBRIEF_PINS.blacksite.address,data});
  const n=activeABI.decodeFunctionResult('activeMission',raw)[0];if(!current(epoch,signal))return;
  if(n===0n){record.value='';clearView();report('No active mission.');return;}record.value=String(n);await readState(signal,epoch);
 }));
 btn('private-recover')?.addEventListener('click',()=>void run(async(signal,epoch)=>{
  if(!PRIVATE_RECOVERY_ENABLED||mode!=='arena'||!selected||!actor||!view||
    !('currentRound' in view)||action.value!=='SEAL_ROUND'||journal().read())throw Error('Private recovery unavailable');
  const chosenWallet=selected,chosenActor=actor,n=Number(record.value),round=view.currentRound;
  if(!Number.isSafeInteger(n)||n<=0)throw Error('Record ID');
  clearReview();ownSpent=null;renderActions();
  const valid=()=>current(epoch,signal)&&selected===chosenWallet&&actor===chosenActor&&
    Number(record.value)===n&&!!view&&'currentRound' in view&&view.currentRound===round&&action.value==='SEAL_ROUND'&&!journal().read();
  const readers=RESEARCH_DEBRIEF_RPC.map(url=>new JsonRpcProvider(url));
  try{
   const decryptOwn=createArenaV4PrivateDecryptor({wallet:chosenWallet,expectedActor:chosenActor,
    contract:RESEARCH_DEBRIEF_PINS.arena.address,signal,authorizePermit:review=>authorizeReviewedArenaV4Permit({
     wallet:chosenWallet,review,expectedActor:chosenActor,expectedContract:RESEARCH_DEBRIEF_PINS.arena.address,
     signal,isCurrent:valid,confirmReview:()=>window.confirm(arenaV4PermitConsentText(review))
    })});
   report('Checking private recovery eligibility. No transaction will be sent.');
   const spent=await recoverArenaV4OwnSpent({wallet:chosenWallet,providers:readers,manifest:RESEARCH_DEBRIEF_PINS.arena,matchId:n,expectedActor:chosenActor,expectedRound:round,decryptOwn,signal});
   if(!valid())return;
   ownSpent=spent;renderActions();report('Private recovery complete for the current round.');
  }finally{readers.forEach(reader=>reader.destroy());}
 }));
 btn('prepare')?.addEventListener('click',()=>void run(async(signal,epoch)=>{
  if(!selected||!actor||!provider||!action.value||journal().read())throw Error('Check account and pending state');
  clearReview();const chosen=action.value,plan=order(),step=view?('currentRound' in view?view.currentRound:view.attemptsUsed+1):undefined;
  if(chosen==='SEAL_ROUND'&&plan&&'stakeSector' in plan&&plan.stakeSector!==null&&!arenaV4PrivateActivationAvailable(ownSpent))throw Error('Activation availability not recovered');
  const args={mode,action:chosen,wallet:selected,provider,expectedActor:actor,signal,maximumFeeWei:parseEther(field<HTMLInputElement>('budget').value).toString(),id:view?Number(record.value):undefined,step,order:plan,defender:mode==='arena'?field<HTMLInputElement>('defender').value:undefined};
  report('Preparing exact transaction. Encryption can take time.');
  if(['SEAL_ROUND','FINALIZE_ROUND','SUBMIT_ATTEMPT','FINALIZE_ATTEMPT'].includes(chosen)&&!sdk){
   const session=await createArenaV4SdkSession(selected,signal);
   if(!current(epoch,signal)){session.provider.destroy();return;}
   sdk=session;
  }
  const publicReaders=RESEARCH_DEBRIEF_RPC.map(url=>new JsonRpcProvider(url));
  let p:Prepared;
  try{p=await prepareConfidentialAction({...args,publicProviders:publicReaders,sdk:sdk?.sdk});
  }finally{publicReaders.forEach(reader=>reader.destroy());}
  if(!current(epoch,signal))return;
  clearPlans();prepared=p;review.hidden=false;
  const prepareButton=btn('prepare');if(prepareButton)prepareButton.disabled=true;
  field('consent').textContent=p.intent.consentText+' Quoted maximum fee: '+formatEther(BigInt(p.intent.fee.gasLimit)*BigInt(p.intent.fee.maxFeePerGasWei))+' ETH.';
  report(SIGNING_ENABLED?'Review the exact action before opening your wallet.':'Unsigned preparation succeeded. Signing is disabled in this build.');
 }));
 btn('discard')?.addEventListener('click',()=>{clearReview();renderActions();report('Review discarded.');});
 btn('send')?.addEventListener('click',()=>void run(async(signal,epoch)=>{
  if(!SIGNING_ENABLED||!prepared||!selected||!provider)throw Error('No reviewed transaction');
  const p=prepared;clearReview();clearPrivate();const execution=createConfidentialExecution({mode,wallet:selected,provider,journal:journal(),lock:lock()});
  const result=await execution.submit({intent:p.intent,payload:p.payload,approval:p.intent.id,signal});
  if(!current(epoch,signal))return;
  if(result&&'transactionHash' in result&&typeof result.transactionHash==='string')field<HTMLInputElement>('hash').value=result.transactionHash;
  report(result?.state==='HASH_RECEIVED'?'Transaction submitted. Verify its receipt before another action.':result?.state==='USER_REJECTED'?'Wallet rejected the request. No transaction was sent; prepare again when ready.':'Wallet outcome uncertain. Do not repeat; recover the transaction hash.');
 }));
 function reconcile(replacement:boolean){void run(async(signal,epoch)=>{
  const j=journal(),exclusive=lock();const hash=field<HTMLInputElement>('hash').value.trim();
  await exclusive(async()=>{
   const p=j.read();if(!p)throw Error('No pending transaction');const readers=RESEARCH_DEBRIEF_RPC.map(url=>new JsonRpcProvider(url));
   try{
    const results=await Promise.all(readers.map(reader=>replacement?reconcileConfidentialReplacement(reader,p,hash,{signal}):reconcileConfidentialAction(reader,p,hash,{signal})));
    if(!current(epoch,signal))return;
    if(results.some(r=>r.state==='UNCONFIRMED')){report('Receipt is not confirmed by both providers. No new action allowed.');return;}
    if(JSON.stringify(results[0])!==JSON.stringify(results[1]))throw Error('Provider disagreement');
     const verified=results[0];if(replacement)j.clearReplacement(verified);else j.clearReconciled(verified);
     let refreshed=false;
     if(p.mode===mode){if('id' in verified&&verified.id)record.value=String(verified.id);clearReview();clearView();if('id' in verified&&verified.id){try{await readState(signal,epoch);refreshed=true;}catch{renderJourney();}}}
     if(refreshed)renderJourney();
     report(verified.state==='CONFIRMED_SAME_INTENT_REPLACEMENT'?'Both providers confirmed the same reviewed action through a wallet speed-up. Read current state before another action.':verified.state==='CONFIRMED_SAME_INTENT_REPLACEMENT_REVERTED'?'Both providers confirmed the reviewed speed-up reverted. Read current state before another action.':verified.state==='CONFIRMED_REPLACEMENT'?'Both providers confirmed a different transaction consumed the reserved nonce. Read current game state before another action.':verified.state==='CONFIRMED_REVERTED'?'Both providers confirmed the transaction reverted. Read current state before another action.':'Both providers reconciled the receipt. Read current state before another action.');
   }finally{readers.forEach(reader=>reader.destroy());}
  });
 });}
 btn('reconcile')?.addEventListener('click',()=>reconcile(false));
 btn('replacement')?.addEventListener('click',()=>reconcile(true));
 function close(){detach();discovery?.close();discovery=null;cancel();walletSelect.replaceChildren(new Option('Choose wallet',''));record.value='';if(mode==='arena')field<HTMLInputElement>('defender').value='';field<HTMLInputElement>('hash').value='';panel.open=false;report('Choose a wallet to begin.');}
 new MutationObserver(()=>{if(overlay.hidden)close();}).observe(overlay,{attributes:true,attributeFilter:['hidden']});
 panel.addEventListener('toggle',()=>{if(panel.open){syncPending();renderActions();}else if(!overlay.hidden){clearReview();clearPlans();clearPrivate();revision++;controller?.abort();controller=null;busy=false;}});
 renderActions();syncPending();
}
