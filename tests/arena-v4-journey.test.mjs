import test from 'node:test';
import assert from 'node:assert/strict';
import {arenaV4Journey} from '../src/arena/v4-journey.mjs';

const A='0x'+'1'.repeat(40),B='0x'+'2'.repeat(40);
const view=(status,round={challengerSealed:false,defenderSealed:false})=>({
  status,challenger:A,defender:B,rounds:[round]
});

test('Arena V4 journey starts at invite without exposing private state',()=>{
  const result=arenaV4Journey(null,null,false);
  assert.equal(result.state,'INVITE');
  assert.equal(result.nextAction,'CREATE_MATCH');
  assert.deepEqual(result.steps.map(step=>step.state),['current','upcoming','upcoming','upcoming','upcoming']);
  assert.equal(Object.hasOwn(result,'resultHandle'),false);
});

test('public match link entry asks for a read before planning',()=>{
  const result=arenaV4Journey(null,A,true);
  assert.equal(result.title,'Read the public match');
  assert.equal(result.nextAction,null);
});

test('invited commander sees plan, wait, settle and verify states',()=>{
  assert.equal(arenaV4Journey(view('WAITING_FOR_BOTH'),A).state,'PLAN');
  const opponentCommitted=arenaV4Journey(view('WAITING_FOR_OPPONENT',{challengerSealed:false,defenderSealed:true}),A);
  assert.equal(opponentCommitted.state,'PLAN');
  assert.equal(opponentCommitted.nextAction,'SEAL_ROUND');
  const waiting=arenaV4Journey(view('WAITING_FOR_OPPONENT',{challengerSealed:true,defenderSealed:false}),A);
  assert.equal(waiting.state,'WAIT');
  assert.equal(waiting.steps.find(step=>step.id==='LOCK').state,'waiting');
  assert.equal(arenaV4Journey(view('READY_TO_RESOLVE',{challengerSealed:true,defenderSealed:true}),A).nextAction,'RESOLVE_ROUND');
  assert.equal(arenaV4Journey(view('AWAITING_PROOF',{challengerSealed:true,defenderSealed:true,resolved:true}),A).nextAction,'FINALIZE_ROUND');
});

test('spectators and terminal records cannot be presented as actionable matches',()=>{
  assert.equal(arenaV4Journey(view('WAITING_FOR_BOTH'), '0x'+'3'.repeat(40)).state,'SPECTATE');
  const complete=arenaV4Journey(view('COMPLETE',{challengerSealed:true,defenderSealed:true,finalized:true}),A);
  assert.equal(complete.state,'COMPLETE');
  assert.equal(complete.terminal,true);
  assert.equal(complete.nextAction,null);
});

test('public recovery states expose only the safe close action',()=>{
  const expired=arenaV4Journey(view('EXPIRED_INCOMPLETE_NOT_CLOSED'),A);
  assert.equal(expired.state,'RECOVERY');
  assert.equal(expired.nextAction,'EXPIRE_INCOMPLETE');
  const stale=arenaV4Journey(view('RECOVERY_EXPIRED_NOT_CLOSED',{challengerSealed:true,defenderSealed:true}),A);
  assert.equal(stale.nextAction,'ABORT_UNSETTLED');
});
