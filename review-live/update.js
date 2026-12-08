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
  const field=select.parentElement;
  if(field.querySelector('.movechoices'))continue;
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
const status=document.getElementById('status');if(status){const badge=document.createElement('span');badge.textContent=' · REVIEW V8';status.after(badge);}
window.addEventListener('resize',()=>{},{passive:true});
})();
