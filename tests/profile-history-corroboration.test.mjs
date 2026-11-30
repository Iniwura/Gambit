import test from 'node:test';
import assert from 'node:assert/strict';
import {corroborateArenaV3Histories}
  from '../src/profile/arena-v3-history.mjs';

const PIN={
  authority:'APPROVED_ARENA_V3_CANONICAL',chainId:11155111,
  contractAddress:'0xBF56087EFF029594beeFf1B57B47b1419bCDF16b',
  runtimeHash:'0xf4f31fff6b4ec7f90e573bba95362a49d43ffeb12d971f515cef6301afbde8a9',
  commander:'0x'+'2'.repeat(40),
  fullHistoryObserved:true,matches:[]
};
function history(extra={}){return {...PIN,...extra};}

test('Commander history corroboration accepts matching records with different scan metadata',()=>{
  const result=corroborateArenaV3Histories([
    history({pagesScanned:2,confirmedThrough:100}),
    history({pagesScanned:3,confirmedThrough:102})
  ]);
  assert.equal(result.corroboratedProviders,2);
  assert.equal(result.pagesScanned,2);
});

test('Commander history corroboration rejects mismatched completeness or records',()=>{
  assert.throws(()=>corroborateArenaV3Histories([
    history(),history({fullHistoryObserved:false})
  ]),/provider history disagreement/);
  assert.throws(()=>corroborateArenaV3Histories([
    history({matches:[{}]}),history()
  ]),/unverified history record/);
});

test('Commander history corroboration rejects unapproved or underspecified scans',()=>{
  assert.throws(()=>corroborateArenaV3Histories([history(),history(),history()]),
    /exactly two history scans/);
  assert.throws(()=>corroborateArenaV3Histories([
    history({authority:'UNVERIFIED_CANDIDATES_ONLY'}),history()
  ]),/history authority/);
  assert.throws(()=>corroborateArenaV3Histories([
    history({commander:null}),history()
  ]),/history authority/);
});
