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
const parsedModels=new Map();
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
  const binaryHeader=20+jsonLength;
  const binaryLength=data.readUInt32LE(binaryHeader);
  assert.equal(data.readUInt32LE(binaryHeader+4),0x004E4942,model.file+' BIN chunk');
  const binary=data.subarray(binaryHeader+8,binaryHeader+8+binaryLength);
  parsedModels.set(model.file,{gltf,binary});
  assert.equal(gltf.animations.length,original.animations,model.file+' native animation count');
  assert.ok(gltf.meshes?.length,model.file+' meshes');
  assert.ok(gltf.nodes?.length,model.file+' nodes');
  assert.ok(gltf.skins?.length,model.file+' skinned rig');
  assert.ok(gltf.materials?.length,model.file+' materials');
  assert.ok(gltf.images?.length,model.file+' embedded textures');
  totalAnimations+=gltf.animations.length;
}
assert.equal(totalAnimations,30,'all 30 original R34 native animation clips must remain available');

function accessorRows(gltf,binary,index){
  const accessor=gltf.accessors[index];
  const view=gltf.bufferViews[accessor.bufferView];
  const componentBytes=accessor.componentType===5121?1:accessor.componentType===5126?4:0;
  assert.ok(componentBytes,'supported accessor component type '+accessor.componentType);
  const components=accessor.type==='VEC4'?4:accessor.type==='VEC3'?3:1;
  const stride=view.byteStride??componentBytes*components;
  const offset=(view.byteOffset??0)+(accessor.byteOffset??0);
  const rows=[];
  for(let row=0;row<accessor.count;row++){
    const values=[];
    for(let column=0;column<components;column++){
      const at=offset+row*stride+column*componentBytes;
      values.push(accessor.componentType===5121?binary.readUInt8(at):binary.readFloatLE(at));
    }
    rows.push(values);
  }
  return rows;
}
function skinJointNames(gltf){
  return gltf.skins[0].joints.map(index=>gltf.nodes[index]?.name);
}

const scout=parsedModels.get('aether-02.glb').gltf;
const scoutJoints=skinJointNames(scout);
assert.ok(scoutJoints.includes('hand.L'),'AETHER left gauntlet bone anchor');
assert.ok(scoutJoints.includes('hand.R'),'AETHER right gauntlet bone anchor');

const guardian=parsedModels.get('vanguard-07.glb').gltf;
const guardianJoints=skinJointNames(guardian);
assert.ok(guardianJoints.includes('rifle.R'),'VANGUARD rifle bone anchor');
const rifleNode=guardian.nodes.findIndex(node=>node.name==='rifle.R');
const muzzleNode=guardian.nodes.findIndex(node=>node.name==='Muzzle_Rifle');
assert.ok(rifleNode>=0&&muzzleNode>=0,'VANGUARD rifle and muzzle marker nodes');
assert.ok(guardian.nodes[rifleNode].children?.includes(muzzleNode),
  'VANGUARD muzzle marker must remain attached to rifle.R');

const strikerEntry=parsedModels.get('ronin-04.glb');
const striker=strikerEntry.gltf;
const strikerJoints=skinJointNames(striker);
const swordJoint=strikerJoints.indexOf('sword.R');
assert.ok(swordJoint>=0,'RONIN sword.R bone anchor');
const bladePrimitive=striker.meshes[0].primitives[0];
const bladeJoints=accessorRows(striker,strikerEntry.binary,bladePrimitive.attributes.JOINTS_0);
const bladeWeights=accessorRows(striker,strikerEntry.binary,bladePrimitive.attributes.WEIGHTS_0);
let weightedBladeVertices=0;
for(let index=0;index<bladeJoints.length;index++){
  let weight=0;
  for(let slot=0;slot<4;slot++)if(bladeJoints[index][slot]===swordJoint)weight+=bladeWeights[index][slot];
  if(weight>=0.5)weightedBladeVertices++;
}
assert.ok(weightedBladeVertices>=100,
  'RONIN original blade primitive must retain at least 100 sword-weighted vertices');

const license=readFileSync(join(root,'ASSET-LICENSE.md'),'utf8');
assert.match(license,/CC0 1\.0/);
assert.match(license,/third-party/i);
console.log('PASS R34 original model integrity: 3 exact GLBs, 30 native clips, Scout/Guardian/Striker weapon anchors and weighted blade vertices verified');
