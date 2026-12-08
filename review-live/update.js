/* GAMBIT standalone V7 review overlay V8. No runtime, scoring, or asset modifications. */
(()=>{
'use strict';
const overlay=document.getElementById('planningoverlay');
const planner=document.getElementById('planner');
const orders=document.getElementById('orders');
if(!overlay||!planner||!orders)return;
// V7 sets #shell.inert while planning. Move its dialog out of that subtree.
document.body.appendChild(overlay);
const style=document.createElement('style');
style.textContent=`
/* Explicitly override all older two-column and responsive arena rules. */
body[data-screen=arena] #shell{width:100%;height:100dvh;min-height:0;overflow:hidden}
body[data-screen=arena] #main{display:flex!important;flex:1 1 0!important;flex-direction:column!important;grid-template-columns:none!important;min-width:0!important;width:100%!important;min-height:0!important;gap:0!important;padding:0!important;overflow:hidden}
body[data-screen=arena] #hubpanel{display:none!important}
body[data-screen=arena] #stage{display:block!important;flex:1 1 0!important;align-self:stretch!important;max-width:none!important;width:100%!important;height:auto!important;min-height:0!important;grid-column:1/-1!important;border:0!important}
body[data-screen=arena] #view{position:absolute!important;inset:0!important;width:100%!important;height:100%!important}
body[data-screen=arena] #view canvas{width:100%!important;height:100%!important}
body[data-screen=arena] .stagebottom{top:12px;left:50%;right:auto;bottom:auto}
body[data-screen=arena] .planningoverlay{background:radial-gradient(ellipse at center,#080e1655,#02060bc9);padding:16px;align-items:center}
body[data-screen=arena] #planningoverlay #planner{width:min(1140px,96vw);max-height:calc(100dvh - 32px);padding:0;gap:0;border:1px solid #a27d46;border-top:3px solid #f3c271;border-radius:0;overflow:auto;background:linear-gradient(140deg,#1d2a36f9,#0b111bf9 65%);box-shadow:0 24px 90px #000d;scrollbar-color:#5e5546 #131c25}
#planner .paneltitle{margin:0;padding:17px 24px 12px;border-bottom:1px solid #58606a;position:relative;background:linear-gradient(90deg,#9a6a252c,transparent 60%)}
#planner .paneltitle h2{font-size:clamp(23px,3vw,34px);line-height:1.1;font-weight:900;letter-spacing:.06em}
#planner .paneltitle .eyebrow{color:#ffd18a;font-size:12px;letter-spacing:.15em}
#planner .paneltitle #planstate{border:1px solid #9c7d4b;padding:7px 10px;color:#f7c777;font-size:11px}
#planner .instructions{margin:0;padding:12px 24px;color:#cbd6df;font-size:14px}
#planner #previousround:not([hidden]){margin:0 24px 10px;padding:8px 12px;border-left:3px solid #dca851;background:#17242f;color:#d7e2e9}
#planner .formationpanel{order:2;margin:0 24px 10px;padding:0 0 10px;border-bottom:1px solid #56616a;border-top:0}
#planner .formationpanel .sectionlabel{font-size:12px;letter-spacing:.12em;color:#f0c67e}
#planner .formationpanel .sectionlabel span{font-size:12px;color:#c0ccd7;letter-spacing:0}
#planner .formations button{display:flex;min-height:48px;flex-direction:row;align-items:center;justify-content:center;gap:12px;position:relative;border:1px solid #53626e;border-radius:0;background:linear-gradient(#25323e,#121c25);font-weight:800;font-size:15px;text-transform:uppercase;letter-spacing:.06em}
#planner .formations button.selected{border:1px solid #ffd18b;color:#fff0cb;background:linear-gradient(#75542e,#352817);box-shadow:inset 0 0 16px #f7bc4830}
#planner #orders{order:3;display:grid;gap:8px;padding:0 24px 12px}
#planner .ordercard{display:grid;grid-template-columns:minmax(175px,20%) minmax(0,1fr);gap:12px;align-items:center;padding:9px 12px;margin:0;border-radius:0;border-top:1px solid #53616d;border-bottom:1px solid #34434f;background:linear-gradient(110deg,#273745,#141e28 58%);box-shadow:none}
#planner .orderhead{display:grid;grid-template-columns:64px minmax(0,1fr);gap:6px 8px;align-items:center;margin:0}
#planner .orderportrait{width:64px;height:64px;grid-row:span 2;object-fit:cover;border:1px solid #667482}
#planner .orderhead b{font-size:15px;white-space:normal;line-height:1.1}
#planner .orderhead small{font-size:12px}
#planner .orderhead .lane{justify-self:start;margin:0;padding:2px 6px;font-size:10px}
#planner .orderfields{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
#planner .movefield{display:block;min-width:0}
#planner .movecaption{display:block;color:#d8e1e9;font-size:11px;text-transform:uppercase;font-weight:800;letter-spacing:.06em;margin:0 0 5px}
#planner .orderfields select{display:none!important}
#planner .movechoices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px}
#planner .movetile{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:0;min-height:52px;padding:5px 2px;border:1px solid #4e5a65;background:#0c151f;color:#b9c5cf;border-radius:0;position:relative;font-size:10px;font-weight:800;transition:background .12s,border-color .12s}
#planner .movetile svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#planner .movetile[data-move=Strike]{--action:#ef837f}
#planner .movetile[data-move=Guard]{--action:#ffd085}
#planner .movetile[data-move=Flank]{--action:#70d9ee}
#planner .movetile[aria-pressed=true]{color:var(--action);border-color:var(--action);background:#24333e;box-shadow:inset 0 -3px var(--action)}
#planner .movetile:hover:not(:disabled){background:#354350;border-color:#dbe6ee}
#planner .movetile:focus-visible{outline:2px solid white;outline-offset:2px;z-index:1}
#planner .lock{order:4;margin:0 24px;min-height:52px;font-size:15px;font-weight:900;letter-spacing:.08em;border-radius:0;background:linear-gradient(#ad7936,#795126 52%,#3b2a1b);color:#fff4dc}
#planner #planmessage{order:5;padding:10px 24px;font-size:11px;color:#afc0cf;text-align:center}
#planner .paneltitle,#planner .instructions,#planner #previousround{order:1}
#planner .paneltitle #hideplan{font-size:20px}
#planner #hideplan:focus-visible{outline:2px solid white}
@media(max-width:850px){body[data-screen=arena] #planningoverlay #planner{width:100%;max-height:calc(100dvh - 16px)}body[data-screen=arena] .planningoverlay{padding:8px}#planner .paneltitle{padding:12px 14px}#planner .instructions{padding:8px 14px}#planner .formationpanel{margin:0 14px 8px}#planner #orders{padding:0 14px 10px}#planner .ordercard{grid-template-columns:1fr;gap:8px}#planner .orderhead{display:flex;align-items:center;gap:8px}#planner .orderportrait{width:38px;height:38px}#planner .orderhead .lane{margin-left:auto}#planner .lock{margin:0 14px}#planner .movetile{min-height:46px}#planner .movetile svg{width:18px;height:18px}#planner .movecaption{font-size:10px}body[data-screen=arena] .stagebottom{top:64px}}
@media(max-width:390px){#planner .orderfields{gap:4px}#planner .movechoices{gap:2px}#planner .movetile{font-size:9px;min-height:46px}#planner .movecaption{font-size:9px}#planner .formationpanel .sectionlabel span{font-size:10px}}
@media(prefers-reduced-motion:reduce){#planner .movetile{transition:none}}
`;
document.head.appendChild(style);
const icons={
Strike:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 15-15M3 13l10-10M11 21l10-10"/></svg>',
Guard:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 6v6c0 5-5 8-9 10-4-2-9-5-9-10V6Z"/><path d="m8 12 3 3 5-6"/></svg>',
Flank:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h4a6 6 0 0 0 6-6V7m-5 5 5-5 5 5M13 7V3"/></svg>'
};
function enhance(){
 for(const select of orders.querySelectorAll('select')){
  let field=select.parentElement;
  if(field.querySelector('.movechoices'))continue;
  // Direct action buttons must not be nested in an HTML label.
  if(field.tagName==='LABEL'){const wrapper=document.createElement('div');while(field.firstChild)wrapper.appendChild(field.firstChild);field.replaceWith(wrapper);field=wrapper;}
  field.classList.add('movefield');
  const caption=document.createElement('span');
  caption.className='movecaption';
  caption.textContent=field.firstChild.textContent;
  field.firstChild.remove();
  field.insertBefore(caption,select);
  select.tabIndex=-1;
  const group=document.createElement('div');
  group.className='movechoices';group.setAttribute('role','group');group.setAttribute('aria-label',select.getAttribute('aria-label'));
  function sync(){for(const b of group.children){b.setAttribute('aria-pressed',String(b.dataset.move===select.value));b.disabled=select.disabled;}}
  for(const option of select.options){
   const b=document.createElement('button');b.type='button';b.className='movetile';b.dataset.move=option.value;
   b.innerHTML=icons[option.value]+'<span>'+option.textContent+'</span>';
   b.setAttribute('aria-label',select.getAttribute('aria-label')+': '+option.textContent);
   b.addEventListener('click',()=>{select.value=b.dataset.move;select.dispatchEvent(new Event('change',{bubbles:true}));sync();});
   group.appendChild(b);
  }
  select.addEventListener('change',sync);field.appendChild(group);sync();
 }
}
new MutationObserver(enhance).observe(orders,{childList:true,subtree:true});
new MutationObserver(()=>{if(!overlay.hidden){enhance();requestAnimationFrame(()=>{if(!overlay.hidden)orders.querySelector('.movetile:not(:disabled)')?.focus({preventScroll:true});});}}).observe(overlay,{attributes:true,attributeFilter:['hidden']});
const title=document.getElementById('plantitle');title.textContent='ISSUE SEALED ORDERS';
planner.querySelector('.instructions').textContent='Set your formation. For each fighter, choose an opening move and a conditional response.';
document.getElementById('hideplan').setAttribute('title','View arena without committing');
document.getElementById('hideplan').setAttribute('aria-label','View arena without committing');
document.getElementById('planmessage').textContent='Local practice · no wallet required';
enhance();
const status=document.getElementById('status');if(status){const badge=document.createElement('span');badge.textContent=' · REVIEW V14';status.after(badge);}
window.addEventListener('resize',()=>{},{passive:true});
})();

