const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const {KEY}=require('../outputs/extension/history.js');
async function waitHistory(page,accept){
  const deadline=Date.now()+5000;
  while(Date.now()<deadline){
    const names=await page.evaluate(async key=>(await chrome.storage.local.get(key))[key]||[],KEY);
    if(accept(names))return names;
    await page.waitForTimeout(30);
  }
  throw Error('History did not reach the expected state');
}
(async()=>{
  const root=await fs.mkdtemp(path.resolve('work/history-compat-'));
  const extension=path.join(root,'extension');
  await fs.cp(path.resolve('outputs/extension'),extension,{recursive:true});
  await fs.copyFile(path.resolve('tests/fixtures/legacy-background.js'),path.join(extension,'background.js'));
  let context;
  const launch=async dir=>{
    context=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:true,viewport:{width:500,height:480},args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');await require('./english-fixture.cjs')(context,worker);
    return {worker,url:`chrome-extension://${new URL(worker.url()).host}/popup.html`};
  };
  try{
    for(const advertise of [false,true]){
      const dir=path.join(root,advertise?'partial-worker':'old-worker');
      let {worker,url}=await launch(dir);
      await worker.evaluate(({key,advertise})=>chrome.storage.local.set({[key]:['X-Existing'],'headerly.test.historyReply':advertise}),{key:KEY,advertise});
      let page=await context.newPage();await page.goto(url);
      const name=()=>page.getByLabel('Request header 1 name',{exact:true});
      await name().click();await page.getByRole('option',{name:'X-Existing',exact:true}).waitFor();
      const remember=async text=>{await name().fill(text);await name().press('Tab');await waitHistory(page,names=>names[0]===text)};
      for(let i=1;i<=7;i++)await remember(`X-Recent-${i}`);
      await remember('x-recent-3');
      const expected=['x-recent-3','X-Recent-7','X-Recent-6','X-Recent-5','X-Recent-4','X-Recent-2'];
      assert.deepEqual(await page.evaluate(async key=>(await chrome.storage.local.get(key))[key],KEY),expected);
      assert.equal(await worker.evaluate(()=>globalThis.rememberAttempts),advertise?1:0);
      assert.equal(await page.locator('#error').count(),0);
      assert.equal((await page.evaluate(async()=>chrome.declarativeNetRequest.getSessionRules())).length,0);
      const other=await context.newPage();await other.goto(url);await other.getByLabel('Request header 1 name',{exact:true}).waitFor();
      // Both windows finish names at the same time; history writes must not overwrite one another.
      await Promise.all([page,other].map((p,i)=>p.evaluate(i=>{
        const input=document.querySelector('[data-field="name"]');input.focus();
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,`X-Window-${i}`);
        input.dispatchEvent(new Event('input',{bubbles:true}));input.blur();
      },i)));
      const saved=await waitHistory(page,names=>names.includes('X-Window-0')&&names.includes('X-Window-1'));assert.equal(saved.length,6);
      await context.close();({worker,url}=await launch(dir));page=await context.newPage();await page.goto(url);await name().click();
      assert.deepEqual(await page.getByRole('option').allTextContents(),saved);
      assert.equal(await page.locator('#error').count(),0);
      await context.close();context=null;
      console.log(`PASS ${advertise?'unknown-operation fallback':'legacy get without history'}: existing history, six-name LRU, concurrent popups, restart persistence and no network rules`);
    }
  }finally{await context?.close();await fs.rm(root,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exitCode=1});
