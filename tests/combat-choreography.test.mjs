import test from 'node:test';
import assert from 'node:assert/strict';
import {combatChoreography} from '../src/visual/combat-choreography.mjs';

test('Scout, Guardian and Striker use distinct bounded combat profiles',()=>{
  const scout=combatChoreography(0,1);
  const guardian=combatChoreography(1,2);
  const striker=combatChoreography(2,1);
  assert.deepEqual([scout.kind,guardian.kind,striker.kind],['scout','guardian','striker']);
  assert.notEqual(scout.advance,guardian.advance);
  assert.notEqual(guardian.advance,striker.advance);
  assert.notEqual(scout.duration,striker.duration);
  for(const motion of [scout,guardian,striker]){
    assert.ok(motion.advance>=12&&motion.advance<=70);
    assert.ok(motion.recoil>=18&&motion.recoil<=55);
    assert.ok(motion.duration>=150&&motion.duration<=260);
    assert.ok(motion.tilt>=0&&motion.tilt<=12);
    assert.ok(motion.scale>=1&&motion.scale<=1.12);
    assert.ok(Object.isFrozen(motion));
  }
});
test('draws use symmetric motion and never select a winner',()=>{
  const draw=combatChoreography(2,0);
  assert.equal(draw.kind,'draw');
  assert.equal(draw.advance,draw.recoil);
  assert.equal(draw.tilt,0);
  assert.ok(Object.isFrozen(draw));
});
test('invalid roles and outcomes fail closed',()=>{
  for(const role of [-1,3,1.5,'0',null])assert.equal(combatChoreography(role,1),null);
  for(const outcome of [-1,3,1.5,'1',null])assert.equal(combatChoreography(1,outcome),null);
});
