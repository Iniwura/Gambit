import test from 'node:test';
import assert from 'node:assert/strict';
import {arenaV4MatchLink,parseArenaV4MatchLink} from '../src/arena/v4-links.mjs';

test('Arena V4 public links keep only the canonical match ID',()=>{
  const current='https://iniwura.github.io/Gambit/?token=private-value#secret';
  const link=arenaV4MatchLink(current,42n);
  assert.equal(link,'https://iniwura.github.io/Gambit/?arena=42');
  assert.equal(parseArenaV4MatchLink(link),42n);
  assert.ok(!link.includes('private-value'));
  assert.ok(!link.includes('secret'));
});

test('Arena V4 links reject credentials, unsafe URLs and invalid IDs',()=>{
  for(const id of [0n,-1n,2n**256n,42,NaN,'42'])
    assert.throws(()=>arenaV4MatchLink('https://example.test/game',id));
  for(const url of [
    'javascript:alert(1)',
    'file:///game',
    'https://user:password@example.test/game',
    'not-a-url'
  ])assert.throws(()=>arenaV4MatchLink(url,1n));
  assert.throws(()=>arenaV4MatchLink('https://example.test/game',9007199254740992n));
  assert.equal(parseArenaV4MatchLink('https://example.test/game?arena=0'),null);
  assert.equal(parseArenaV4MatchLink('https://example.test/game?arena=1e3'),null);
  assert.equal(parseArenaV4MatchLink('https://example.test/game?arena=9007199254740992'),null);
  assert.equal(parseArenaV4MatchLink('https://example.test/game?arena=42&proof=secret'),42n);
});