/* V9: arena presentation and round feedback. Existing rules remain authoritative. */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const stage=$('stage'),planner=$('planner'),overlay=$('planningoverlay'),cue=$('roundcue');
if(!stage||!planner||!overlay||!cue)return;
const css=document.createElement('style');
css.textContent=`
body[data-screen=arena] #main{position:relative!important;display:flex!important;flex:1 1 0!important;width:100%!important;max-width:none!important;min-height:0!important}
body[data-screen=arena] #stage{width:100%!important;max-width:none!important;min-width:0!important;flex:1 1 0!important}
body[data-screen=arena] #stagehead{max-width:none}
body[data-screen=arena] .stagebadge{margin-right:54px}
#arena-fullscreen{display:none;position:absolute;right:18px;top:14px;z-index:8;width:42px;height:42px;border:1px solid #8795a0;background:#111c28e8;color:#f7d39a;align-items:center;justify-content:center;border-radius:3px;cursor:pointer}
body[data-screen=arena] #arena-fullscreen{display:flex}
#arena-fullscreen svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}
#arena-fullscreen:focus-visible{outline:2px solid #fff;outline-offset:3px}
body[data-screen=arena] #scoreboard{background:linear-gradient(90deg,#152c39f5,#101a24f5 42%,#101a24f5 58%,#2e233ff5);border:1px solid #7b8790;border-bottom:2px solid #b88b46;box-shadow:0 8px 30px #0007;padding:10px 20px}
body[data-screen=arena] #scoreboard .team b{font-size:clamp(29px,3vw,42px);font-variant-numeric:tabular-nums}
body[data-screen=arena] .roundcue{width:min(760px,92%);padding:14px 20px;background:linear-gradient(100deg,#102433f5,#0a121bf8 48%,#20182df5);border:1px solid #7c8b97;border-top:3px solid #e5b96f;box-shadow:0 12px 40px #0009}
#roundcue #cuetag{font-size:11px;letter-spacing:.17em}
#roundcue #cuetitle{font-size:clamp(23px,3vw,38px);line-height:1.1;text-transform:uppercase;font-weight:900}
#roundcue #cuedetail{font-size:14px;color:#dde7ee}
#roundcue .lanetrack{gap:5px}
#roundcue .lanetrack span{min-height:32px;display:grid;place-items:center;background:#101c27;font-size:12px}
#roundcue .lanetrack span[data-outcome="1"]{background:#153a48;color:#8ae6f5;border-color:#5fbed5}
#roundcue .lanetrack span[data-outcome="2"]{background:#36254c;color:#e0c7ff;border-color:#aa89dd}
#roundcue .lanetrack span[data-outcome="0"]{background:#302c22;color:#f1d5a0;border-color:#b7a173}
#roundcue[data-stage="summary"]{border-top-color:#ffd38b}
#roundcue[data-stage="summary"] #cuetitle{font-size:clamp(34px,5vw,58px);color:#ffe1a7}
#planner #round-review{order:1;display:flex;flex-wrap:wrap;gap:6px;margin:0 24px 10px;padding:9px 12px;background:#101c27;border:1px solid #53616d}
#planner #round-review[hidden]{display:none!important}
#round-review .recapheading{flex:1 0 100%;font-weight:800;font-size:11px;color:#f4cb87;letter-spacing:.1em}
#round-review .recaplane{flex:1 1 90px;padding:6px 8px;text-align:center;border:1px solid #596775;background:#0e1720;font-size:11px;font-weight:800}
#round-review .recaplane[data-outcome="1"]{color:#8ae6f5;border-color:#5fbed5}
#round-review .recaplane[data-outcome="2"]{color:#e0c7ff;border-color:#aa89dd}
#round-review .recaplane[data-outcome="0"]{color:#f1d5a0;border-color:#b7a173}
#planner .movefield{min-width:0}
#planner .movetile{min-height:50px}
#planner .orderhead{grid-template-columns:58px minmax(0,1fr)}
#planner .orderhead .orderportrait{width:58px;height:58px;grid-row:1/3}
#planner .orderhead .roleidentity{grid-column:2}
#planner .orderhead .lane{grid-column:2;grid-row:2}
#planner .formationpanel .formations button{letter-spacing:.08em}
#planner .lock{box-shadow:inset 0 1px #efc98a80,0 3px 14px #0004}
@media(max-width:850px){#planner #round-review{margin:0 14px 8px}#planner .orderhead .orderportrait{width:38px;height:38px}#arena-fullscreen{top:8px;right:10px;width:36px;height:36px}body[data-screen=arena] .stagebadge{margin-right:42px}#roundcue .lanetrack span{font-size:10px}}
@media(max-height:760px) and (min-width:851px){#planner .movetile{min-height:42px}#planner .ordercard{padding:6px 9px}#planner .orderhead .orderportrait{width:46px;height:46px}#planner .paneltitle{padding:10px 20px}#planner .instructions{padding:8px 24px}}
`;
document.head.appendChild(css);
const fs=document.createElement('button');fs.type='button';fs.id='arena-fullscreen';fs.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6"/></svg>';
const syncFS=()=>{const full=!!document.fullscreenElement;fs.title=full?'Exit fullscreen':'Enter fullscreen';fs.setAttribute('aria-label',fs.title);fs.setAttribute('aria-pressed',String(full));};
syncFS();
if(document.fullscreenEnabled){stage.append(fs);fs.addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch(e){fs.title='Fullscreen unavailable in this browser';}syncFS();});document.addEventListener('fullscreenchange',syncFS);}
const review=document.createElement('div');review.id='round-review';review.hidden=true;review.setAttribute('aria-label','Previous round lane outcomes');planner.insertBefore(review,$('orders'));
const tracker=$('lanetrack');
let prior=[];
function readTrack(){return [...tracker.querySelectorAll('[data-outcome]')].map(n=>({text:n.textContent,outcome:n.dataset.outcome}));}
function showRecap(){const hasPrevious=!$('previousround').hidden;review.replaceChildren();review.hidden=!hasPrevious||prior.length!==3;if(review.hidden)return;const heading=document.createElement('div');heading.className='recapheading';heading.textContent='PREVIOUS ROUND / LANE OUTCOMES';review.append(heading);for(const l of prior){const node=document.createElement('div');node.className='recaplane';node.dataset.outcome=l.outcome;node.textContent=l.text;review.append(node);}}
new MutationObserver(()=>{const tag=$('cuetag').textContent;cue.dataset.stage=tag.includes('COMPLETE')?'summary':'exchange';if(cue.dataset.stage==='summary'){const lanes=readTrack();if(lanes.length===3)prior=lanes;}}).observe(cue,{subtree:true,childList:true,characterData:true});
new MutationObserver(()=>{if(!overlay.hidden)showRecap();}).observe(overlay,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(()=>{if(document.body.dataset.screen==='hub'){prior=[];review.hidden=true;}}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
})();

