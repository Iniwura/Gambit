import test from 'node:test';
import assert from 'node:assert/strict';
import {practiceSoundCue,practiceImpactCue} from '../src/visual/practice-cues.mjs';
test('role impacts are chosen from the actual local outcome; draws are neutral',()=>{
 for(const role of [0,1,2]){
  assert.equal(practiceImpactCue(role,0),'draw');
  assert.equal(practiceImpactCue(role,1),['scout','guardian','striker'][role]);
  assert.equal(practiceImpactCue(role,2),['scout','guardian','striker'][role]);
 }
 assert.equal(practiceImpactCue(5,1),null);
 assert.equal(practiceImpactCue(1,9),null);
});
test('original sound cues are finite, short and bounded',()=>{
 for(const name of ['lock','scout','guardian','striker','draw','reactor','victory','defeat']){
  const notes=practiceSoundCue(name);
  assert.ok(notes.length>0&&notes.length<=3);
  for(const n of notes){
   assert.ok(['sine','triangle','sawtooth'].includes(n.type));
   assert.ok(n.from>=40&&n.to>=40&&n.from<=1000&&n.to<=1000);
   assert.ok(n.duration>.018&&n.delay+n.duration<=.6);
   assert.ok(n.volume>0&&n.volume<=.15);
   assert.ok(Object.isFrozen(n));
  }
 }
 assert.deepEqual(practiceSoundCue('unknown'),[]);
 assert.deepEqual(practiceSoundCue('constructor'),[]);
});
