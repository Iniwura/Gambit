import * as THREE from 'three';

export type WeaponEffectRole = 0 | 1 | 2;
export type WeaponEffectTeam = 'cyan' | 'violet';
type WeaponCueKind = 'scout' | 'guardian' | 'striker';

const HEIGHT = 810;
const FOOT_OFFSET = 41;
const TEAM_TINT = { cyan: 0x63eaf6, violet: 0xff79bc } as const;
const CAMERA_FACING = new THREE.Vector3(0, 0, 1);
const CYLINDER_UP = new THREE.Vector3(0, 1, 0);

export interface WeaponEffectRig {
  role: WeaponEffectRole;
  team: WeaponEffectTeam;
  ready: boolean;
  failureReason: string | null;
  model: THREE.Object3D;
  scene: THREE.Scene;
  cueKind: WeaponCueKind | null;
  cueStartedAt: number;
  cueEndsAt: number;
  scoutPulses: THREE.Mesh[];
  guardianMuzzle: THREE.Object3D | null;
  guardianFlash: THREE.Group | null;
  guardianFlashMaterial: THREE.MeshBasicMaterial | null;
  guardianTracer: THREE.Mesh | null;
  guardianTracerMaterial: THREE.MeshBasicMaterial | null;
  guardianTarget: THREE.Vector3 | null;
  bladeMesh: THREE.SkinnedMesh | null;
  bladeTipIndices: number[];
  bladeTrail: THREE.Mesh | null;
  bladeTrailGeometry: THREE.BufferGeometry | null;
  bladeTrailMaterial: THREE.ShaderMaterial | null;
  bladeSamples: THREE.Vector3[];
  lastBladeSampleAt: number;
}

function componentValue(
  attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  index: number,
  component: number
): number {
  if (component === 0) return attribute.getX(index);
  if (component === 1) return attribute.getY(index);
  if (component === 2) return attribute.getZ(index);
  return attribute.getW(index);
}

/**
 * Select the actual weighted blade tip vertices. The distance filter excludes
 * the hand/arm vertices that also carry swordR weights in the loaded rig.
 * SkinnedMesh.getVertexPosition applies the model's bind matrices and current
 * bone transforms; no guessed sword endpoint is used.
 */
function findBladeTipVertices(model: THREE.Object3D, mesh: THREE.SkinnedMesh): Array<{ index: number; distance: number }> {
  // GLTFLoader sanitizes the original dotted bone names for animation binding.
  const jointIndex = mesh.skeleton.bones.findIndex(bone => bone.name === 'swordR');
  const skinIndex = mesh.geometry.getAttribute('skinIndex');
  const skinWeight = mesh.geometry.getAttribute('skinWeight');
  if (jointIndex < 0 || !skinIndex || !skinWeight) return [];

  model.updateMatrixWorld(true);
  mesh.skeleton.update();
  const swordBone = mesh.skeleton.bones[jointIndex];
  const bonePosition = model.worldToLocal(swordBone.getWorldPosition(new THREE.Vector3()));
  const vertex = new THREE.Vector3();
  const candidates: Array<{ index: number; distance: number }> = [];

  for (let index = 0; index < skinIndex.count; index++) {
    let swordWeight = 0;
    for (let slot = 0; slot < skinIndex.itemSize; slot++) {
      if (componentValue(skinIndex, index, slot) === jointIndex) {
        swordWeight += componentValue(skinWeight, index, slot);
      }
    }
    if (swordWeight < 0.5) continue;

    mesh.getVertexPosition(index, vertex);
    mesh.localToWorld(vertex);
    model.worldToLocal(vertex);
    const distance = vertex.distanceTo(bonePosition);
    if (Number.isFinite(distance) && distance > 0.0001) candidates.push({ index, distance });
  }

  if (candidates.length < 3) return [];
  candidates.sort((a, b) => b.distance - a.distance);
  // Use a relative tip band rather than an assumed authoring-unit length.
  const farthest = candidates[0].distance;
  const tip = candidates.filter(candidate => candidate.distance >= farthest * 0.85).slice(0, 12);
  return tip.length >= 3 ? tip : [];
}

function createBladeTrail(team: WeaponEffectTeam): {
  mesh: THREE.Mesh;
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
} {
  // Eleven quads × two triangles × three vertices = exactly 66 vertices.
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(66 * 3), 3));
  geometry.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(66), 1));
  geometry.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(TEAM_TINT[team]) },
      uOpacity: { value: 0 }
    },
    vertexShader: `
      attribute float aAlpha;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        vAlpha = aAlpha * uOpacity;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(uColor, vAlpha);
      }
    `
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 24;
  mesh.visible = false;
  return { mesh, geometry, material };
}