/* V10: cinematic local round director */
function setupCombatAudio(){
const stage=document.getElementById('stage');if(!stage)return;
let ctx=null,master=null,enabled=true,reason='Sound starts after interaction',volume=.8,ambience=null,output=null,plays=0,noiseCache=new Map();
try{const saved=localStorage.getItem('gambit-sfx-volume');if(saved!==null&&Number.isFinite(Number(saved)))volume=Math.max(0,Math.min(1,Number(saved)));}catch{}
try{enabled=localStorage.getItem('gambit-sfx')!=='off'}catch{}
const bar=document.createElement('div');bar.id='combat-audio';
const toggle=document.createElement('button'),test=document.createElement('button');toggle.type=test.type='button';test.textContent='TEST';test.title='Play an audible impact sound';const vol=document.createElement('input');vol.type='range';vol.min='0';vol.max='1';vol.step='.05';vol.value=String(volume);vol.setAttribute('aria-label','Combat sound volume');vol.title='Combat sound volume';bar.append(toggle,test,vol);stage.append(bar);
vol.oninput=()=>{volume=Number(vol.value);if(master&&ctx)master.gain.setTargetAtTime(enabled?volume:0,ctx.currentTime,.035);try{localStorage.setItem('gambit-sfx-volume',String(volume))}catch{}};
const style=document.createElement('style');style.textContent=`#combat-audio{display:none;position:absolute;top:14px;right:68px;z-index:8;gap:4px}body[data-screen=arena] #combat-audio{display:flex}#combat-audio button{height:42px;padding:0 10px;background:#111c28ef;color:#f1d29b;border:1px solid #728391;font-size:10px;font-weight:800;cursor:pointer}#combat-audio button:focus-visible{outline:2px solid white}body[data-screen=arena] .stagebadge{margin-right:210px}#combat-audio button[data-state=running]{border-color:#66c7bb;color:#a8f1e2}#combat-audio button[data-state=blocked]{border-color:#e1ad65}@media(max-width:850px){#combat-audio{top:8px;right:51px}#combat-audio button{height:36px;padding:0 6px}body[data-screen=arena] .stagebadge{margin-right:0;top:54px}}#combat-actor-labels{position:absolute;inset:0;pointer-events:none;z-index:6;overflow:hidden}#combat-actor-labels .fighter-tag{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;min-width:96px;padding:5px 8px;background:#08131fe8;border-bottom:2px solid var(--team);color:#fff;box-shadow:0 3px 10px #0008;text-align:center}#combat-actor-labels .fighter-tag[hidden]{display:none!important}#combat-actor-labels .fighter-tag b{font-size:10px;color:var(--team);letter-spacing:.06em}#combat-actor-labels .fighter-tag strong{font-size:13px;letter-spacing:.05em}#combat-actor-labels .fighter-tag[data-state=hit] strong{color:#ff9c86}#combat-actor-labels .fighter-tag[data-state=attack] strong{color:#fff0ad}#combat-actor-labels .fighter-tag[data-state=block] strong{color:#a8dcff}#combat-actor-labels .fighter-tag[data-state=hit]{border-color:#ff785d}`;
style.textContent+=`#combat-audio input{width:68px;accent-color:#e7b86f;align-self:center}body[data-screen=arena] .stagebadge{margin-right:280px}@media(max-width:850px){#combat-audio input{width:45px}body[data-screen=arena] .stagebadge{margin-right:0}}`;
document.head.append(style);
function status(){const running=enabled&&ctx?.state==='running';toggle.dataset.state=running?'running':enabled?'blocked':'off';toggle.textContent=!enabled?'SFX OFF':running?'SFX ON':'ENABLE SFX';toggle.setAttribute('aria-pressed',String(!!running));toggle.title=reason;test.disabled=!enabled;}
function make(){if(ctx&&ctx.state!=='closed')return;const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio is not supported');ctx=new C();master=ctx.createGain();master.gain.value=enabled?volume:0;noiseCache.clear();ambience=null;const compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-12;compressor.ratio.value=4;master.connect(compressor).connect(ctx.destination);ctx.onstatechange=()=>{reason='Audio context: '+ctx.state;status();syncAmbience();};}
async function unlock(){if(!enabled)return false;try{make();if(ctx.state!=='running')await ctx.resume();reason='Audio context: '+ctx.state;status();syncAmbience();return ctx.state==='running';}catch(e){reason=e.message;status();return false;}}

function noiseBuffer(len,kind){
 const key=len+':'+kind;let bank=noiseCache.get(key);
 if(!bank){bank=Array.from({length:3},()=>{const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate),a=b.getChannelData(0);let prev=0;for(let i=0;i<a.length;i++){const p=i/a.length,white=Math.random()*2-1;prev=prev*.82+white*.18;a[i]=(kind==='rumble'?prev:white)*Math.pow(1-p,kind==='swing'?1.1:kind==='rumble'?1.4:3)*Math.min(1,i/50);}return b;});noiseCache.set(key,bank);}
 return bank[Math.floor(Math.random()*bank.length)];
}
function noise(t,len,vol,frequency,kind){
 const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();n.buffer=noiseBuffer(len,kind);f.type=kind==='swing'?'bandpass':'lowpass';f.frequency.value=frequency;f.Q.value=kind==='swing'?1.4:.7;g.gain.value=vol;n.connect(f).connect(g).connect(output||master);n.start(t);
}
function tone(t,f1,f2,len,vol,type='triangle'){
 const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(output||master);o.start(t);o.stop(t+len+.02);
}
function syncAmbience(){
 if(!ctx||ctx.state!=='running'||!master)return;
 const active=enabled&&!document.hidden&&document.body.dataset.screen==='arena';
 if(active&&!ambience){
  const g=ctx.createGain();g.gain.value=0;g.connect(master);
  const oscillators=[43,64.5,86].map((hz,i)=>{const o=ctx.createOscillator(),mix=ctx.createGain();o.type=i===0?'sine':'triangle';o.frequency.value=hz;mix.gain.value=[.42,.11,.05][i];o.connect(mix).connect(g);o.start();return o;});
  ambience={g,oscillators};
 }
 if(ambience)ambience.g.gain.setTargetAtTime(active?.035:0,ctx.currentTime,.3);
}
function play(kind,pan=0){
 if(!enabled||ctx?.state!=='running'||document.hidden)return false;
 const t=ctx.currentTime+.012;let p=null;
 try{
  if(ctx.createStereoPanner){p=ctx.createStereoPanner();p.pan.value=Math.max(-.85,Math.min(.85,Number(pan)||0));p.connect(master);}
  output=p||master;
  if(kind==='shot'||kind==='rifle'){
   noise(t,.12,.48,6800,'shot');tone(t,165,46,.14,.21,'sawtooth');noise(t+.035,.28,.15,1100,'rumble');noise(t+.12,.11,.11,4300,'hit');
  }else if(kind==='blade'){
   noise(t,.14,.27,4200,'swing');noise(t+.035,.17,.29,6400,'hit');for(const hz of [780,1320,2100])tone(t+.04,hz,hz*.71,.25,.055);tone(t+.04,112,48,.17,.20);
  }else if(kind==='swing'){noise(t,.25,.22,1850,'swing');}
  else if(kind==='guard'){noise(t,.13,.37,5700,'hit');for(const hz of [610,1010,1660])tone(t,hz,hz*.83,.32,.09);tone(t,140,60,.16,.16);}
  else if(kind==='step'){noise(t,.12,.09,750,'rumble');tone(t,77,38,.09,.075,'sine');}
  else if(kind==='lock'){tone(t,240,380,.09,.085);tone(t+.08,400,520,.15,.07);}
  else if(kind==='win'){tone(t,73.4,55,.62,.12,'sine');[220,277.18,329.63,440].forEach((hz,i)=>{tone(t+i*.12,hz,hz,.54,.12);tone(t+i*.12,hz*2,hz*2,.29,.025);});noise(t,.6,.09,600,'rumble');}
  else if(kind==='draw'){tone(t,220,165,.28,.10);}
  else{noise(t,.18,.35,1450,'hit');noise(t+.02,.16,.14,4800,'hit');tone(t,105,32,.23,.30,'sine');}
  plays++;reason='Audio running · '+plays+' cues triggered';status();return true;
 }catch(e){reason=e.message;status();return false;}finally{output=null;if(p)setTimeout(()=>{try{p.disconnect()}catch{}},1500);}
}

toggle.onclick=async()=>{if(enabled&&ctx?.state==='running'){enabled=false;master.gain.setTargetAtTime(0,ctx.currentTime,.03);}else{enabled=true;await unlock();if(master)master.gain.setTargetAtTime(volume,ctx.currentTime,.03);play('guard');}try{localStorage.setItem('gambit-sfx',enabled?'on':'off')}catch{}status();syncAmbience();};
test.onclick=async()=>{if(await unlock()){play('punch',-.65);setTimeout(()=>play('blade',0),340);setTimeout(()=>play('shot',.65),680);}};
document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('#combat-audio')&&enabled&&ctx?.state!=='running')void unlock();},{capture:true,passive:true});document.addEventListener('keydown',e=>{if(!e.target.closest?.('#combat-audio')&&enabled&&ctx?.state!=='running')void unlock();},{capture:true});
new MutationObserver(syncAmbience).observe(document.body,{attributes:true,attributeFilter:['data-screen']});document.addEventListener('visibilitychange',syncAmbience);window.GambitReviewAudio={unlock,play,state:()=>ctx?.state??'not-created',cues:()=>plays};status();
}
try{setupCombatAudio()}catch(e){console.error('Audio controls unavailable',e);}
function director(){
let fight=null,winning=null,fx=null,clock=0,labels=null,combatLight=null;
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const strikes=['PunchCombo','RifleBurst','SwordCombo'],guards=['Sentinel','ShieldGuard','SwordBlock'],names=['AETHER','VANGUARD','RONIN'];
// Candidate presentation cues based on sampled original GLB hand/weapon motion.
// Punch hand-speed peaks: 1.23, 2.48s. Sword peaks: .78, 1.25, 1.70, 2.08s.
// Rifle's settled aiming interval is between .32 and 2.78s.
// These are authored timing estimates, not collision or confirmed contact data.
const weaponBeats=[[1.23,2.48],[.83,1.65,2.45],[.78,1.25,1.70,2.08]];
const attackStart=1.3,attackSpeed=1.07;
function schedule(pair,win,attack,hold){
 if(hold)return [];
 if(win<0)return pair.flatMap((p,i)=>weaponBeats[p.a.role].map(b=>({at:attackStart+b/attackSpeed,i}))).sort((a,b)=>a.at-b.at);
 return weaponBeats[pair[attack].a.role].map(b=>({at:attackStart+b/attackSpeed,i:attack}));
}
function combatAccent(on,x=0,z=0,side=0){
 if(!combatLight){combatLight=new THREE.PointLight(0xffc991,0,8,2);scene.add(combatLight);}
 combatLight.position.set(x,4.2,z+1.9);
 combatLight.color.setHex(side===1?0xd0b1ff:side===-1?0x9fe2ff:0xffc991);
 combatLight.intensity=on?8:0;
}
function enableSound(){void window.GambitReviewAudio?.unlock();}
function sfx(kind,pan=0){window.GambitReviewAudio?.play(kind,pan);}
function getFX(){if(fx)return fx;const g=new THREE.Group();scene.add(g);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(72),3));const sparks=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffca83,size:.13,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.frustumCulled=false;g.add(sparks);const flash=new THREE.Mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshBasicMaterial({color:0xffe7b4,transparent:true,opacity:0,depthWrite:false}));g.add(flash);const tracer=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0,0,0),V(0,0,0)]),new THREE.LineBasicMaterial({color:0xffdd94,transparent:true,opacity:0,depthWrite:false}));tracer.frustumCulled=false;g.add(tracer);const shield=new THREE.Mesh(new THREE.RingGeometry(.63,.74,40),new THREE.MeshBasicMaterial({color:0x8edcff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));g.add(shield);const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),new THREE.MeshBasicMaterial({color:0xffe3a0,transparent:true,opacity:0,depthWrite:false}));g.add(muzzle);
 const arcGeo=new THREE.BufferGeometry();arcGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12*3),3));
 const arc=new THREE.Line(arcGeo,new THREE.LineBasicMaterial({color:0xffdfae,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));arc.frustumCulled=false;g.add(arc);
 g.visible=false;return fx={g,sparks,flash,tracer,shield,muzzle,arc,at:0,origin:V(0,0,0),dirs:[],mode:'',ranged:false,melee:false};}
