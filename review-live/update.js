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
const status=document.getElementById('status');if(status){const badge=document.createElement('span');badge.textContent=' · REVIEW V10';status.after(badge);}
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
function director(){
let fight=null,winning=null,fx=null,audio=null,clock=0;
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const strikes=['PunchCombo','RifleBurst','SwordCombo'],guards=['Sentinel','ShieldGuard','SwordBlock'];
function enableSound(){try{audio??=new(window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch{}}
function sfx(kind){if(!audio||audio.state!=='running')return;const t=audio.currentTime,len=kind==='win'?.55:kind==='rifle'?.14:.25;
const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*len),audio.sampleRate),data=buf.getChannelData(0);
for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,3);
const n=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();n.buffer=buf;filter.type='lowpass';filter.frequency.value=kind==='rifle'?2300:1000;gain.gain.value=kind==='win'?.025:.08;n.connect(filter).connect(gain).connect(audio.destination);n.start();
const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(kind==='win'?330:kind==='rifle'?120:80,t);o.frequency.exponentialRampToValueAtTime(kind==='win'?495:35,t+len);g.gain.setValueAtTime(.065,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(audio.destination);o.start();o.stop(t+len);}
function getFX(){if(fx)return fx;const g=new THREE.Group();scene.add(g);const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(54),3));const sparks=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffcc86,size:.11,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.frustumCulled=false;g.add(sparks);const flash=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),new THREE.MeshBasicMaterial({color:0xffdd9a,transparent:true,opacity:0,depthWrite:false}));g.add(flash);const tracer=new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0,0,0),V(0,0,0)]),new THREE.LineBasicMaterial({color:0xffdb88,transparent:true,opacity:0,depthWrite:false}));tracer.frustumCulled=false;g.add(tracer);const shield=new THREE.Mesh(new THREE.RingGeometry(.57,.62,40),new THREE.MeshBasicMaterial({color:0x8edcff,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));g.add(shield);g.visible=false;return fx={g,sparks,flash,tracer,shield,at:0,origin:V(0,0,0),dirs:[],mode:''};}
function anchor(a,names){for(const name of names){const n=a.o.getObjectByName(name);if(n)return n.getWorldPosition(V(0,0,0));}return a.contact.position.clone().add(V(0,1.5,0));}
function impact(a,b,kind){const e=getFX();e.g.visible=true;e.at=clock;e.mode=kind;e.origin.copy(anchor(b,['chest']));e.dirs=Array.from({length:18},()=>V((Math.random()-.5)*2,Math.random()*1.7,(Math.random()-.5)*1.4));e.flash.position.copy(e.origin);e.shield.position.copy(e.origin);e.shield.rotation.set(0,Math.PI/2,0);if(kind==='rifle'){const p=anchor(a,['Muzzle_Rifle','rifle.R','hand.R']);const attr=e.tracer.geometry.attributes.position;attr.setXYZ(0,p.x,p.y,p.z);attr.setXYZ(1,e.origin.x,e.origin.y,e.origin.z);attr.needsUpdate=true;}sfx(kind);}
function updateFX(){if(!fx?.g.visible)return;const t=clock-fx.at;if(t>.55){fx.g.visible=false;return;}const attr=fx.sparks.geometry.attributes.position;for(let i=0;i<18;i++){const d=fx.dirs[i];attr.setXYZ(i,fx.origin.x+d.x*t*2.8,fx.origin.y+d.y*t*2.8-t*t*3,fx.origin.z+d.z*t*2.8);}attr.needsUpdate=true;fx.sparks.material.opacity=Math.max(0,1-t/.48);fx.flash.material.opacity=Math.max(0,.8-t*5);fx.tracer.material.opacity=fx.mode==='rifle'?Math.max(0,1-t*7):0;fx.shield.material.opacity=fx.mode==='guard'?Math.max(0,.9-t*2):0;fx.shield.scale.setScalar(1+t*.65);}
function playClip(a,name,loop=false,speed=1){if(!a.mixer)return;const c=a.clips.find(x=>x.name===name)||a.clips.find(x=>x.name==='Sentinel');if(!c)return;const old=a.action||a.idle,action=a.mixer.clipAction(c);if(old===action&&action.isRunning())return;action.reset();action.setEffectiveWeight(1);action.setEffectiveTimeScale(speed);action.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,loop?Infinity:1);action.clampWhenFinished=!loop;action.play();if(old&&old!==action)old.crossFadeTo(action,.18,false);a.action=action;}
function reset(a){a.mixer?.stopAllAction();a.action=null;a.idle?.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();}
function stopRoundCue(){if(fight){for(const p of fight.pair){p.a.o.position.copy(p.home);p.a.o.rotation.y=p.yaw;p.a.contact.position.copy(p.contact);reset(p.a);}fight=null;}if(winning){for(const a of winning.team)reset(a);winning=null;}activeLane=[];if(fx)fx.g.visible=false;}
function playLaneCue(ai,bi,ma,mb,outcome){stopRoundCue();const left=actors.find(a=>a.side===-1&&a.role===ai),right=actors.find(a=>a.side===1&&a.role===bi);if(!left||!right||reducedMotion())return;const pair=[left,right].map((a,i)=>({a,move:[ma,mb][i],home:a.o.position.clone(),contact:a.contact.position.clone(),yaw:a.o.rotation.y,phase:-1}));fight={pair,outcome,z:left.contact.position.z,start:performance.now()/1000,hit:0};activeLane=[left,right];}
function cameraTo(p,t,dt,fov){const k=1-Math.exp(-dt*3);camera.position.lerp(p,k);target.lerp(t,k);camera.fov+=(fov-camera.fov)*k;camera.updateProjectionMatrix();}
function celebrateRound(outcome){stopRoundCue();if(reducedMotion())return;const side=outcome===1?-1:outcome===2?1:0;const team=actors.filter(a=>a.side===side);winning={side,team};activeLane=team;for(const a of team)playClip(a,a.role===2?'BladeSalute':'Sentinel',a.role!==2);if(side)sfx('win');}
function tickCombat(dt){clock=performance.now()/1000;updateFX();if(reducedMotion())return;
if(fight){const f=fight,t=clock-f.start,z=f.z;for(const p of f.pair){const a=p.a,side=a.side,reach=p.move===1?2.8:a.role===1&&p.move===0?2.5:4.35;const advance=smooth(t/1.25),back=smooth((t-6.0)/1.45);a.o.position.copy(p.home);a.o.position.x-=side*reach*advance*(1-back);if(p.move===2)a.o.position.z+=Math.sin(Math.PI*advance)*.65*(1-back);
const loser=f.outcome!==0&&side===(f.outcome===1?1:-1);if(loser&&t>=5.3)a.o.position.x+=side*.5*Math.sin(Math.PI*smooth((t-5.3)/.8));a.contact.position.copy(p.contact);a.contact.position.x+=a.o.position.x-p.home.x;a.contact.position.z+=a.o.position.z-p.home.z;
const phase=t<1.25?0:t<5.35?1:t<6?2:t<7.45?3:4;if(phase!==p.phase){p.phase=phase;if(phase===0)playClip(a,p.move===1?guards[a.role]:'Run',p.move!==1);if(phase===1)playClip(a,p.move===1?guards[a.role]:strikes[a.role],false,1.12);if(phase===2&&loser)playClip(a,'HitChest');if(phase===3)playClip(a,'Run',true,.85);if(phase===4)playClip(a,'Sentinel',true);}}
const beats=[2.15,3.25,5.3];while(f.hit<beats.length&&t>=beats[f.hit]){let i=f.hit===2&&f.outcome!==0?(f.outcome===1?0:1):f.hit%2;const a=f.pair[i],b=f.pair[1-i];impact(a.a,b.a,a.move===1||b.move===1&&f.hit<2?'guard':a.a.role===1?'rifle':'impact');f.hit++;}
const wide=Math.max(1,1.6/camera.aspect);cameraTo(V(Math.sin(Math.min(t/7.6,1)*Math.PI)*2,4.8,z+10*wide),V(0,1.4,z),dt,Math.min(65,44*wide));}
if(winning){const side=winning.side,wide=Math.max(1,1.6/camera.aspect);cameraTo(V(side*2.4,4.3,12*wide),V(side*4.7,1.5,0),dt,Math.min(70,44*wide));}}
function restoreCombatCamera(){stopRoundCue();view('tactical');}
}
function patchCombat(){
 const read=p=>{const r=new XMLHttpRequest();r.open('GET',p,false);r.send();if(r.status!==200)throw Error('Missing '+p);return r.responseText;};
 const rep=(s,a,b)=>{if(!s.includes(a))throw Error('Missing baseline anchor: '+a.slice(0,60));return s.replace(a,b);};
 let a=read('./arena.mjs'),u=read('./interface.mjs');const start=a.indexOf('function stopRoundCue()'),end=a.indexOf('const isFormation=',start);if(start<0||end<0)throw Error('Combat baseline not found');
 const d=director.toString();a=a.slice(0,start)+d.slice(d.indexOf('{')+1,d.lastIndexOf('}'))+a.slice(end);
 a=rep(a,'playLaneCue,stopRoundCue};','playLaneCue,stopRoundCue,celebrateRound,restoreCombatCamera,enableSound};');
 a=rep(a,'if(idleEnabled||activeLane.length)for(const m of mixers)m.update(delta);','tickCombat(delta);if(idleEnabled||activeLane.length)for(const m of mixers)m.update(delta);');
 u=rep(u,'const token=++generation;locked=true;','const token=++generation;window.GambitScene?.enableSound();locked=true;');
 u=rep(u,'await delay(reduced()?100:850);','await delay(reduced()?100:7600);');
 u=rep(u,'await delay(reduced()?100:750);','await delay(reduced()?100:1250);');
 u=rep(u,"match=resolved.match;updateHUD();cue(`+${resolved.event.pointsA}  :  +${resolved.event.pointsB}`,'Reactor pressure gained this round','ROUND '+match.round+' COMPLETE');await delay(reduced()?200:1400);if(token!==generation)return;","match=resolved.match;updateHUD();const winner=resolved.event.pointsA>resolved.event.pointsB?1:resolved.event.pointsB>resolved.event.pointsA?2:0;window.GambitScene?.celebrateRound(winner);cue(['ROUND DRAW','CYAN WINS THE ROUND','VIOLET WINS THE ROUND'][winner],`CYAN +${resolved.event.pointsA}   /   VIOLET +${resolved.event.pointsB} · Reactor pressure`,'ROUND '+match.round+' COMPLETE');$('roundcue').dataset.winner=String(winner);await delay(reduced()?200:4400);if(token!==generation)return;delete $('roundcue').dataset.winner;window.GambitScene?.restoreCombatCamera();");
 const st=document.createElement('style');st.textContent=`#roundcue[data-winner]{bottom:24px;max-width:840px;padding:24px 30px 19px;border:0;border-top:2px solid var(--win,#ffd28b);border-bottom:2px solid var(--win,#ffd28b);background:linear-gradient(90deg,transparent,#0b1522f5 13%,#0b1522f5 87%,transparent);box-shadow:none;animation:win-reveal .38s ease-out both}#roundcue[data-winner="1"]{--win:#70e4ef}#roundcue[data-winner="2"]{--win:#d0a6ff}#roundcue[data-winner] #cuetitle{font-size:clamp(24px,4vw,55px);font-weight:950;letter-spacing:.055em;color:var(--win,#ffe3a5);text-shadow:0 0 24px #000}#roundcue[data-winner] #cuedetail{font-size:16px;font-weight:700}#roundcue[data-winner] #lanetrack{margin-top:13px}#resultoverlay .resultpanel{border-top:4px solid #eec77b;width:min(650px,94vw);padding:30px;background:linear-gradient(135deg,#233747,#0b141e 65%)}#resulttitle{font-size:clamp(38px,7vw,76px);color:#ffdb98;text-shadow:0 4px 15px #000}@keyframes win-reveal{from{opacity:0;transform:translate(-50%,18px) scale(.97)}to{opacity:1;transform:translate(-50%,0) scale(1)}}@media(prefers-reduced-motion:reduce){#roundcue[data-winner]{animation:none}}#planner{box-sizing:border-box;overflow-x:hidden!important}#planner #lock{box-sizing:border-box;width:calc(100% - 48px)!important;max-width:calc(100% - 48px)!important}@media(max-width:850px){#planner #lock{width:calc(100% - 28px)!important;max-width:calc(100% - 28px)!important}}`;document.head.appendChild(st);
 const tag=s=>'<script type="module">'+s.replace(/<\/script/gi,'<\\/script')+'<\/script>';
 document.write(tag(a)+tag(u)+'<!--');
}
try{patchCombat()}catch(e){console.error('V10 baseline patch failed; retaining original review',e);}