export function createWeaponEffectRig(
  model: THREE.Object3D,
  scene: THREE.Scene,
  role: WeaponEffectRole,
  team: WeaponEffectTeam
): WeaponEffectRig {
  const rig: WeaponEffectRig = {
    role, team, ready: false, failureReason: null, model, scene,
    cueKind: null, cueStartedAt: 0, cueEndsAt: 0,
    scoutPulses: [],
    guardianMuzzle: null, guardianFlash: null, guardianFlashMaterial: null,
    guardianTracer: null, guardianTracerMaterial: null, guardianTarget: null,
    bladeMesh: null, bladeTipIndices: [], bladeTrail: null,
    bladeTrailGeometry: null, bladeTrailMaterial: null,
    bladeSamples: [], lastBladeSampleAt: 0
  };
  const tint = TEAM_TINT[team];

  if (role === 0) {
    const missingHands: string[] = [];
    for (const name of ['handL', 'handR']) {
      const hand = model.getObjectByName(name) as THREE.Bone | undefined;
      if (!hand?.isBone) { missingHands.push(name); continue; }
      const material = new THREE.MeshBasicMaterial({
        color: tint, transparent: true, opacity: 0,
        depthTest: false, depthWrite: false,
        blending: THREE.AdditiveBlending, toneMapped: false
      });
      const pulse = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.025, 6, 18),
        material
      );
      pulse.position.set(0, 0, 0.05);
      pulse.renderOrder = 24;
      pulse.visible = false;
      hand.add(pulse);
      rig.scoutPulses.push(pulse);
    }
    rig.ready = rig.scoutPulses.length === 2;
    rig.failureReason = missingHands.length ? 'missing-hand-bones:' + missingHands.join(',') : null;
  } else if (role === 1) {
    const rifleNode = model.getObjectByName('rifleR') as THREE.Bone | undefined;
    const rifle = rifleNode?.isBone ? rifleNode : undefined;
    const muzzle = model.getObjectByName('Muzzle_Rifle');
    if (!rifle) rig.failureReason = 'missing-rifleR';
    else if (!muzzle) rig.failureReason = 'missing-Muzzle_Rifle';
    else if (muzzle.parent !== rifle) rig.failureReason = 'muzzle-parent-mismatch';
    if (rifle && muzzle && muzzle.parent === rifle) {
      const flash = new THREE.Group();
      flash.position.z = 0.035;
      flash.visible = false;
      const flashMaterial = new THREE.MeshBasicMaterial({
        color: 0xffedbf, transparent: true, opacity: 0,
        depthTest: false, depthWrite: false,
        blending: THREE.AdditiveBlending, toneMapped: false
      });
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), flashMaterial);
      const flare = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), flashMaterial);
      flare.scale.set(1.45, 0.8, 0.8);
      flash.add(core, flare);
      muzzle.add(flash);

      const tracerMaterial = new THREE.MeshBasicMaterial({
        color: tint, transparent: true, opacity: 0,
        depthTest: false, depthWrite: false,
        blending: THREE.AdditiveBlending, toneMapped: false
      });
      const tracer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.52, 1, 6, 1, true),
        tracerMaterial
      );
      tracer.visible = false;
      tracer.renderOrder = 23;
      scene.add(tracer);

      rig.guardianMuzzle = muzzle;
      rig.guardianFlash = flash;
      rig.guardianFlashMaterial = flashMaterial;
      rig.guardianTracer = tracer;
      rig.guardianTracerMaterial = tracerMaterial;
      rig.guardianTarget = new THREE.Vector3();
      rig.ready = true;
      rig.failureReason = null;
    }
  } else {
    const bladeMeshes: THREE.SkinnedMesh[] = [];
    model.traverse(object => {
      const candidate = object as THREE.SkinnedMesh;
      if (candidate.isSkinnedMesh &&
          candidate.skeleton?.bones.some(bone => bone.name === 'swordR')) {
        bladeMeshes.push(candidate);
      }
    });
    // One GLTF mesh becomes multiple skinned material primitives in Three.js.
    // Examine all of them, selecting the most distal weighted blade-tip band.
    const candidates = bladeMeshes.map(mesh => ({ mesh, tip: findBladeTipVertices(model, mesh) }))
      .filter(candidate => candidate.tip.length >= 3)
      .sort((a, b) => b.tip[0].distance - a.tip[0].distance);
    const bladeMesh = candidates[0]?.mesh ?? null;
    if (!bladeMesh) rig.failureReason = bladeMeshes.length ? 'missing-weighted-sword-tip' : 'missing-sword-skinned-mesh';
    if (bladeMesh) {
      const tipIndices = candidates[0].tip.map(item => item.index);
      if (tipIndices.length >= 3) {
        const trail = createBladeTrail(team);
        scene.add(trail.mesh);
        rig.bladeMesh = bladeMesh;
        rig.bladeTipIndices = tipIndices;
        rig.bladeTrail = trail.mesh;
        rig.bladeTrailGeometry = trail.geometry;
        rig.bladeTrailMaterial = trail.material;
        rig.ready = true;
        rig.failureReason = null;
      } else {
        rig.failureReason = 'sword-tip-vertices:' + tipIndices.length;
      }
    }
  }

  return rig;
}

