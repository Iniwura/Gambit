import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root=join(process.cwd(),'public','models');
const manifest=JSON.parse(readFileSync(join(root,'R34-MANIFEST.json'),'utf8'));
const expected={
  'aether-02.glb':{blob:'2a7713401c5111c266ff19dab3efd40b351634a4',bytes:5992836,animations:11},
  'vanguard-07.glb':{blob:'32536bad2a9542f5a02675535709817322678372',bytes:6582908,animations:7},
  'ronin-04.glb':{blob:'92ba2cfe2d447835e5a888ff8dc1d118a7139704',bytes:7598824,animations:12}
};

assert.equal(manifest.upstream_repository,'RamonLinares/atlas-09');
assert.equal(manifest.upstream_commit,'1b8fb9d54160215c071c5a29a49b1c36dc01f0df');
assert.equal(manifest.models.length,3);

let totalAnimations=0;
for(const model of manifest.models){
  const original=expected[model.file];
  assert.ok(original,'unexpected or substituted model: '+model.file);
  const data=readFileSync(join(root,model.file));
  assert.equal(data.length,original.bytes,model.file+' original byte length');
  const gitBlob=createHash('sha1')
    .update(Buffer.concat([Buffer.from('blob '+data.length+'\0'),data])).digest('hex');
  assert.equal(gitBlob,original.blob,model.file+' exact original Git blob identity');
  assert.equal(createHash('sha256').update(data).digest('hex'),model.sha256,
    model.file+' SHA-256 manifest');
  assert.equal(data.toString('ascii',0,4),'glTF',model.file+' GLB magic');
  assert.equal(data.readUInt32LE(4),2,model.file+' GLB version');
  assert.equal(data.readUInt32LE(8),data.length,model.file+' GLB declared length');
  const jsonLength=data.readUInt32LE(12);
  assert.equal(data.readUInt32LE(16),0x4E4F534A,model.file+' JSON chunk');
  const gltf=JSON.parse(data.subarray(20,20+jsonLength).toString('utf8').trim());
  assert.equal(gltf.animations.length,original.animations,model.file+' native animation count');
  assert.ok(gltf.meshes?.length,model.file+' meshes');
  assert.ok(gltf.nodes?.length,model.file+' nodes');
  assert.ok(gltf.skins?.length,model.file+' skinned rig');
  assert.ok(gltf.materials?.length,model.file+' materials');
  assert.ok(gltf.images?.length,model.file+' embedded textures');
  totalAnimations+=gltf.animations.length;
}
assert.equal(totalAnimations,30,'all 30 original R34 native animation clips must remain available');
const license=readFileSync(join(root,'ASSET-LICENSE.md'),'utf8');
assert.match(license,/CC0 1\.0/);
assert.match(license,/third-party/i);
console.log('PASS R34 original model integrity: 3 exact GLBs, 30 native clips, source identities and license preserved');
