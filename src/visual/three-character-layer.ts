import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  createWeaponEffectRig, disposeWeaponEffectRig, triggerWeaponEffect,
  updateWeaponEffect, type WeaponEffectRig
} from './weapon-effects';

const WIDTH=1440;
const HEIGHT=810;
const FOOT_OFFSET=41;
const TARGET_HEIGHT=108;
const MODEL_FILES=['aether-02.glb','vanguard-07.glb','ronin-04.glb'];

type Team='cyan'|'violet';
type LoadedRig={scene:THREE.Group,animations:THREE.AnimationClip[]};
type MaterialState={material:THREE.Material,opacity:number,transparent:boolean,depthWrite:boolean};
type ActorState={
  root:THREE.Group,role:number,team:Team,mixer:THREE.AnimationMixer|null,
  clips:THREE.AnimationClip[],currentAction:THREE.AnimationAction|null,
  materials:MaterialState[],alpha:number,disposed:boolean,generation:number,
  weaponRig:WeaponEffectRig|null,weaponReady:boolean
};

export interface ModelAvatar {
  ready:Promise<void>;
  sync(x:number,y:number,angle:number,scaleX:number,scaleY:number,alpha:number):void;
  play(name:string,timeScale?:number):boolean;
  weaponCue(targetX?:number,targetY?:number):boolean;
  dispose():void;
}
export interface ThreeCharacterLayer {
  addFighter(role:number,enemy:boolean,x:number,y:number):ModelAvatar;
  setCameraView(x:number,y:number,width:number,height:number):void;
  clear():void;
  dispose():void;
}

function reducedMotion(){
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
}
function setStatus(message:string){
  const status=document.getElementById('gambit-model-state');
  if(status)status.textContent=message;
}