export function triggerWeaponEffect(
  rig: WeaponEffectRig,
  targetX?: number,
  targetY?: number
): boolean {
  if (!rig.ready) return false;
  if (rig.role === 1 &&
      (!Number.isFinite(targetX) || !Number.isFinite(targetY) || !rig.guardianTarget)) {
    return false;
  }

  const now = performance.now();
  rig.cueKind = rig.role === 0 ? 'scout' : rig.role === 1 ? 'guardian' : 'striker';
  rig.cueStartedAt = now;
  rig.cueEndsAt = now + (rig.role === 0 ? 520 : rig.role === 1 ? 300 : 650);

  if (rig.role === 0) {
    for (const pulse of rig.scoutPulses) pulse.visible = true;
  } else if (rig.role === 1) {
    rig.guardianTarget!.set(targetX!, HEIGHT - (targetY! + FOOT_OFFSET), 0);
    rig.guardianFlash!.visible = true;
    rig.guardianTracer!.visible = true;
  } else {
    rig.bladeSamples.length = 0;
    rig.lastBladeSampleAt = 0;
    rig.bladeTrail!.visible = true;
    rig.bladeTrailGeometry!.setDrawRange(0, 0);
  }
  return true;
}

function updateBladeRibbon(rig: WeaponEffectRig, progress: number): void {
  const geometry = rig.bladeTrailGeometry;
  const material = rig.bladeTrailMaterial;
  if (!geometry || !material) return;
  const samples = rig.bladeSamples;
  if (samples.length < 2) {
    geometry.setDrawRange(0, 0);
    material.uniforms.uOpacity.value = 0;
    return;
  }

  const positions = geometry.getAttribute('position') as THREE.BufferAttribute;
  const alphas = geometry.getAttribute('aAlpha') as THREE.BufferAttribute;
  const fade = Math.max(0, 1 - progress);
  let vertex = 0;
  for (let index = 0; index < samples.length - 1; index++) {
    const start = samples[index];
    const end = samples[index + 1];
    const tangent = new THREE.Vector3().subVectors(end, start);
    if (tangent.lengthSq() < 0.0001) continue;
    const side = new THREE.Vector3().crossVectors(tangent, CAMERA_FACING);
    if (side.lengthSq() < 0.0001) side.set(1, 0, 0);
    side.normalize().multiplyScalar(1.05);

    const startLeft = start.clone().sub(side);
    const startRight = start.clone().add(side);
    const endLeft = end.clone().sub(side);
    const endRight = end.clone().add(side);
    const alpha = (0.18 + 0.82 * ((index + 1) / (samples.length - 1))) * fade;
    const quad = [startLeft, startRight, endLeft, endLeft, startRight, endRight];
    for (const point of quad) {
      positions.setXYZ(vertex, point.x, point.y, point.z);
      alphas.setX(vertex, alpha);
      vertex++;
    }
  }
  positions.needsUpdate = true;
  alphas.needsUpdate = true;
  geometry.setDrawRange(0, vertex);
  material.uniforms.uOpacity.value = fade;
}

function sampleBladeTip(rig: WeaponEffectRig): THREE.Vector3 | null {
  const mesh = rig.bladeMesh;
  if (!mesh || rig.bladeTipIndices.length < 3) return null;
  rig.model.updateMatrixWorld(true);
  mesh.skeleton.update();
  const average = new THREE.Vector3();
  const point = new THREE.Vector3();
  for (const index of rig.bladeTipIndices) {
    mesh.getVertexPosition(index, point);
    mesh.localToWorld(point);
    average.add(point);
  }
  average.divideScalar(rig.bladeTipIndices.length);
  average.z += 1.8;
  return average;
}

