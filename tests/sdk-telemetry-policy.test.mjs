import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('every Arena Zama SDK session explicitly disables usage telemetry',async()=>{
  const paths=[
    new URL('../src/arena/sdk-session.ts',import.meta.url),
    new URL('../src/arena/v4-sdk-session.ts',import.meta.url),
    new URL('../src/arena/v4-private-sdk-session.ts',import.meta.url)
  ];
  for(const path of paths){
    const source=await readFile(path,'utf8');
    assert.match(source,/telemetry\s*:\s*['"]off['"]/,
      `SDK telemetry must remain disabled in ${path.pathname}`);
  }
});

test('private user-decryption SDK session keeps credentials and permits in one-shot memory storage',async()=>{
  const source=await readFile(new URL('../src/arena/v4-private-sdk-session.ts',import.meta.url),'utf8');
  assert.match(source,/storage\s*:\s*ephemeral\.storage/);
  assert.match(source,/permitStorage\s*:\s*ephemeral\.storage/);
  assert.match(source,/ephemeral\.close\(\)/);
});