function anchor(a,names){a.o.updateMatrixWorld(true);for(const name of names){const n=a.o.getObjectByName(name);if(n)return n.getWorldPosition(V(0,0,0));}return a.contact.position.clone().add(V(0,1.5,0));}
function impact(a,b,blocked){const e=getFX();e.g.visible=true;e.at=clock;e.mode=blocked?'guard':'hit';e.ranged=a.role===1;const chest=anchor(b,['chest']);e.origin.copy(chest);e.melee=a.role!==1;
 // Use the actual pose's nearer hand, or the blade bone and a bind-space blade point.
 // Blade endpoint sampled from vertices weighted to sword.R in the original RONIN GLB.
 if(e.melee){
 const r=anchor(a,['Muzzle_R','hand.R']),left=anchor(a,['hand.L']);
 let p=r.distanceToSquared(chest)<left.distanceToSquared(chest)?r:left;
 if(a.role===2){const sword=a.o.getObjectByName('sword.R');if(sword){const tip=sword.localToWorld(V(-1.72,7.41,-1.47));const hilt=sword.getWorldPosition(V(0,0,0));const ray=tip.clone().sub(hilt);const q=THREE.MathUtils.clamp(chest.clone().sub(hilt).dot(ray)/Math.max(.0001,ray.lengthSq()),0,1);p=hilt.clone().addScaledVector(ray,q);}}
 const gap=p.distanceTo(chest);
 // Keep sparks on the defender's front surface, not in its skeleton.
 const normal=p.clone().sub(chest).normalize();e.origin.addScaledVector(normal,Math.min(.34,gap*.4));
 const attr=e.arc.geometry.attributes.position;
 for(let i=0;i<12;i++){const u=i/11,q=p.clone().lerp(e.origin,u);q.y+=Math.sin(u*Math.PI)*(a.role===2?.32:.12);attr.setXYZ(i,q.x,q.y,q.z);}attr.needsUpdate=true;
 }e.dirs=Array.from({length:24},()=>V((Math.random()-.5)*2,Math.random()*1.8,(Math.random()-.5)*1.6));e.flash.position.copy(e.origin);e.shield.position.copy(e.origin);e.shield.rotation.set(0,Math.PI/2,0);if(e.ranged){const p=anchor(a,['Muzzle_Rifle','rifle.R','hand.R']);e.muzzle.position.copy(p);const attr=e.tracer.geometry.attributes.position;attr.setXYZ(0,p.x,p.y,p.z);attr.setXYZ(1,e.origin.x,e.origin.y,e.origin.z);attr.needsUpdate=true;sfx('shot',a.side*.63);}if(blocked)sfx('guard',b.side*.5);else if(!e.ranged)sfx(a.role===2?'blade':'punch',b.side*.4);else sfx('punch',b.side*.5);}