function stopWeaponEffect(rig: WeaponEffectRig): void {
  for (const pulse of rig.scoutPulses) {
    pulse.visible = false;
    (pulse.material as THREE.MeshBasicMaterial).opacity = 0;
  }
  if (rig.guardianFlash) rig.guardianFlash.visible = false;
  if (rig.guardianFlashMaterial) rig.guardianFlashMaterial.opacity = 0;
  if (rig.guardianTracer) rig.guardianTracer.visible = false;
  if (rig.guardianTracerMaterial) rig.guardianTracerMaterial.opacity = 0;
  if (rig.bladeTrail) rig.bladeTrail.visible = false;
  rig.bladeTrailGeometry?.setDrawRange(0, 0);
  if (rig.bladeTrailMaterial) rig.bladeTrailMaterial.uniforms.uOpacity.value = 0;
  rig.bladeSamples.length = 0;
  rig.cueKind = null;
}

export function updateWeaponEffect(
  rig: WeaponEffectRig,
  now: number
): void {
  if (!rig.ready || !rig.cueKind) return;
  if (now >= rig.cueEndsAt) {
    stopWeaponEffect(rig);
    return;
  }

  const age = Math.max(0, now - rig.cueStartedAt);
  const duration = Math.max(1, rig.cueEndsAt - rig.cueStartedAt);
  const progress = THREE.MathUtils.clamp(age / duration, 0, 1);

  if (rig.cueKind === 'scout') {
    rig.scoutPulses.forEach((pulse, index) => {
      const offset = index * 65;
      const phase = THREE.MathUtils.clamp((age - offset) / (duration - offset), 0, 1);
      const material = pulse.material as THREE.MeshBasicMaterial;
      pulse.visible = age >= offset;
      pulse.scale.setScalar(0.7 + phase * 1.8);
      material.opacity = Math.max(0, Math.sin(Math.PI * phase) * 0.88);
    });
  } else if (rig.cueKind === 'guardian') {
    if (rig.guardianFlash && rig.guardianFlashMaterial) {
      const flashProgress = THREE.MathUtils.clamp(age / 150, 0, 1);
      rig.guardianFlash.visible = age < 150;
      rig.guardianFlash.scale.setScalar(0.65 + flashProgress * 1.35);
      rig.guardianFlashMaterial.opacity = Math.max(0, 1 - flashProgress);
    }
    if (rig.guardianMuzzle && rig.guardianTarget &&
        rig.guardianTracer && rig.guardianTracerMaterial && age < 250) {
      const muzzlePosition = rig.guardianMuzzle.getWorldPosition(new THREE.Vector3());
      const direction = rig.guardianTarget.clone().sub(muzzlePosition);
      const distance = direction.length();
      if (distance > 0.001) {
        direction.normalize();
        const length = Math.min(30, distance);
        rig.guardianTracer.position.copy(muzzlePosition)
          .addScaledVector(direction, length * 0.5);
        rig.guardianTracer.position.z += 1.5;
        rig.guardianTracer.quaternion.setFromUnitVectors(CYLINDER_UP, direction);
        rig.guardianTracer.scale.set(1, length, 1);
        rig.guardianTracerMaterial.opacity = Math.max(0, 1 - age / 250);
        rig.guardianTracer.visible = true;
      }
    } else if (rig.guardianTracer) {
      rig.guardianTracer.visible = false;
    }
  } else if (rig.cueKind === 'striker' && rig.bladeTrail) {
    if (now - rig.lastBladeSampleAt >= 42) {
      const sample = sampleBladeTip(rig);
      if (sample) {
        rig.bladeSamples.push(sample);
        if (rig.bladeSamples.length > 12) rig.bladeSamples.shift();
      }
      rig.lastBladeSampleAt = now;
    }
    updateBladeRibbon(rig, progress);
  }
}

export function disposeWeaponEffectRig(rig: WeaponEffectRig): void {
  stopWeaponEffect(rig);
  for (const pulse of rig.scoutPulses) {
    pulse.removeFromParent();
    pulse.geometry.dispose();
    (pulse.material as THREE.Material).dispose();
  }
  rig.scoutPulses.length = 0;

  rig.guardianFlash?.removeFromParent();
  rig.guardianFlash?.traverse(object => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) mesh.geometry.dispose();
  });
  rig.guardianFlashMaterial?.dispose();

  rig.guardianTracer?.removeFromParent();
  rig.guardianTracer?.geometry.dispose();
  rig.guardianTracerMaterial?.dispose();

  rig.bladeTrail?.removeFromParent();
  rig.bladeTrailGeometry?.dispose();
  rig.bladeTrailMaterial?.dispose();
}
