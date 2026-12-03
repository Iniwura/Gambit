/** Player-facing, public-state-only Arena V4 lifecycle model.
 * This is presentation guidance, never an authorization or proof decision.
 * It deliberately omits private plans, handles, proofs and inferred lanes.
 */
const STEPS=Object.freeze([
  Object.freeze({id:'INVITE',label:'INVITE'}),
  Object.freeze({id:'PLAN',label:'PLAN'}),
  Object.freeze({id:'LOCK',label:'LOCK'}),
  Object.freeze({id:'SETTLE',label:'SETTLE'}),
  Object.freeze({id:'VERIFY',label:'VERIFY'})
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

export function arenaV4Journey(view,actor,recordEntered=false){
  if(!actor&&!view&&!recordEntered)return result('INVITE','Choose a commander',
    'Select the wallet only when you are ready to inspect a public Arena match.',
    'INVITE',{nextAction:'CREATE_MATCH'});
  if(!view)return result('INVITE',recordEntered?'Read the public match':'Invite a commander',
    recordEntered?'Read the current onchain state before planning.':'Create a match or open a public match link.',
    'INVITE',{nextAction:recordEntered?null:'CREATE_MATCH'});
  const side=same(actor,view.challenger)?'challenger':same(actor,view.defender)?'defender':null;
  if(!side)return result('SPECTATE','Read-only spectator',
    'This public record is visible, but only the invited commanders can advance it.',
    'VERIFY');
  if(view.status==='COMPLETE')return result('COMPLETE','Match verified',
    'All five rounds are finalized. Only the authenticated aggregate score is public.',
    'VERIFY',{terminal:true});
  if(view.status==='ABANDONED_UNSCORED'||view.status==='TECHNICAL_ABORT_UNSCORED'||
     view.status==='EXPIRED_INCOMPLETE_NOT_CLOSED'||view.status==='RECOVERY_EXPIRED_NOT_CLOSED')
    return result('RECOVERY','Recover the match safely',
      view.status.includes('NOT_CLOSED')?'The deadline passed. Review the exact close action before any wallet request.':'This match closed without a scored winner.',
      'SETTLE',{nextAction:view.status==='EXPIRED_INCOMPLETE_NOT_CLOSED'?'EXPIRE_INCOMPLETE':view.status==='RECOVERY_EXPIRED_NOT_CLOSED'?'ABORT_UNSETTLED':null,terminal:view.status!=='EXPIRED_INCOMPLETE_NOT_CLOSED'&&view.status!=='RECOVERY_EXPIRED_NOT_CLOSED'});
  const round=view.rounds?.at(-1);
  if(!round)return result('RECOVERY','State unavailable','Refresh the public match before continuing.','INVITE');
  if(view.status==='WAITING_FOR_OPPONENT'){
    if(round[side+'Sealed'])
      return result('WAIT','Opponent is planning',
        'Your encrypted order is locked. Refresh to observe public commitment state; do not resubmit.',
        'LOCK',{waiting:true});
    return result('PLAN','Opponent committed — plan the round',
      'The opponent commitment is public, but their tactics remain confidential. Choose your three private fighter orders and formation.',
      'PLAN',{nextAction:'SEAL_ROUND'});
  }
  if(view.status==='WAITING_FOR_BOTH')return result('PLAN','Plan the current round',
    'Choose three private fighter orders and a formation, then review the exact encrypted action.',
    'PLAN',{nextAction:'SEAL_ROUND'});
  if(view.status==='READY_TO_RESOLVE')return result('SETTLE','Both commanders are ready',
    'Resolve the encrypted round. No score is final until the public proof is authenticated.',
    'SETTLE',{nextAction:'RESOLVE_ROUND'});
  if(view.status==='AWAITING_PROOF')return result('VERIFY','Authenticate the aggregate result',
    'Retrieve the public proof and review the aggregate score before continuing.',
    'VERIFY',{nextAction:'FINALIZE_ROUND'});
  return result('RECOVERY','Refresh the public match','The current public state needs another verified read.','INVITE');
}

export const ARENA_V4_JOURNEY_STEPS=STEPS;
