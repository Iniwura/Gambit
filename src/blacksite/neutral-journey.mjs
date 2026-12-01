/** Player-facing BLACKSITE research lifecycle derived only from public state.
 * It never exposes a hidden code, encrypted handle or private feedback.
 */
const STEPS=Object.freeze([
  Object.freeze({id:'OPEN',label:'OPEN'}),
  Object.freeze({id:'PLAN',label:'PLAN'}),
  Object.freeze({id:'SETTLE',label:'SETTLE'}),
  Object.freeze({id:'VERIFY',label:'VERIFY'}),
  Object.freeze({id:'CLOSE',label:'CLOSE'})
]);
const same=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase();
const freezeSteps=(current,waiting=false)=>Object.freeze(STEPS.map((step,index)=>{
  const currentIndex=STEPS.findIndex(item=>item.id===current);
  const state=index<currentIndex?'done':index===currentIndex?(waiting?'waiting':'current'):'upcoming';
  return Object.freeze({...step,state});
}));
const result=(state,title,detail,current,options={})=>Object.freeze({
  version:1,state,title,detail,current,terminal:options.terminal===true,
  nextAction:options.nextAction??null,steps:freezeSteps(current,options.waiting===true)
});
export function neutralBlacksiteJourney(view,actor,recordEntered=false){
  if(!actor&&!view&&!recordEntered)return result('OPEN','Choose an operative',
    'Select the wallet only when you are ready to inspect a public BLACKSITE mission.',
    'OPEN',{nextAction:'OPEN_MISSION'});
  if(!view)return result('OPEN',recordEntered?'Read the public mission':'Enter BLACKSITE',
    recordEntered?'Read the current onchain mission before planning.':'Open a mission or use a public mission link.',
    'OPEN',{nextAction:recordEntered?null:'OPEN_MISSION'});
  if(!same(actor,view.operative))return result('SPECTATE','Read-only spectator',
    'This public mission is visible, but only the operative can advance it.','VERIFY');
  if(['BREACHED','LOCKED','EXPIRED','TECHNICAL_ABORT'].includes(view.status))
    return result('COMPLETE',view.status==='BREACHED'?'Mission verified':'Mission closed',
      view.status==='BREACHED'?'The breach and public score are finalized.':'No successful breach was awarded.',
      'CLOSE',{terminal:true});
  if(view.status==='ACCEPTING_ATTEMPT')return result('PLAN','Plan the next attempt',
    'Choose the route and five private glyphs, then review the exact encrypted attempt.',
    'PLAN',{nextAction:'SUBMIT_ATTEMPT'});
  if(view.status==='SEALED')return result('SETTLE','Attempt is locked',
    'Resolve the encrypted attempt. Refresh public state; do not resubmit while it is pending.',
    'SETTLE',{waiting:true});
  if(view.status==='AWAITING_PROOF')return result('VERIFY','Authenticate the clues',
    'Retrieve the public proof and verify the route-specific feedback.',
    'VERIFY',{nextAction:'FINALIZE_ATTEMPT'});
  if(view.status==='EXPIRED_NOT_CLOSED')return result('CLOSE','Attempt deadline passed',
    'Review the exact expiry close action before any wallet request.','CLOSE',{nextAction:'EXPIRE_MISSION'});
  if(view.status==='RECOVERY_EXPIRED_NOT_CLOSED')return result('CLOSE','Settlement deadline passed',
    'Review the failed-settlement close action before any wallet request.','CLOSE',{nextAction:'ABORT_UNSETTLED'});
  return result('OPEN','Refresh the public mission','The current public state needs another verified read.','OPEN');
}
export const NEUTRAL_BLACKSITE_JOURNEY_STEPS=STEPS;
