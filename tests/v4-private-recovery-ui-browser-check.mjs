import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const ROOT='http://127.0.0.1:4173';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
async function verify(viewport,label){
  const context=await browser.newContext({
    viewport,isMobile:viewport.width<600,hasTouch:viewport.width<600
  });
  try{
    const page=await context.newPage();
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      const calls=[];
      const account='0x'+'1'.repeat(40);
      const wallet={
        async request({method}){
          calls.push(method);
          if(method==='eth_requestAccounts')return [account];
          if(method==='eth_chainId')return '0xaa36a7';
          if(method==='eth_accounts')return [account];
          throw Error('Unexpected wallet RPC '+method);
        },
        on(){},
        removeListener(){}
      };
      Object.defineProperty(window,'ethereum',{value:wallet,configurable:true});
      window.__v4RecoveryWalletCalls=calls;
    });
    const response=await page.goto(ROOT,{waitUntil:'networkidle',timeout:45000});
    assert.equal(response.status(),200);
    const launch=page.locator('#gambit-v4-private-recovery-open');
    await launch.waitFor({state:'visible',timeout:15000});
    assert.deepEqual(await page.evaluate(()=>window.__v4RecoveryWalletCalls),[],
      'page load must not request accounts, sign or send');
    await launch.click();
    const overlay=page.locator('#gambit-v4-private-recovery-overlay');
    assert.equal(await overlay.isVisible(),true);
    assert.equal(await launch.getAttribute('aria-expanded'),'true');
    assert.match(await overlay.textContent(),/contract-wide for one day, not single-handle scoped/i);
    assert.match(await overlay.textContent(),/never creates a match or sends a transaction/i);
    assert.equal(await page.locator('#gambit-v4-recovery-run').isDisabled(),true,
      'private recovery remains disabled until a participant and active match are checked');
    assert.deepEqual(await page.evaluate(()=>window.__v4RecoveryWalletCalls),[],
      'opening the panel must not request wallet permissions');
    await page.locator('#gambit-v4-recovery-wallet').selectOption({index:1});
    assert.deepEqual(await page.evaluate(()=>window.__v4RecoveryWalletCalls),[],
      'selecting a wallet must not request account access');
    await page.locator('#gambit-v4-recovery-connect').click();
    await page.getByText(/Connected · 0x1111111111111111111111111111111111111111 · Ethereum Sepolia/).waitFor();
    assert.deepEqual(await page.evaluate(()=>window.__v4RecoveryWalletCalls),
      ['eth_requestAccounts','eth_chainId','eth_accounts'],
      'account access must happen only after explicit CONNECT');
    assert.equal(await page.locator('#gambit-v4-recovery-run').isDisabled(),true,
      'no active match has been inspected');
    await page.locator('#gambit-v4-recovery-close').click();
    assert.equal(await overlay.isVisible(),false);
    await launch.click();
    assert.equal(await overlay.isVisible(),true);
    assert.deepEqual(await page.evaluate(()=>window.__v4RecoveryWalletCalls),
      ['eth_requestAccounts','eth_chainId','eth_accounts'],
      'reopening the panel must not silently reconnect or sign');
    assert.equal(errors.length,0,'no uncaught browser errors: '+errors.join(' / '));
    console.log('GAMBIT_V4_PRIVATE_RECOVERY_UI '+JSON.stringify({
      viewport:label,explicitConnectOnly:true,contractScopeDisclosed:true,
      activeMatchRequired:true,signatures:0,transactions:0,browserErrors:0
    }));
  }finally{await context.close();}
}
try{
  await verify({width:1440,height:900},'desktop');
  await verify({width:390,height:844},'mobile');
}finally{await browser.close();}
