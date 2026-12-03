import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const root='http://127.0.0.1:4173';
async function selectCanvas(page,x,y){
  const bounds=await page.locator('#app canvas:not(#gambit-model-layer)').boundingBox();
  assert.ok(bounds,'Phaser canvas is required');
  await page.mouse.click(bounds.x+bounds.width*x/1440,bounds.y+bounds.height*y/810);
}
async function run(viewport){
  const ctx=await browser.newContext({viewport,isMobile:viewport.width<600,hasTouch:viewport.width<600});
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  const response=await page.goto(root,{waitUntil:'networkidle',timeout:35000});
  assert.equal(response.status(),200);
  await page.locator('#game-state[data-phase="intro"]').waitFor({timeout:15000});
  await page.locator('#game-state[data-models-ready="true"][data-model-actors="6"]')
    .waitFor({timeout:45000});
  const anchorReadiness=await state.evaluate(el=>({
    total:Number(el.dataset.weaponAnchorActors||0),
    scout:Number(el.dataset.weaponScoutActors||0),
    guardian:Number(el.dataset.weaponGuardianActors||0),
    striker:Number(el.dataset.weaponStrikerActors||0),
    rigActors:Number(el.dataset.weaponAnchorRigActors||0),
    publishCount:Number(el.dataset.weaponAnchorPublishCount||0),
    failures:el.dataset.weaponAnchorFailures||''
  }));
  console.log('GAMBIT_SQUAD_WEAPON_ANCHORS',JSON.stringify(anchorReadiness));
  assert.deepEqual({total:anchorReadiness.total,scout:anchorReadiness.scout,guardian:anchorReadiness.guardian,striker:anchorReadiness.striker},
    {total:6,scout:2,guardian:2,striker:2},
    'both factions must have all original role-specific weapon anchors: '+JSON.stringify(anchorReadiness));
  assert.equal(anchorReadiness.rigActors,6,'all six local actor clones must construct weapon rigs: '+JSON.stringify(anchorReadiness));
  assert.ok(anchorReadiness.publishCount>=6,'all six rig readiness results must be published: '+JSON.stringify(anchorReadiness));
  assert.equal(anchorReadiness.failures,'','no original rig anchor may be missing: '+JSON.stringify(anchorReadiness));
  const mobile=viewport.width<600;
  const sfxToggle=page.locator('#gambit-sfx-toggle');
  assert.equal(await sfxToggle.getAttribute('aria-pressed'),'false','SFX starts disabled');
  await sfxToggle.click();
  assert.equal(await sfxToggle.getAttribute('aria-pressed'),'true','SFX enables only after explicit user action');
  // Player-selected bot personality is a real gameplay option, not decoration.
  if(mobile)await page.locator('.gambit-mobile-style').nth(2).click();
  else await selectCanvas(page,923,447);
  assert.equal(await page.locator('#game-state').getAttribute('data-opponent-style'),'volatile');
  if(mobile)await page.locator('#gambit-mobile-enter').click();
  else await selectCanvas(page,720,496);
  await page.locator('#game-state[data-phase="ready"]').waitFor({timeout:8000});
  const state=page.locator('#game-state');
  assert.equal(await state.getAttribute('data-practice-mode'),'three-role-squad');
  assert.equal(await state.getAttribute('data-fighter-plans'),'3');
  assert.equal(await state.getAttribute('data-selected-role'),'SCOUT');
  assert.equal(await state.getAttribute('data-selected-base'),'2');
  // Set each role to FLANK / STRIKE-trigger / STRIKE-response. Against the
  // deterministic volatile bot this creates visible, settled Strike wins for
  // different original rigs without forcing or editing match outcomes.
  if(mobile)await page.locator('.gambit-mobile-role').nth(1).click();
  else await selectCanvas(page,470,653);
  assert.equal(await state.getAttribute('data-selected-role'),'GUARDIAN');
  assert.equal(await state.getAttribute('data-selected-base'),'1');
  if(mobile)await page.locator('.gambit-mobile-action-group').nth(0).locator('button').nth(2).click();
  else await selectCanvas(page,318,755);
  assert.equal(await state.getAttribute('data-selected-base'),'2');
  if(mobile)await page.locator('.gambit-mobile-action-group').nth(1).locator('button').nth(0).click();
  else await selectCanvas(page,468,755);
  assert.equal(await state.getAttribute('data-selected-trigger'),'0');
  if(mobile)await page.locator('.gambit-mobile-action-group').nth(2).locator('button').nth(0).click();
  else await selectCanvas(page,853,755);
  assert.equal(await state.getAttribute('data-selected-response'),'0');

  // Changing Guardian must not mutate Scout's independent plan.
  if(mobile)await page.locator('.gambit-mobile-role').nth(0).click();
  else await selectCanvas(page,165,653);
  assert.equal(await state.getAttribute('data-selected-role'),'SCOUT');
  assert.equal(await state.getAttribute('data-selected-base'),'2');
  assert.equal(await state.getAttribute('data-selected-trigger'),'0');
  assert.equal(await state.getAttribute('data-selected-response'),'1');
  if(mobile)await page.locator('.gambit-mobile-action-group').nth(2).locator('button').nth(0).click();
  else await selectCanvas(page,853,755);
  assert.equal(await state.getAttribute('data-selected-response'),'0');

  // Change Striker independently, then return to Guardian and confirm all
  // three saved fields are still intact.
  if(mobile)await page.locator('.gambit-mobile-role').nth(2).click();
  else await selectCanvas(page,775,653);
  assert.equal(await state.getAttribute('data-selected-role'),'STRIKER');
  if(mobile)await page.locator('.gambit-mobile-action-group').nth(0).locator('button').nth(2).click();
  else await selectCanvas(page,318,755);
  if(mobile)await page.locator('.gambit-mobile-action-group').nth(1).locator('button').nth(0).click();
  else await selectCanvas(page,468,755);
  if(mobile)await page.locator('.gambit-mobile-action-group').nth(2).locator('button').nth(0).click();
  else await selectCanvas(page,853,755);
  assert.equal(await state.getAttribute('data-selected-base'),'2');
  assert.equal(await state.getAttribute('data-selected-trigger'),'0');
  assert.equal(await state.getAttribute('data-selected-response'),'0');
  if(mobile)await page.locator('.gambit-mobile-role').nth(1).click();
  else await selectCanvas(page,470,653);
  assert.equal(await state.getAttribute('data-selected-base'),'2');
  assert.equal(await state.getAttribute('data-selected-trigger'),'0');
  assert.equal(await state.getAttribute('data-selected-response'),'0');
  if(mobile)await page.locator('.gambit-mobile-formation').nth(mobile?0:1).click();
  else await selectCanvas(page,1165,653);
  assert.equal(await state.getAttribute('data-formation'),mobile?'HOLD':'PIVOT');
  if(mobile)await page.locator('#gambit-mobile-lock').click();
  else await selectCanvas(page,1261,754);
  await page.locator('#game-state[data-phase="resolving"]').waitFor({timeout:7000});
  assert.equal(await state.getAttribute('data-last-lane-count'),'3','all three fighters resolved');
  // Wait for the lane callbacks or the round transition. If presentation is
  // skipped, report the complete persistent state rather than a blind timeout.
  try{
    await page.waitForFunction(()=>{
      const d=document.getElementById('game-state')?.dataset;
      return d?.lastLaneOrder==='123'||d?.phase==='ready'||d?.phase==='finished';
    },null,{timeout:15000});
  }catch(error){
    const diagnostic=await state.evaluate(el=>({...el.dataset}));
    console.error('SQUAD_LANE_DIAGNOSTIC '+JSON.stringify({viewport:viewport.width,state:diagnostic,errors}));
    await page.screenshot({path:'browser-evidence/squad-lane-timeout-'+viewport.width+'.png'});
    throw error;
  }
  const effects=await state.evaluate(el=>({
    starts:Number(el.dataset.roleEffectStarts||0),
    callbacks:Number(el.dataset.laneCallbackStarts||0),
    completedCallbacks:Number(el.dataset.laneCallbackCompletes||0),
    effectErrors:Number(el.dataset.roleEffectErrors||0),
    weaponAnchors:Number(el.dataset.weaponAnchorActors||0),
    scoutAnchors:Number(el.dataset.weaponScoutActors||0),
    guardianAnchors:Number(el.dataset.weaponGuardianActors||0),
    strikerAnchors:Number(el.dataset.weaponStrikerActors||0),
    weaponCueStarts:Number(el.dataset.weaponCueStarts||0),
    weaponCueFailures:Number(el.dataset.weaponCueFailures||0),
    weaponCueRoles:(el.dataset.weaponCueRoles||'').split(',').filter(Boolean),
    weaponAudioEnabled:el.dataset.weaponAudioEnabled==='true',
    weaponAudioCueRequests:Number(el.dataset.weaponAudioCueRequests||0),
    weaponAudioCuePlays:Number(el.dataset.weaponAudioCuePlays||0),
    timerSource:el.dataset.practiceTimerSource,
    clockPaused:el.dataset.sceneClockPaused,
    lanes:el.dataset.lastLaneOrder||'',
    completed:el.dataset.lastRoleEffects||'',
    phase:el.dataset.phase
  }));
  assert.equal(effects.lanes,'123',
    'all three delayed lane presentations must execute in order: '+JSON.stringify(effects));
  assert.equal(effects.completed,'3',
    'the final lane must publish the completion marker: '+JSON.stringify(effects));
  assert.equal(effects.starts,3,
    'each lane must invoke its role-specific effect: '+JSON.stringify(effects));
  assert.equal(effects.callbacks,3,'all three wall-clock lane callbacks must start: '+JSON.stringify(effects));
  assert.equal(effects.completedCallbacks,3,'all three lane callbacks must complete: '+JSON.stringify(effects));
  assert.equal(effects.effectErrors,0,'no role presentation may fail: '+JSON.stringify(effects));
  assert.equal(effects.weaponAnchors,6,'both factions must expose all six bone-anchored weapon rigs: '+JSON.stringify(effects));
  assert.deepEqual([effects.scoutAnchors,effects.guardianAnchors,effects.strikerAnchors],[2,2,2],
    'each original role anchor must be instantiated for both factions: '+JSON.stringify(effects));
  assert.ok(effects.weaponCueStarts>=2,'settled Strike wins must trigger real weapon effects: '+JSON.stringify(effects));
  assert.equal(effects.weaponCueFailures,0,'all triggered Strike effects must find their original rig anchors: '+JSON.stringify(effects));
  assert.equal(effects.weaponAudioEnabled,true,'audio remains explicitly enabled after opt-in');
  assert.ok(effects.weaponAudioCueRequests>=effects.weaponCueStarts,
    'each successful Strike effect must request its matching optional sound cue: '+JSON.stringify(effects));
  const expectedCueRoles=mobile?['guardian','striker']:['scout','striker'];
  for(const role of expectedCueRoles)assert.ok(effects.weaponCueRoles.includes(role),
    'expected bone-anchored '+role+' Strike cue: '+JSON.stringify(effects));
  await page.waitForFunction(()=>{
    const phase=document.getElementById('game-state')?.dataset.phase;
    return phase==='ready'||phase==='finished';
  },null,{timeout:25000});
  assert.equal(await state.getAttribute('data-report-round'),'1',
    'post-round Phaser debrief must be created from actual resolution');
  assert.equal(await state.getAttribute('data-active-lane'),null,
    'all temporary combat focus must clear before the next round');
  assert.equal(errors.length,0,'no browser errors: '+errors.join('; '));
  await ctx.close();
  console.log('PASS independent 3-role squad controls and 3-lane resolution at '+viewport.width+'px');
}
try{
  await run({width:1440,height:900});
  await run({width:390,height:844});
}finally{await browser.close();}
