import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {synthesizeWeaponCue} from '../src/visual/weapon-audio.mjs';

const roles=['scout','guardian','striker'];
const digests=[];
for(const role of roles){
  const first=synthesizeWeaponCue(role,24000);
  const second=synthesizeWeaponCue(role,24000);
  assert.equal(first.length,Math.round((role==='scout'?0.34:role==='guardian'?0.22:0.42)*24000));
  assert.deepEqual(first,second,role+' cue must be deterministic');
  let peak=0;
  let hasPositive=false;
  let hasNegative=false;
  for(const sample of first){
    assert.ok(Number.isFinite(sample),role+' sample must be finite');
    peak=Math.max(peak,Math.abs(sample));
    if(sample>0)hasPositive=true;
    if(sample<0)hasNegative=true;
  }
  assert.ok(peak>0.05&&peak<=0.620001,role+' cue must be audible and bounded');
  assert.ok(hasPositive&&hasNegative,role+' cue must contain a real bipolar waveform');
  digests.push(createHash('sha256').update(Buffer.from(first.buffer)).digest('hex'));
}
assert.equal(new Set(digests).size,3,'Scout, Guardian and Striker cues must be distinct');
assert.throws(()=>synthesizeWeaponCue('unknown',24000),/Unknown weapon cue role/);
assert.throws(()=>synthesizeWeaponCue('scout',4000),/sample rate/);
console.log('PASS deterministic, bounded, distinct synthetic Scout/Guardian/Striker weapon cues');