export function createThreeCharacterLayer():ThreeCharacterLayer{
  const appElement=document.getElementById('app');
  const gameState=document.getElementById('game-state');
  if(!appElement)throw new Error('GAMBIT app container is missing');
  const appRoot:HTMLElement=appElement;

  const canvas=document.createElement('canvas');
  canvas.id='gambit-model-layer';
  canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:absolute;left:0;top:0;z-index:2;display:block;pointer-events:none;';
  appRoot.append(canvas);

  if(gameState){
    gameState.dataset.modelsReady='false';
    gameState.dataset.modelActors='0';
    delete gameState.dataset.modelLoadError;
    delete gameState.dataset.lastModelAnimation;
    gameState.dataset.modelSceneInventory='';
    gameState.dataset.weaponAnchorActors='0';
    gameState.dataset.weaponScoutActors='0';
    gameState.dataset.weaponGuardianActors='0';
    gameState.dataset.weaponStrikerActors='0';
    gameState.dataset.weaponAnchorRigActors='0';
    gameState.dataset.weaponAnchorFailures='';
    gameState.dataset.weaponAnchorPublishCount='0';
    gameState.dataset.weaponCueStarts='0';
    gameState.dataset.weaponCueFailures='0';
    gameState.dataset.weaponCueRoles='';
  }

  let renderer:THREE.WebGLRenderer;
  try{
    renderer=new THREE.WebGLRenderer({
      canvas,alpha:true,antialias:(window.devicePixelRatio||1)>1.25,powerPreference:'low-power',
      premultipliedAlpha:false
    });
  }catch(error){
    canvas.style.display='none';
    const reason=error instanceof Error?error.message:String(error);
    if(gameState){
      gameState.dataset.modelsReady='false';
      gameState.dataset.modelLoadError=reason;
    }
    setStatus('Original 3D models unavailable; temporary visual fallback remains active.');
    const failed=(failure:Error):ModelAvatar=>({
      ready:Promise.reject(failure),sync(){},play(){return false;},weaponCue(){return false;},dispose(){}
    });
    return {addFighter(){return failed(new Error(reason));},setCameraView(){},clear(){},dispose(){canvas.remove();}};
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));
  renderer.setSize(WIDTH,HEIGHT,false);
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  renderer.shadowMap.enabled=false;

  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(0,WIDTH,HEIGHT,0,0.1,250);
  // Absolute orthographic bounds are already expressed in world coordinates.
  // Translating this camera to the centre would apply the offset twice.
  camera.position.set(0,0,100);
  camera.lookAt(0,0,0);
  camera.updateMatrixWorld(true);
  let worldView={x:0,y:0,width:WIDTH,height:HEIGHT};
  const projected=new THREE.Vector3();
  scene.add(new THREE.HemisphereLight(0xeaf7ff,0x17273b,1.45));
  const keyLight=new THREE.DirectionalLight(0xffffff,2.0);
  keyLight.position.set(-260,640,85);
  scene.add(keyLight);
  const fillLight=new THREE.DirectionalLight(0x83c9ef,0.8);
  fillLight.position.set(1120,360,35);
  scene.add(fillLight);

  const loader=new GLTFLoader();
  const base=import.meta.env.BASE_URL;
  const rigs:Promise<LoadedRig>[] = MODEL_FILES.map(file=>
    loader.loadAsync(base+'models/'+file).then(gltf=>({scene:gltf.scene,animations:gltf.animations}))
  );
  void Promise.allSettled(rigs).then(results=>{
    const loaded=results.filter(result=>result.status==='fulfilled').length;
    if(gameState){
      gameState.dataset.modelRolesLoaded=String(loaded);
      gameState.dataset.modelsReady=String(loaded===MODEL_FILES.length);
    }
    setStatus(loaded===MODEL_FILES.length
      ?'Original R34 character models loaded.'
      :'Original model loading incomplete; temporary visual fallback remains active.');
  });

  const actors=new Set<ActorState>();
  let generation=0;
  let frame=0;
  let lastRender=0;
  let disposed=false;

  function publishWeaponMetrics(){
    if(!gameState)return;
    const counts=[0,0,0];
    const failures:string[]=[];
    let rigActors=0;
    for(const actor of actors){
      if(actor.weaponRig)rigActors++;
      if(actor.weaponReady)counts[actor.role]++;
      else{
        const roleName=actor.role===0?'scout':actor.role===1?'guardian':'striker';
        failures.push(roleName+'-'+actor.team+':'+(actor.weaponRig?.failureReason??'rig-not-created'));
      }
    }
    gameState.dataset.weaponScoutActors=String(counts[0]);
    gameState.dataset.weaponGuardianActors=String(counts[1]);
    gameState.dataset.weaponStrikerActors=String(counts[2]);
    gameState.dataset.weaponAnchorActors=String(counts[0]+counts[1]+counts[2]);
    gameState.dataset.weaponAnchorRigActors=String(rigActors);
    gameState.dataset.weaponAnchorFailures=failures.join(';');
    gameState.dataset.weaponAnchorPublishCount=String(Number(gameState.dataset.weaponAnchorPublishCount||'0')+1);
  }

  function startIdle(state:ActorState){
    if(!state.mixer||state.disposed||reducedMotion())return;
    const clip=state.clips.find(item=>item.name==='Sentinel')||state.clips[0];
    if(!clip)return;
    state.mixer.stopAllAction();
    const action=state.mixer.clipAction(clip);
    action.reset();
    action.setLoop(THREE.LoopRepeat,Infinity);
    action.fadeIn(0.14).play();
    state.currentAction=action;
  }
  function disposeActor(state:ActorState){
    if(state.disposed)return;
    state.disposed=true;
    state.mixer?.stopAllAction();
    if(state.weaponRig)disposeWeaponEffectRig(state.weaponRig);
    state.root.removeFromParent();
    for(const item of state.materials)item.material.dispose();
    state.materials.length=0;
    actors.delete(state);
    publishWeaponMetrics();
  }
  function setActorAlpha(state:ActorState,alpha:number){
    const next=THREE.MathUtils.clamp(Number.isFinite(alpha)?alpha:1,0,1);
    if(Math.abs(next-state.alpha)<0.005)return;
    state.alpha=next;
    for(const item of state.materials){
      item.material.opacity=item.opacity*next;
      item.material.transparent=item.transparent||next<0.999;
      item.material.depthWrite=next<0.999?false:item.depthWrite;
      item.material.needsUpdate=true;
    }
    state.root.visible=next>0.01;
  }

  function addFighter(role:number,enemy:boolean,x:number,y:number):ModelAvatar{
    const roleIndex=Math.max(0,Math.min(2,Math.trunc(role)));
    const team:Team=enemy?'violet':'cyan';
    const state:ActorState={
      root:new THREE.Group(),role:roleIndex,team,mixer:null,clips:[],
      currentAction:null,materials:[],alpha:1,disposed:false,generation,
      weaponRig:null,weaponReady:false
    };
    scene.add(state.root);
    state.root.position.set(x,HEIGHT-(y+FOOT_OFFSET),0);
    state.root.rotation.y=enemy?-0.42:0.42;
    actors.add(state);

    const ready=rigs[roleIndex].then(rig=>{
      if(state.disposed||state.generation!==generation){
        throw new Error('Original model actor was disposed before loading completed.');
      }
      const model=cloneSkeleton(rig.scene);
      let sceneNodeCount=0;
      let skinnedMeshCount=0;
      const relevantSceneNodes:string[]=[];
      model.traverse(object=>{
        sceneNodeCount++;
        if(object.name&&/(hand|rifle|sword|muzzle)/i.test(object.name)){
          relevantSceneNodes.push(object.type+':'+object.name);
        }
        const candidate=object as THREE.SkinnedMesh;
        if(candidate.isSkinnedMesh){
          skinnedMeshCount++;
          const anchors=candidate.skeleton?.bones.map(bone=>bone.name)
            .filter(name=>/(hand|rifle|sword|muzzle)/i.test(name)).join(',')||'none';
          relevantSceneNodes.push('SKINNED:'+object.name+':bones='+
            (candidate.skeleton?.bones.length??0)+':anchors='+anchors);
        }
      });
      if(gameState){
        const prior=gameState.dataset.modelSceneInventory||'';
        const entry='role'+roleIndex+'-'+team+':nodes='+sceneNodeCount+'/skinned='+skinnedMeshCount+
          '['+relevantSceneNodes.join(',')+']';
        gameState.dataset.modelSceneInventory=prior?prior+'||'+entry:entry;
      }
      const bounds=new THREE.Box3().setFromObject(model);
      const size=bounds.getSize(new THREE.Vector3());
      const center=bounds.getCenter(new THREE.Vector3());
      const scale=TARGET_HEIGHT/Math.max(size.y,0.001);
      model.scale.setScalar(scale);
      model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);

      const factionColor=team==='cyan'?0x124a58:0x4d1c39;
      model.traverse(object=>{
        const mesh=object as THREE.Mesh;
        if(!mesh.isMesh)return;
        const originals=Array.isArray(mesh.material)?mesh.material:[mesh.material];
        const copies=originals.map(original=>{
          const material=original.clone();
          if(material instanceof THREE.MeshStandardMaterial){
            material.emissive.setHex(factionColor);
            material.emissiveIntensity=0.13;
          }
          state.materials.push({
            material,opacity:material.opacity,
            transparent:material.transparent,depthWrite:material.depthWrite
          });
          return material;
        });
        mesh.material=Array.isArray(mesh.material)?copies:copies[0];
        mesh.frustumCulled=false;
        mesh.castShadow=false;
        mesh.receiveShadow=false;
      });

      state.root.add(model);
      state.weaponRig=createWeaponEffectRig(model,scene,roleIndex as 0|1|2,team);
      state.weaponReady=state.weaponRig.ready;
      publishWeaponMetrics();
      const mixer=new THREE.AnimationMixer(model);
      state.mixer=mixer;
      state.clips=rig.animations;
      mixer.addEventListener('finished',event=>{
        if(event.action===state.currentAction)startIdle(state);
      });
      startIdle(state);
      if(gameState){
        gameState.dataset.modelActors=String(Number(gameState.dataset.modelActors||'0')+1);
      }
    }).catch(error=>{
      if(!state.disposed){
        const message=error instanceof Error?error.message:String(error);
        if(gameState)gameState.dataset.modelLoadError=message;
        setStatus('Original model load failed; temporary visual fallback remains active.');
      }
      throw error;
    });

    return {
      ready,
      sync(px,py,angle,scaleX,scaleY,alpha){
        if(state.disposed)return;
        state.root.position.set(px,HEIGHT-(py+FOOT_OFFSET),0);
        state.root.rotation.y=state.team==='violet'?-0.42:0.42;
        state.root.rotation.z=THREE.MathUtils.degToRad(-angle);
        state.root.scale.set(scaleX,scaleY,1);
        setActorAlpha(state,alpha);
      },
      play(name,timeScale=1){
        if(state.disposed||!state.mixer||reducedMotion())return false;
        const clip=state.clips.find(item=>item.name===name);
        if(!clip)return false;
        state.mixer.stopAllAction();
        const action=state.mixer.clipAction(clip);
        action.reset();
        action.setLoop(THREE.LoopOnce,1);
        action.clampWhenFinished=true;
        action.timeScale=THREE.MathUtils.clamp(timeScale,0.5,1.6);
        action.fadeIn(0.08).play();
        state.currentAction=action;
        if(gameState)gameState.dataset.lastModelAnimation=name;
        return true;
      },
      weaponCue(targetX,targetY){
        if(state.disposed||!state.weaponRig)return false;
        const started=triggerWeaponEffect(state.weaponRig,targetX,targetY);
        if(started&&gameState){
          const roleName=state.role===0?'scout':state.role===1?'guardian':'striker';
          gameState.dataset.weaponCueStarts=String(Number(gameState.dataset.weaponCueStarts||'0')+1);
          const prior=gameState.dataset.weaponCueRoles||'';
          gameState.dataset.weaponCueRoles=prior?prior+','+roleName:roleName;
          gameState.dataset.lastWeaponCue=roleName;
        }
        return started;
      },
      dispose(){disposeActor(state);}
    };
  }

  function clear(){
    generation++;
    for(const state of [...actors])disposeActor(state);
    if(gameState){
      gameState.dataset.modelActors='0';
      gameState.dataset.weaponAnchorActors='0';
      gameState.dataset.weaponScoutActors='0';
      gameState.dataset.weaponGuardianActors='0';
      gameState.dataset.weaponStrikerActors='0';
      gameState.dataset.weaponAnchorRigActors='0';
      gameState.dataset.weaponAnchorFailures='';
      gameState.dataset.weaponAnchorPublishCount='0';
      gameState.dataset.weaponCueStarts='0';
      gameState.dataset.weaponCueFailures='0';
      gameState.dataset.weaponCueRoles='';
      delete gameState.dataset.lastWeaponCue;
      gameState.dataset.modelSceneInventory='';
      delete gameState.dataset.modelProjectionError;
      delete gameState.dataset.modelProjectedActors;
      delete gameState.dataset.modelInFrameActors;
      delete gameState.dataset.modelTriangles;
      delete gameState.dataset.modelDrawCalls;
    }
  }
  function setCameraView(worldX:number,worldY:number,worldWidth:number,worldHeight:number){
    if(![worldX,worldY,worldWidth,worldHeight].every(Number.isFinite)||worldWidth<=0||worldHeight<=0)return;
    if(Math.abs(camera.left-worldX)<0.01&&Math.abs(camera.right-(worldX+worldWidth))<0.01&&
       Math.abs(camera.top-(HEIGHT-worldY))<0.01&&Math.abs(camera.bottom-(HEIGHT-(worldY+worldHeight)))<0.01)return;
    camera.left=worldX;
    camera.right=worldX+worldWidth;
    camera.top=HEIGHT-worldY;
    camera.bottom=HEIGHT-(worldY+worldHeight);
    worldView={x:worldX,y:worldY,width:worldWidth,height:worldHeight};
    camera.updateProjectionMatrix();
  }

  function syncCanvas(){
    const gameCanvas=Array.from(appRoot.querySelectorAll('canvas')).find(item=>item!==canvas);
    if(!gameCanvas)return;
    const appRect=appRoot.getBoundingClientRect();
    const gameRect=gameCanvas.getBoundingClientRect();
    canvas.style.left=(gameRect.left-appRect.left)+'px';
    canvas.style.top=(gameRect.top-appRect.top)+'px';
    canvas.style.width=gameRect.width+'px';
    canvas.style.height=gameRect.height+'px';
  }

  const mutationObserver=new MutationObserver(syncCanvas);
  mutationObserver.observe(appRoot,{childList:true,subtree:true});
  const resizeObserver=typeof ResizeObserver!=='undefined'?new ResizeObserver(syncCanvas):null;
  resizeObserver?.observe(appRoot);
  window.addEventListener('resize',syncCanvas);
  syncCanvas();

  function renderFrame(timestamp:number){
    if(disposed)return;
    frame=window.requestAnimationFrame(renderFrame);
    const phase=gameState?.dataset.phase;
    const overlayOpen=Boolean(document.body.dataset.gambitFeatureOverlay)||
      document.getElementById('gambit-chain-dialog')?.hidden===false||
      document.getElementById('gambit-squad-dialog')?.hidden===false;
    const visible=(phase==='ready'||phase==='resolving')&&!overlayOpen&&document.visibilityState!=='hidden';
    canvas.style.visibility=visible?'visible':'hidden';
    // Keep the animated skinned layer within a predictable frame budget.
    // Phaser owns the 60fps gameplay/VFX; 3D characters run at 20fps during
    // combat and 24fps while idle so two simultaneous actions cannot starve
    // scene timers or input on software-rendered/low-power devices.
    const targetFps=phase==='resolving'?20:24;
    if(!visible||timestamp-lastRender<1000/targetFps)return;
    const delta=lastRender?Math.min((timestamp-lastRender)/1000,0.05):1/30;
    lastRender=timestamp;
    if(!reducedMotion())for(const actor of actors)actor.mixer?.update(delta);
    for(const actor of actors){
      actor.root.updateMatrixWorld(true);
      if(actor.weaponRig)updateWeaponEffect(actor.weaponRig,timestamp);
    }
    renderer.render(scene,camera);
    if(gameState){
      gameState.dataset.modelTriangles=String(renderer.info.render.triangles);
      gameState.dataset.modelDrawCalls=String(renderer.info.render.calls);
      // Measure actual camera projection against independent Phaser-world
      // coordinates; draw calls alone do not prove that models are on screen.
      let maxError=0,projectedActors=0,inFrameActors=0;
      for(const actor of actors){
        if(!actor.mixer||!actor.root.visible)continue;
        projected.copy(actor.root.position).project(camera);
        const actualX=(projected.x+1)*WIDTH/2;
        const actualY=(1-projected.y)*HEIGHT/2;
        const expectedX=(actor.root.position.x-worldView.x)*WIDTH/worldView.width;
        const expectedY=(HEIGHT-actor.root.position.y-worldView.y)*HEIGHT/worldView.height;
        maxError=Math.max(maxError,Math.hypot(actualX-expectedX,actualY-expectedY));
        projectedActors++;
        if(Math.abs(projected.x)<=1&&Math.abs(projected.y)<=1&&Math.abs(projected.z)<=1)inFrameActors++;
      }
      gameState.dataset.modelProjectionError=String(maxError);
      gameState.dataset.modelProjectedActors=String(projectedActors);
      gameState.dataset.modelInFrameActors=String(inFrameActors);
    }
  }
  frame=window.requestAnimationFrame(renderFrame);

  function dispose(){
    if(disposed)return;
    disposed=true;
    window.cancelAnimationFrame(frame);
    window.removeEventListener('resize',syncCanvas);
    mutationObserver.disconnect();
    resizeObserver?.disconnect();
    clear();
    renderer.dispose();
    canvas.remove();
  }
  window.addEventListener('pagehide',dispose,{once:true});
  return {addFighter,setCameraView,clear,dispose};
}
