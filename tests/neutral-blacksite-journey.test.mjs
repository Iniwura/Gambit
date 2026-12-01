import test from 'node:test';
import assert from 'node:assert/strict';
import {neutralBlacksiteJourney} from '../src/blacksite/neutral-journey.mjs';

const A='0x'+'1'.repeat(40),B='0x'+'2'.repeat(40);
const view=(status,extra={})=>({status,operative:A,...extra});

test('BLACKSITE journey acknowledges a public link before wallet inspection',()=>{
  const result=neutralBlacksiteJourney(null,A,true);
  assert.equal(result.title,'Read the public mission');
  assert.equal(result.nextAction,null);
  assert.equal(Object.hasOwn(result,'resultHandle'),false);
});

test('operative sees plan, settlement and verification states',()=>{
  assert.equal(neutralBlacksiteJourney(view('ACCEPTING_ATTEMPT'),A).nextAction,'SUBMIT_ATTEMPT');
  assert.equal(neutralBlacksiteJourney(view('SEALED'),A).state,'SETTLE');
  assert.equal(neutralBlacksiteJourney(view('AWAITING_PROOF'),A).nextAction,'FINALIZE_ATTEMPT');
  assert.equal(neutralBlacksiteJourney(view('EXPIRED_NOT_CLOSED'),A).nextAction,'EXPIRE_MISSION');
});

test('spectator and terminal missions are never presented as actionable',()=>{
  assert.equal(neutralBlacksiteJourney(view('ACCEPTING_ATTEMPT'),B).state,'SPECTATE');
  const terminal=neutralBlacksiteJourney(view('BREACHED'),A);
  assert.equal(terminal.state,'COMPLETE');
  assert.equal(terminal.terminal,true);
  assert.equal(terminal.nextAction,null);
});
