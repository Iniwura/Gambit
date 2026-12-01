import test from 'node:test';
import assert from 'node:assert/strict';
import {neutralBlacksiteMissionLink,parseNeutralBlacksiteMissionLink} from '../src/blacksite/neutral-links.mjs';

test('BLACKSITE public links keep only the canonical mission ID',()=>{
  const link=neutralBlacksiteMissionLink('https://iniwura.github.io/Gambit/?wallet=secret#proof',42n);
  assert.equal(link,'https://iniwura.github.io/Gambit/?mission=42');
  assert.equal(parseNeutralBlacksiteMissionLink(link),42n);
  assert.ok(!link.includes('secret')&&!link.includes('proof'));
});

test('BLACKSITE links reject unsafe URLs and invalid mission IDs',()=>{
  for(const id of [0n,-1n,2n**256n,42,NaN,'42'])
    assert.throws(()=>neutralBlacksiteMissionLink('https://example.test/game',id));
  assert.throws(()=>neutralBlacksiteMissionLink('https://example.test/game',9007199254740992n));
  for(const url of ['javascript:alert(1)','file:///game','https://user:pass@example.test/game','not-a-url'])
    assert.throws(()=>neutralBlacksiteMissionLink(url,1n));
  assert.equal(parseNeutralBlacksiteMissionLink('https://example.test/game?mission=0'),null);
  assert.equal(parseNeutralBlacksiteMissionLink('https://example.test/game?mission=9007199254740992'),null);
  assert.equal(parseNeutralBlacksiteMissionLink('https://example.test/game?mission=42&handle=private'),42n);
});
