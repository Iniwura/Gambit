import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import fs from 'node:fs/promises';

const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const ROOT='http://127.0.0.1:4173';
await fs.mkdir('browser-evidence',{recursive:true});
let passed=0;
async function runCase(label,viewport){
  const context=await browser.newContext({viewport,deviceScaleFactor:1,isMobile:viewport.width<600,hasTouch:viewport.width<600});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  const response=await page.goto(ROOT,{waitUntil:'networkidle',timeout:35000});
  assert.equal(response.status(),200,'game page should load');
  const canvas=page.locator('#app canvas:not(#gambit-model-layer)');
  await canvas.waitFor({state:'visible'});
  await page.locator('#game-state[data-phase="intro"]').waitFor({state:"attached",timeout:15000});
  await page.locator('#game-state[data-models-ready="true"][data-model-actors="6"]').waitFor({state:'attached',timeout:45000});
  const sfxToggle=page.locator('#gambit-sfx-toggle');
  assert.equal(await sfxToggle.isVisible(),true,'explicit SFX control must be visible');
  assert.equal(await sfxToggle.getAttribute('aria-pressed'),'false','SFX must be opt-in by default');
  const weaponAnchors=await page.locator('#game-state').evaluate(el=>({
    total:Number(el.dataset.weaponAnchorActors||0),
    scout:Number(el.dataset.weaponScoutActors||0),
    guardian:Number(el.dataset.weaponGuardianActors||0),
    striker:Number(el.dataset.weaponStrikerActors||0),
    rigActors:Number(el.dataset.weaponAnchorRigActors||0),
    publishCount:Number(el.dataset.weaponAnchorPublishCount||0),
    failures:el.dataset.weaponAnchorFailures||'',
    sceneInventory:el.dataset.modelSceneInventory||''
  }));
  console.log('GAMBIT_WEAPON_ANCHORS',JSON.stringify(weaponAnchors));
  assert.deepEqual({total:weaponAnchors.total,scout:weaponAnchors.scout,guardian:weaponAnchors.guardian,striker:weaponAnchors.striker},
    {total:6,scout:2,guardian:2,striker:2},
    'both factions must have all three original weapon anchor rigs: '+JSON.stringify(weaponAnchors));
  assert.equal(weaponAnchors.rigActors,6,'all six actor clones must construct a weapon rig: '+JSON.stringify(weaponAnchors));
  assert.ok(weaponAnchors.publishCount>=6,'anchor readiness must be published for all actors: '+JSON.stringify(weaponAnchors));
  assert.equal(weaponAnchors.failures,'','all original weapon anchors must resolve: '+JSON.stringify(weaponAnchors));
  const modelCanvas=page.locator('#gambit-model-layer');
  assert.equal(await modelCanvas.count(),1,'original 3D character layer must be mounted');
  assert.equal(await modelCanvas.evaluate(node=>getComputedStyle(node).pointerEvents),'none',
    'transparent model layer must never intercept Phaser or DOM controls');
  const modelBounds=await modelCanvas.boundingBox();
  const phaserBounds=await canvas.boundingBox();
  assert.ok(modelBounds&&phaserBounds,'both render layers must have measurable bounds');
  assert.ok(Math.abs(modelBounds.x-phaserBounds.x)<1&&Math.abs(modelBounds.y-phaserBounds.y)<1&&
    Math.abs(modelBounds.width-phaserBounds.width)<1&&Math.abs(modelBounds.height-phaserBounds.height)<1,
    '3D operator layer must align exactly with the Phaser world canvas');
  assert.equal(await page.locator('#status').textContent(),'LOCAL PRACTICE · NOT ENCRYPTED');
  const launcherBar=page.locator('#gambit-desktop-launcher-bar');
  if(viewport.width>700){
    await page.waitForFunction(()=>document.querySelectorAll('#gambit-desktop-launcher-bar>button').length>=5,null,{timeout:8000});
    assert.equal(await launcherBar.isVisible(),true,'desktop feature launchers share one toolbar');
    const bounds=await launcherBar.locator('button').evaluateAll(nodes=>nodes.map(node=>{
      const r=node.getBoundingClientRect();
      return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height};
    }));
    for(const r of bounds){
      assert.ok(r.left>=0&&r.right<=viewport.width,'launcher must remain inside viewport');
      assert.ok(r.top>=0&&r.bottom<=viewport.height,'launcher must remain inside viewport height');
    }
    for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){
      const a=bounds[i],b=bounds[j];
      assert.ok(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top,
        'desktop launchers must not overlap');
    }
  }else{
    assert.equal(await launcherBar.isVisible(),false,'desktop toolbar is hidden on mobile');
    const appBounds=await page.locator('#app').boundingBox();
    const mobileCanvasBounds=await canvas.boundingBox();
    assert.ok(Math.abs(mobileCanvasBounds.width-appBounds.width)<2,
      'mobile arena must use the full available stage width');
    assert.ok(Math.abs(mobileCanvasBounds.height-appBounds.height)<2,
      'mobile stage must preserve the complete 16:9 arena without cropping either squad');
    assert.ok(mobileCanvasBounds.x>=appBounds.x-1&&
      mobileCanvasBounds.x+mobileCanvasBounds.width<=appBounds.x+appBounds.width+1&&
      mobileCanvasBounds.y>=appBounds.y-1&&
      mobileCanvasBounds.y+mobileCanvasBounds.height<=appBounds.y+appBounds.height+1,
      'mobile Phaser canvas must be fully contained inside its stage');
    assert.ok(Math.abs(mobileCanvasBounds.width/mobileCanvasBounds.height-900/700)<0.02,
      'portrait tactical viewport must remain 4:3 and keep both squads in frame');
    assert.equal(await page.locator('#gambit-chain-launch').isVisible(),false,
      'legacy desktop Sepolia launcher must not float over the mobile arena');
    const chain=page.locator('#gambit-chain-mobile-launch');
    await chain.waitFor({state:'visible'});
    assert.match(await chain.textContent(),/SEPOLIA/);
    const hotseat=page.locator('#gambit-arena-hotseat-mobile-open');
    await hotseat.waitFor({state:'visible'});
    assert.equal((await hotseat.textContent()).trim(),'ARENA · LOCAL HOTSEAT');
    const emptyLaunchers=await page.locator('#gambit-mobile-deck button[id$="-mobile-open"]').evaluateAll(nodes=>
      nodes.filter(node=>!node.textContent.trim()).length
    );
    assert.equal(emptyLaunchers,0,'every mobile mode launcher must have a visible label');
  }
  await page.screenshot({path:'browser-evidence/'+label+'-intro.png'});
  // Exercise the real visible entry control on both viewport sizes.
  const startBounds=await canvas.boundingBox();
  if(viewport.width<600){
    await page.locator('#gambit-mobile-enter').click();
  }else{
    await page.mouse.click(startBounds.x+startBounds.width/2,startBounds.y+startBounds.height*(496/810));
  }
  try{
    await page.locator('#game-state[data-phase="ready"]').waitFor({state:"attached",timeout:8000});
  }catch(error){
    console.log('ENTRY DEBUG',JSON.stringify({
      phase:await page.locator('#game-state').getAttribute('data-phase'),
      errors,canvas:startBounds,
      status:await page.locator('#game-state').textContent()
    }));
    throw error;
  }
  // Require all six original rig anchors to project into the logical
  // Phaser canvas at the intended positions, not merely submit draw calls.
  await page.waitForFunction(()=>{
    const d=document.getElementById('game-state')?.dataset;
    return d?.modelProjectedActors==='6'&&Number(d.modelTriangles)>0;
  },null,{timeout:15000});
  const projection=await page.locator('#game-state').evaluate(el=>({
    actors:Number(el.dataset.modelProjectedActors),
    inFrame:Number(el.dataset.modelInFrameActors),
    error:Number(el.dataset.modelProjectionError)
  }));
  assert.equal(projection.actors,6);
  assert.equal(projection.inFrame,6,'all six fighter anchors must be in the logical arena frame');
  assert.ok(Number.isFinite(projection.error)&&projection.error<0.5,
    'actual camera projection must match Phaser world placement: '+JSON.stringify(projection));
  console.log('GAMBIT_MODEL_PROJECTION '+JSON.stringify({viewport:label,...projection}));
  // Capture the actual playable frame, without intro or result overlays.
  // A green CI run does not establish art quality; reviewers need this image.
  await page.screenshot({path:'browser-evidence/'+label+'-arena-ready.png'});
  if(viewport.width>600){
    const box=await canvas.boundingBox();
    await page.screenshot({path:'browser-evidence/desktop-fighter-lineup.png',clip:{
      x:Math.round(box.x+box.width*.12),y:Math.round(box.y+box.height*.22),
      width:Math.round(box.width*.76),height:Math.round(box.height*.56)
    }});
    await page.screenshot({path:'browser-evidence/desktop-reactor-environment.png',clip:{
      x:Math.round(box.x+box.width*.35),y:Math.round(box.y+box.height*.20),
      width:Math.round(box.width*.30),height:Math.round(box.height*.65)
    }});
  }
  for(let turn=0;turn<5;turn++){
    const phase=await page.locator('#game-state').getAttribute('data-phase');
    if(phase==='finished')break;
    if(viewport.width>600){
      await page.keyboard.press(String(turn%3+1));
      await page.keyboard.press(['q','w','e'][turn%3]);
      await page.keyboard.press(['a','s','d'][(turn+1)%3]);
      await page.keyboard.press('Enter');
    }else{
      // Mobile commands stay in the in-flow touch deck; never rely on a
      // cropped desktop-canvas coordinate or an off-screen Phaser hit target.
      await page.locator('#gambit-mobile-lock').click();
    }
    await page.locator('#game-state[data-phase="resolving"]').waitFor({state:"attached",timeout:5000});
    if(turn===0){
      // Phaser's delayedCall may be throttled on shared CI runners. Wait for
      // the persistent first-lane trace and choreography, not the transient
      // activeLane marker that is intentionally cleared after the round.
      await page.waitForFunction(()=>{
        const state=document.getElementById('game-state');
        return state?.dataset.lastLaneOrder?.startsWith('1')&&
          ['scout','guardian','striker','draw'].includes(state.dataset.lastCombatChoreography||'');
      },null,{timeout:10000});
      const state=await page.locator('#game-state').evaluate(el=>({
        activeLane:el.dataset.activeLane,
        laneOrder:el.dataset.lastLaneOrder,
        choreography:el.dataset.lastCombatChoreography
      }));
      assert.ok(state.laneOrder.startsWith('1'),'first resolved lane must be recorded first');
      assert.ok(['scout','guardian','striker','draw'].includes(state.choreography),
        'first resolved lane must publish its local presentation profile');
      await page.screenshot({path:'browser-evidence/'+label+'-first-impact.png'});
    }
    try{
      // CI hosts may throttle the Phaser animation clock under contention.
      // This still requires the real state transition, never a forced result.
      await page.waitForFunction(()=>{
        const p=document.getElementById('game-state')?.dataset.phase;
        return p==='ready'||p==='finished';
      },null,{timeout:35000});
      const modelStats=await page.locator('#game-state').evaluate(el=>({
        triangles:Number(el.dataset.modelTriangles||0),
        drawCalls:Number(el.dataset.modelDrawCalls||0)
      }));
      assert.ok(modelStats.triangles>0&&modelStats.drawCalls>0,
        'original R34 skinned meshes must render during active Arena gameplay');
    }catch(error){
      const state=await page.locator('#game-state').evaluate(el=>({...el.dataset,text:el.textContent}));
      console.error('ROUND STALL DIAGNOSTIC',JSON.stringify({label,turn,state,errors}));
      await page.screenshot({path:'browser-evidence/'+label+'-stalled-round-'+turn+'.png'});
      throw error;
    }
    if(turn===0){
      assert.ok(['scout','guardian','striker','draw'].includes(
        await page.locator('#game-state').getAttribute('data-last-combat-choreography')
      ),'resolved local lane must select an explicit role choreography');
      await page.screenshot({path:'browser-evidence/'+label+'-after-first-round.png'});
    }
  }
  const phase=await page.locator('#game-state').getAttribute('data-phase');
  assert.equal(phase,'finished','match should complete within 5 rounds');
  const rounds=Number(await page.locator('#game-state').getAttribute('data-round'));
  assert.ok(rounds>=3&&rounds<=5,'round count must be bounded');
  if(viewport.width<600){
    const review=page.locator('#gambit-mobile-match-summary');
    assert.equal(await review.isVisible(),true,
      'mobile players must receive a readable end-of-match learning summary');
    assert.match(await review.textContent(),/MATCH REVIEW/);
    assert.match(await review.textContent(),/STANDOUT|BALANCED/);
    assert.equal(await page.locator('.gambit-mobile-role-group').isVisible(),false,
      'finished match cannot leave disabled fighter selection below debrief');
    assert.equal(await page.locator('.gambit-mobile-commands').isVisible(),false,
      'finished match cannot leave old tactic inputs visible');
    assert.equal(await page.locator('#gambit-mobile-rematch').isVisible(),true,
      'rematch must remain the clear final call to action');
  }
  await page.screenshot({path:'browser-evidence/'+label+'-finished.png'});
  const seedBefore=await page.locator('#game-state').getAttribute('data-practice-seed');
  if(viewport.width<600){
    await page.locator('#gambit-mobile-rematch').click();
  }else{
    const r=await canvas.boundingBox();
    await page.mouse.click(r.x+r.width/2,r.y+r.height*(498/810));
  }
  await page.locator('#game-state[data-phase="intro"][data-round="0"]').waitFor({state:"attached",timeout:5000});
  const seedAfter=await page.locator('#game-state').getAttribute('data-practice-seed');
  assert.notEqual(seedAfter,seedBefore,'rematch loads a different local bot scenario');
  assert.equal(await page.locator('#game-state').getAttribute('data-report-round'),null,
    'rematch must clear previous round report');
  assert.equal(await page.locator('#game-state').getAttribute('data-last-role-effects'),null,
    'rematch must clear previous battle VFX evidence');
  assert.equal(await page.locator('#game-state').getAttribute('data-enemy-formation'),null,
    'rematch must clear previous opponent formation');
  assert.equal(errors.length,0,'no uncaught browser errors: '+errors.join(' / '));
  console.log('PASS '+label+' · complete match in '+rounds+' rounds, rematch reset, no errors');
  passed++;
  await context.close();
}
async function checkTabletLauncherLayout(){
  const context=await browser.newContext({viewport:{width:768,height:1024}});
  try{
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    const response=await page.goto(ROOT,{waitUntil:'networkidle',timeout:35000});
    assert.equal(response.status(),200,'tablet game page should load');
    const bar=page.locator('#gambit-desktop-launcher-bar');
    await bar.waitFor({state:'visible',timeout:10000});
    await page.waitForFunction(()=>document.querySelectorAll('#gambit-desktop-launcher-bar>button').length>=5,
      null,{timeout:8000});
    const layout=await bar.evaluate(el=>{
      const buttons=[...el.querySelectorAll('button')].map(node=>{
        const r=node.getBoundingClientRect();
        return {left:r.left,right:r.right,top:r.top,bottom:r.bottom};
      });
      return {clientWidth:el.clientWidth,scrollWidth:el.scrollWidth,
        overflow:getComputedStyle(el).overflowX,buttons};
    });
    assert.equal(layout.overflow,'auto','tablet toolbar must support horizontal scrolling');
    assert.ok(layout.buttons.length>=5,'tablet toolbar must expose every configured desktop launcher');
    assert.ok(layout.buttons.every(b=>Math.abs(b.top-layout.buttons[0].top)<1),
      'tablet launchers must stay on one row');
    const geometry=await bar.evaluate(el=>{
      const r=el.getBoundingClientRect(),s=getComputedStyle(el);
      return {innerWidth,clientWidth:document.documentElement.clientWidth,
        left:r.left,right:r.right,width:r.width,clientWidthBar:el.clientWidth,
        scrollWidth:el.scrollWidth,
        css:{position:s.position,left:s.left,right:s.right,width:s.width,
          minWidth:s.minWidth,maxWidth:s.maxWidth,overflowX:s.overflowX,transform:s.transform}};
    });
    console.log('TABLET TOOLBAR GEOMETRY '+JSON.stringify(geometry));
    await page.screenshot({path:'browser-evidence/tablet-launcher-toolbar-debug.png'});
    assert.ok(geometry.left>=0&&geometry.right<=768,
      'tablet toolbar container must remain within the viewport: '+JSON.stringify(geometry));
    assert.ok(layout.scrollWidth>=layout.clientWidth,
      'tablet toolbar content must remain horizontally reachable');
    await page.screenshot({path:'browser-evidence/tablet-launcher-toolbar.png'});
    assert.equal(errors.length,0,'no tablet launcher errors: '+errors.join(' / '));
    passed++;
    console.log('PASS tablet launcher toolbar · single-row scroll, no clipping or errors');
  }finally{await context.close();}
}
try{
  await runCase('desktop',{width:1440,height:900});
  await checkTabletLauncherLayout();
  await runCase('mobile',{width:390,height:844});
  console.log('GAMBIT browser pass: '+passed+' viewports');
}finally{await browser.close();}
