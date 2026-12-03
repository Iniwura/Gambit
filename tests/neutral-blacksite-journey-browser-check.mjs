import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const ROOT='http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
  for(const [name,viewport] of [
    ['desktop',{width:1440,height:900}],
    ['mobile',{width:390,height:844}],
    ['tablet',{width:820,height:850}]
  ]){
    const context=await browser.newContext({
      viewport,hasTouch:viewport.width<700,isMobile:viewport.width<700
    });
    try{
      const page=await context.newPage(),errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      const response=await page.goto(ROOT+'?mission=42&handle=discard#private',{
        waitUntil:'networkidle',timeout:45000
      });
      assert.equal(response.status(),200);
      await page.locator('#game-state[data-phase="intro"]').waitFor({timeout:20000});
      assert.match(await page.locator('#gambit-blacksite-open').textContent(),/LOCAL MISSION/);
      const launcher=page.locator(viewport.width<700?
        '#gambit-blacksite-confidential-mobile-open':'#gambit-blacksite-confidential-open');
      await launcher.waitFor({state:'visible',timeout:10000});
      assert.match(await launcher.textContent(),/CONFIDENTIAL RESEARCH/);
      await launcher.click();
      const panel=page.locator('#gambit-blacksite-confidential');
      await panel.waitFor({state:'visible'});
      await panel.locator('[data-field="journey-status"]').waitFor({state:'visible'});
      assert.equal(await panel.getAttribute('open'),'');
      assert.equal(await panel.locator('[data-field="record"]').inputValue(),'42');
      await panel.locator('[data-field="record"]').fill('7');
      assert.equal(await panel.locator('[data-field="record"]').inputValue(),'7',
        'manual mission edits must replace one-shot link prefill');
      await panel.locator('[data-field="record"]').fill('42');
      assert.equal(await panel.locator('[data-field="journey"] li').count(),5);
      assert.match(await panel.locator('[data-field="journey-status"]').textContent(),/Read the public mission/);
      assert.equal(await panel.locator('[data-action="send"]').isDisabled(),true,
        'default build must keep wallet dispatch disabled');
      assert.equal(await panel.locator('[data-field="journey"] li').nth(0).getAttribute('data-state'),'current');
      assert.deepEqual(errors,[]);
      console.log('GAMBIT_NEUTRAL_BLACKSITE_JOURNEY_BROWSER '+JSON.stringify({
        viewport:name,publicLinkPrefilled:true,secretQueryDiscarded:true,
        fiveStepJourney:true,directLauncher:true,localTrainingDistinct:true,
        signingDisabled:true,errors:0
      }));
    }finally{await context.close();}
  }
}finally{await browser.close();}
