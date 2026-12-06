import test from 'node:test';
import assert from 'node:assert/strict';
import {REACTOR_PYLONS,CONDUIT_PULSE_X,ambientMotionEnabled} from '../src/visual/environment-profile.mjs';

test('reactor pylons are four unique, symmetric, on-deck service anchors',()=>{
  assert.equal(REACTOR_PYLONS.length,4);
  assert.equal(new Set(REACTOR_PYLONS.map(p=>p.x+':'+p.y)).size,4);
  for(const p of REACTOR_PYLONS){
    assert.ok(p.x>=0&&p.x<=1440);
    assert.ok(p.y>=180&&p.y<=650);
    assert.ok([0x58e4f3,0xfb78b0].includes(p.tint));
    assert.ok(Object.isFrozen(p));
  }
  assert.deepEqual(REACTOR_PYLONS.map(p=>p.x),[609,830,609,830]);
  assert.deepEqual(REACTOR_PYLONS.map(p=>p.y),[346,346,482,482]);
});
test('conduit energy pulses remain on the two designed vertical conduits',()=>{
  assert.deepEqual(CONDUIT_PULSE_X,[609,830]);
  assert.ok(Object.isFrozen(CONDUIT_PULSE_X));
});
test('reduced-motion preference disables ambient animation',()=>{
  assert.equal(ambientMotionEnabled(true),false);
  assert.equal(ambientMotionEnabled(false),true);
  assert.equal(ambientMotionEnabled(undefined),true);
});
