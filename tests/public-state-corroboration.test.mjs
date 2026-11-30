import test from 'node:test';
import assert from 'node:assert/strict';
import {corroboratePublicSnapshots} from '../src/chain/public-state-corroboration.mjs';

const H='0x'+'1'.repeat(64),H2='0x'+'2'.repeat(64);
const snapshot=(blockTag,blockHash,extra={})=>({mode:'research',version:1,blockTag,blockHash,status:'ACTIVE',...extra});

test('corroboration accepts equal public state at different provider heights',()=>{
 const result=corroboratePublicSnapshots([snapshot(10,H),snapshot(12,H2)]);
 assert.equal(result.blockTag,10);
});
test('corroboration rejects public-state disagreement',()=>{
 assert.throws(()=>corroboratePublicSnapshots([snapshot(10,H),snapshot(12,H2,{status:'COMPLETE'})]),/provider state disagreement/);
});
test('corroboration rejects a same-height fork',()=>{
 assert.throws(()=>corroboratePublicSnapshots([snapshot(10,H),snapshot(10,H2)]),/same-height fork disagreement/);
});
test('corroboration rejects malformed block identity',()=>{
 assert.throws(()=>corroboratePublicSnapshots([snapshot(-1,H),snapshot(10,H)]),/block identity/);
});