function updateFX(){if(!fx?.g.visible)return;const t=clock-fx.at;if(t>.62){fx.g.visible=false;return;}const attr=fx.sparks.geometry.attributes.position;for(let i=0;i<24;i++){const d=fx.dirs[i];attr.setXYZ(i,fx.origin.x+d.x*t*2.8,fx.origin.y+d.y*t*2.8-t*t*3,fx.origin.z+d.z*t*2.8);}attr.needsUpdate=true;fx.sparks.material.opacity=Math.max(0,1-t/.53);fx.flash.material.opacity=Math.max(0,.8-t*5);fx.tracer.material.opacity=fx.ranged?Math.max(0,1-t*6):0;fx.muzzle.material.opacity=fx.ranged?Math.max(0,1-t*9):0;fx.shield.material.opacity=fx.mode==='guard'?Math.max(0,.9-t*1.7):0;fx.shield.scale.setScalar(1+t*.6);fx.arc.material.opacity=fx.melee?Math.max(0,.55-t*4):0;}
function playClip(a,name,loop=false,speed=1,restart=false){if(!a.mixer)return;const c=a.clips.find(x=>x.name===name)||a.clips.find(x=>x.name==='Sentinel');if(!c)return;const old=a.action||a.idle,action=a.mixer.clipAction(c);if(!restart&&old===action&&action.isRunning())return;action.reset();action.enabled=true;action.setEffectiveWeight(1);action.setEffectiveTimeScale(speed);action.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);action.clampWhenFinished=!loop;action.play();if(old&&old!==action)old.crossFadeTo(action,.13,false);a.action=action;a.clipClock=performance.now()/1000;a.clipSpeed=speed;a.clipLoop=loop;}
function reset(a){a.mixer?.stopAllAction();a.action=null;a.clipClock=null;a.idle?.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();}
function getLabels(){if(labels)return labels;const host=document.createElement('div');host.id='combat-actor-labels';$('stage').append(host);return labels=[-1,1].map(side=>{const n=document.createElement('div');n.className='fighter-tag';n.style.setProperty('--team',side===-1?'#81e7f7':'#d7b4ff');const name=document.createElement('b'),state=document.createElement('strong');n.append(name,state);n.hidden=true;host.append(n);return {n,name,state};});}
function mark(p,status,kind='ready'){p.status=status;p.kind=kind;}
function showLabels(){const ls=getLabels();if(!fight){for(const l of ls)l.n.hidden=true;return;}camera.updateMatrixWorld(true);const w=host.clientWidth,h=host.clientHeight;fight.pair.forEach((p,i)=>{const l=ls[i],pos=p.a.contact.position.clone().add(V(0,3.15,0)).project(camera);l.n.hidden=pos.z>1||pos.z< -1||Math.abs(pos.x)>1.1||Math.abs(pos.y)>1.1;l.n.style.left=((pos.x*.5+.5)*w)+'px';l.n.style.top=((.5-pos.y*.5)*h)+'px';l.name.textContent=(p.a.side===-1?'CYAN':'VIOLET')+' · '+names[p.a.role];l.state.textContent=p.status;l.n.dataset.state=p.kind;});}
function stopRoundCue(){if(fight){for(const p of fight.pair){p.a.o.position.copy(p.home);p.a.o.rotation.copy(p.rotation);p.a.contact.position.copy(p.contact);reset(p.a);}fight=null;}if(winning){for(const p of winning.poses){p.a.o.rotation.copy(p.rotation);reset(p.a);}winning=null;}activeLane=[];if(combatLight)combatLight.intensity=0;if(fx)fx.g.visible=false;if(labels)for(const l of labels)l.n.hidden=true;}
function playLaneCue(ai,bi,ma,mb,outcome){stopRoundCue();const left=actors.find(a=>a.side===-1&&a.role===ai),right=actors.find(a=>a.side===1&&a.role===bi);if(!left||!right||reducedMotion())return;
const pair=[left,right].map((a,i)=>({a,move:[ma,mb][i],home:a.o.position.clone(),contact:a.contact.position.clone(),rotation:a.o.rotation.clone(),status:'ADVANCING',kind:'ready',recoil:-100,hit:false}));
const win=outcome===1?0:outcome===2?1:-1,loser=win<0?-1:1-win,guardWin=win>=0&&pair[win].move===1,attack=win<0?0:guardWin?loser:win;
const hold=win<0&&ma===1&&mb===1;
fight={pair,outcome,win,loser,guardWin,attack,hold,z:left.contact.position.z,start:performance.now()/1000,phase:-1,beats:0,schedule:schedule(pair,win,attack,hold),lastImpact:-100,footstep:0};combatAccent(true,0,fight.z);activeLane=[left,right];for(const p of pair)playClip(p.a,p.move===1?guards[p.a.role]:'Run',true);
}
function cameraTo(p,t,dt,fov){const k=1-Math.exp(-Math.min(.08,dt)*3.4);camera.position.lerp(p,k);target.lerp(t,k);camera.fov+=(fov-camera.fov)*k;camera.updateProjectionMatrix();}
function celebrateRound(outcome){stopRoundCue();if(reducedMotion())return;const side=outcome===1?-1:outcome===2?1:0;const team=actors.filter(a=>a.side===side);winning={side,team,start:performance.now()/1000,poses:team.map(a=>({a,rotation:a.o.rotation.clone()}))};activeLane=team;for(const a of team)playClip(a,a.role===2?'BladeSalute':'Sentinel',a.role!==2);combatAccent(true,side*4.8,0,side);sfx(side?'win':'draw');}
function receive(p,now,blocked=false){p.recoil=now;if(blocked){mark(p,'BLOCK','block');playClip(p.a,guards[p.a.role],false,1,true);return;}mark(p,'HIT','hit');p.hit=true;const has=p.a.clips?.some(c=>c.name==='HitChest');if(has){const heavy=fight&&fight.beats===fight.schedule.length&&p.a.clips.some(c=>c.name==='Knockback');playClip(p.a,heavy?'Knockback':'HitChest',false,heavy?1.55:1.25,true);}else playClip(p.a,'Sentinel',true,1,true);}
function tickCombat(dt){clock=performance.now()/1000;updateFX();if(reducedMotion())return;
if(fight){const f=fight,t=clock-f.start,att=f.pair[f.attack],def=f.pair[1-f.attack];
const stepTimes=[.2,.58,.98,6.42,6.84,7.22];if(f.footstep<stepTimes.length&&t>=stepTimes[f.footstep]){if(t-stepTimes[f.footstep]<.2)sfx('step',f.footstep%2===0?-.45:.45);f.footstep++;}const phase=t<1.3?0:t<5.65?1:t<6.2?2:t<7.5?3:4;
if(phase!==f.phase){f.phase=phase;if(phase===1){if(f.hold){for(const p of f.pair){mark(p,'GUARD','block');playClip(p.a,guards[p.a.role],true);}}else if(f.win<0){for(const p of f.pair){mark(p,'CLASH','attack');playClip(p.a,strikes[p.a.role],false,1.07);}sfx('swing');}else{mark(att,att.move===2?'FLANK ATTACK':'ATTACKING','attack');playClip(att.a,strikes[att.a.role],false,1.07);mark(def,def.move===1?'GUARDING':'BRACING',def.move===1?'block':'ready');playClip(def.a,guards[def.a.role],true);sfx('swing');}}
if(phase===2){for(const p of f.pair){const winner=f.win>=0&&p===f.pair[f.win];mark(p,f.win<0?'STALEMATE':winner?'EXCHANGE WON':'RECOVERING',winner?'attack':'ready');}}
if(phase===3){for(const p of f.pair){mark(p,'REGROUPING');playClip(p.a,'Run',true,.85);}}if(phase===4)for(const p of f.pair)playClip(p.a,'Sentinel',true);}
for(const p of f.pair){const a=p.a,side=a.side,isAtt=p===att;
const ranged=att.a.role===1;const near=f.hold?3.9:ranged?(isAtt?3.4:1.6):isAtt?.85:1.08;
const reach=5.5-near,advance=smooth(t/1.3),back=smooth((t-6.2)/1.3);a.o.position.copy(p.home);a.o.rotation.copy(p.rotation);a.o.position.x-=side*reach*advance*(1-back);
 // Separate ready, attack-facing and recovery silhouettes. Do not alter the rig or original clips.
 const facing=smooth(t/.6)*(1-back);a.o.rotation.y=p.rotation.y+(-side*Math.PI/2-p.rotation.y)*facing;
 if(phase===3){a.o.rotation.y+=side*Math.PI*Math.sin(Math.PI*back);}
 if(phase===1&&f.win>=0&&isAtt&&!ranged){const upcoming=f.schedule[f.beats];if(upcoming){const anticipation=Math.max(0,1-Math.abs(t-(upcoming.at-.22))/.28);a.o.position.x+=side*.13*anticipation;}}
if(isAtt&&p.move===2&&f.win>=0)a.o.position.z+=Math.sin(Math.PI*advance)*.95*(1-back)+Math.sin(Math.PI*smooth((t-1.3)/1.2))*.40*(1-back);
const age=t-p.recoil;const blocked=f.guardWin&&p===def;const recoil=age>=0&&age<.68?Math.sin(Math.PI*Math.min(1,age/.68))*Math.exp(-age*.5):0;
if(recoil){a.o.position.x+=side*(blocked?.18:.66)*recoil;a.o.rotation.z-=side*(blocked?.045:.20)*recoil;a.o.position.y+=blocked?0:.07*recoil;}
a.contact.position.copy(p.contact);a.contact.position.x+=a.o.position.x-p.home.x;a.contact.position.z+=a.o.position.z-p.home.z;
 // The UI clock and authored clip must not drift when a low-end GPU drops frames.
 if(a.action&&a.clipClock!==null&&Number.isFinite(a.clipClock)){const d=a.action.getClip().duration;if(d>0){const elapsed=Math.max(0,(clock-a.clipClock)*(a.clipSpeed||1));a.action.time=a.clipLoop?elapsed%d:Math.min(d-.0001,elapsed);a.mixer.update(0);}}
 a.o.updateMatrixWorld(true);
}
// Execute only the selected weapon's cue schedule. A guard draw has no hit.
while(f.beats<f.schedule.length&&t>=f.schedule[f.beats].at){
 const ev=f.schedule[f.beats++],source=f.pair[ev.i],targetActor=f.pair[1-ev.i];
 f.lastImpact=t;
 if(f.win<0){impact(source.a,targetActor.a,true);source.recoil=t-.36;targetActor.recoil=t;mark(source,'CLASH','attack');mark(targetActor,'CLASH','attack');}
 else if(f.guardWin){
  impact(att.a,def.a,true);receive(def,t,true);
  att.recoil=t;mark(att,'REPULSED','hit');
  // Preserve the offensive clip instead of restarting it at arbitrary timestamps.
  if(f.beats===f.schedule.length)receive(att,t,false);
 }else{
  impact(att.a,def.a,false);receive(def,t,false);
  mark(att,att.move===2?'FLANK CONNECTS':'HIT LANDED','attack');
 }
}

const wide=Math.max(1,1.6/camera.aspect);
const reveal=smooth(t/1.5),recover=smooth((t-5.65)/1.8);
const punch=Math.max(0,1-(t-f.lastImpact)/.32);
const cx=f.win<0?0:att.a.side*1.65*reveal*(1-recover);
const midpoint=f.pair[0].a.contact.position.clone().add(f.pair[1].a.contact.position).multiplyScalar(.5);
cameraTo(V(cx,4.9-.85*reveal*(1-recover),f.z+(10.5-1.3*reveal*(1-recover))*wide),V(midpoint.x,1.55,midpoint.z),dt,Math.min(70,(46-3*reveal*(1-recover)-1.2*punch)*wide));
controls.update();showLabels();
}
if(winning){const side=winning.side,wide=Math.max(1,1.6/camera.aspect),t=smooth((clock-winning.start)/3.7);if(side){cameraTo(V(-side*(.7+1.6*t),4.5-.5*t,(12.1-.8*t)*wide),V(side*5.2,1.55,0),dt,Math.min(73,(46-2*t)*wide));for(const p of winning.poses)p.a.o.rotation.y=p.rotation.y+(side===-1?-.38:.38)*t;}else cameraTo(V(0,10.4,14.4*wide),V(0,1.2,-.65),dt,Math.min(80,44*wide));}}
function restoreCombatCamera(){stopRoundCue();view('tactical');}
return {playLaneCue,stopRoundCue,celebrateRound,restoreCombatCamera,enableSound,tickCombat};
}
function patchCombat(){
 const read=p=>{const r=new XMLHttpRequest();r.open('GET',p,false);r.send();if(r.status!==200)throw Error('Missing '+p);return r.responseText;};
 const rep=(s,a,b)=>{if(!s.includes(a))throw Error('Missing baseline anchor: '+a.slice(0,60));return s.replace(a,b);};
 let a=read('./arena.mjs'),u=read('./interface.mjs');const start=a.indexOf('function stopRoundCue()'),end=a.indexOf('const isFormation=',start);if(start<0||end<0)throw Error('Combat baseline not found');
 // Keep director declarations private. V11/V12 accidentally shadowed the environment's 'names' list.
 const d=director.toString();a=a.slice(0,start)+'const {playLaneCue,stopRoundCue,celebrateRound,restoreCombatCamera,enableSound,tickCombat}=('+d+')();\n'+a.slice(end);
 a=rep(a,'playLaneCue,stopRoundCue};','playLaneCue,stopRoundCue,celebrateRound,restoreCombatCamera,enableSound};');
 a=rep(a,'if(idleEnabled||activeLane.length)for(const m of mixers)m.update(delta);','if(idleEnabled||activeLane.length)for(const m of mixers)m.update(delta);tickCombat(delta);');
 u=rep(u,'const token=++generation;locked=true;','const token=++generation;window.GambitScene?.enableSound();window.GambitReviewAudio?.play("lock");locked=true;');
 u=rep(u,'await delay(reduced()?100:850);','await delay(reduced()?100:7600);');
 u=rep(u,'await delay(reduced()?100:750);','await delay(reduced()?100:1250);');
 u=rep(u,"match=resolved.match;updateHUD();cue(`+${resolved.event.pointsA}  :  +${resolved.event.pointsB}`,'Reactor pressure gained this round','ROUND '+match.round+' COMPLETE');await delay(reduced()?200:1400);if(token!==generation)return;","match=resolved.match;updateHUD();const winner=resolved.event.pointsA>resolved.event.pointsB?1:resolved.event.pointsB>resolved.event.pointsA?2:0;window.GambitScene?.celebrateRound(winner);cue(['ROUND DRAW','CYAN WINS THE ROUND','VIOLET WINS THE ROUND'][winner],`CYAN +${resolved.event.pointsA}   /   VIOLET +${resolved.event.pointsB} · Reactor pressure`,'ROUND '+match.round+' COMPLETE');$('roundcue').dataset.winner=String(winner);await delay(reduced()?200:4400);if(token!==generation)return;delete $('roundcue').dataset.winner;window.GambitScene?.restoreCombatCamera();");
 const st=document.createElement('style');st.textContent=`#roundcue[data-winner]{bottom:24px;max-width:840px;padding:24px 30px 19px;border:0;border-top:2px solid var(--win,#ffd28b);border-bottom:2px solid var(--win,#ffd28b);background:linear-gradient(90deg,transparent,#0b1522f5 13%,#0b1522f5 87%,transparent);box-shadow:none;animation:win-reveal .38s ease-out both}#roundcue[data-winner="1"]{--win:#70e4ef}#roundcue[data-winner="2"]{--win:#d0a6ff}#roundcue[data-winner] #cuetitle{font-size:clamp(24px,4vw,55px);font-weight:950;letter-spacing:.055em;color:var(--win,#ffe3a5);text-shadow:0 0 24px #000}#roundcue[data-winner] #cuedetail{font-size:16px;font-weight:700}#roundcue[data-winner] #lanetrack{margin-top:13px}#resultoverlay .resultpanel{border-top:4px solid #eec77b;width:min(650px,94vw);padding:30px;background:linear-gradient(135deg,#233747,#0b141e 65%)}#resulttitle{font-size:clamp(38px,7vw,76px);color:#ffdb98;text-shadow:0 4px 15px #000}@keyframes win-reveal{from{opacity:0;transform:translate(-50%,18px) scale(.97)}to{opacity:1;transform:translate(-50%,0) scale(1)}}@media(prefers-reduced-motion:reduce){#roundcue[data-winner]{animation:none}}#planner{box-sizing:border-box;overflow-x:hidden!important}#planner #lock{box-sizing:border-box;width:calc(100% - 48px)!important;max-width:calc(100% - 48px)!important}@media(max-width:850px){#planner #lock{width:calc(100% - 28px)!important;max-width:calc(100% - 28px)!important}}`;document.head.appendChild(st);
 u=rep(u,"if(match.finished){finishMatch();}else{phase='planning';locked=false;openPlanning();}","if(match.finished){window.GambitScene?.celebrateRound(match.winner);cue(['MATCH DRAW','VICTORY · CYAN','VICTORY · VIOLET'][match.winner],`FINAL PRESSURE · ${match.scoreA} : ${match.scoreB}`,'FIVE ROUNDS COMPLETE');$('roundcue').dataset.winner=String(match.winner);await delay(reduced()?150:3800);if(token!==generation)return;delete $('roundcue').dataset.winner;window.GambitScene?.restoreCombatCamera();finishMatch();}else{phase='planning';locked=false;openPlanning();}");
 // Parse the exact transformed modules before injecting them. All V7 imports are single-line.
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 for(const [name,code] of [['arena',a],['interface',u]]){try{new AsyncFunction(code.replace(/^import\s+.*;\s*$/gm,''));}catch(e){throw Error(name+' module preflight: '+e.message);}}
 const bannerStyle=document.createElement('style');bannerStyle.textContent=`
#roundcue[data-winner]{width:min(760px,94%);box-sizing:border-box;padding:16px 24px 13px;bottom:24px;background:linear-gradient(100deg,#09131eea,#172735fa 42%,#101722fa 70%,#09131eea);border:1px solid #778692;border-left:4px solid var(--win,#ffd28b);border-right:4px solid var(--win,#ffd28b);clip-path:polygon(16px 0,calc(100% - 16px) 0,100% 16px,100% calc(100% - 16px),calc(100% - 16px) 100%,16px 100%,0 calc(100% - 16px),0 16px)}
#roundcue[data-winner] #cuetag{color:var(--win,#ffd28b);font-size:11px;letter-spacing:.22em}
#roundcue[data-winner] #cuetitle{font-size:clamp(27px,4vw,48px);line-height:1.05;margin:6px 0;letter-spacing:.065em}
#roundcue[data-winner] #cuedetail{font-size:clamp(12px,1.5vw,16px);margin:8px 0 0}
#roundcue[data-winner] #lanetrack{margin-top:10px}
#roundcue[data-winner] #lanetrack span{border-radius:0;min-height:28px}
#resultoverlay .resultpanel{border:1px solid #9c875f;border-top:4px solid #ffd18a;box-shadow:0 25px 100px #000d}
#resultoverlay #resulttitle{letter-spacing:.08em;font-weight:950}
#resultoverlay #finalhistory{font-variant-numeric:tabular-nums}
@media(max-width:600px){#roundcue[data-winner]{padding:12px 16px;bottom:12px}#roundcue[data-winner] #cuetitle{font-size:26px}}
`;document.head.appendChild(bannerStyle);
 const tag=s=>'<script type="module">'+s.replace(/<\/script/gi,'<\\/script')+'<\/script>';
 document.write(tag(a)+tag(u)+'<!--');
}
try{patchCombat()}catch(e){console.error('V14 baseline patch failed; retaining original review',e);const n=document.getElementById('status');if(n){const b=document.createElement('span');b.style.color='#ffb589';b.textContent=' · COMBAT UPDATE FAILED: '+e.message;n.after(b);}}
