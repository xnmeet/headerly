/* Actual extension interception, consent and subsequent HTTP headers. */
const {chromium}=require('playwright');
const http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const C=require('../extension/core.js'),S=require('../extension/share.js');
(async()=>{
  const requests=[];
  const server=http.createServer((req,res)=>{requests.push({url:req.url,header:req.headers['x-share-test']});res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','text/html');res.end('<title>Share target</title><main>Share target</main>')});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+server.address().port,extension=path.resolve('outputs/extension'),dir=await fs.mkdtemp(path.resolve('work/share-test-'));
  const context=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:true,viewport:{width:800,height:700},deviceScaleFactor:2,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
  await fs.mkdir('work/stage-regression',{recursive:true});
  try{
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');await require('./english-fixture.cjs')(context,worker);
    const root='chrome-extension://'+new URL(worker.url()).host,popup=await context.newPage();await popup.goto(root+'/popup.html');await popup.getByLabel('Request header 1 name',{exact:true}).waitFor();
    const p=C.profile('Shared staging');p.request=[C.row('X-Share-Test','canary')];p.response=[C.row('X-Share-Response','yes')];
    const target=base+'/target?q=1#/original',link=S.encode(p,target).link;
    const recipient=await context.newPage();await recipient.goto(link).catch(e=>{if(!/ERR_ABORTED|interrupted/.test(e.message))throw e});
    await recipient.waitForURL(root+'/popup.html?receive=*');await recipient.getByRole('button',{name:'Enable & open',exact:true}).waitFor({timeout:10000}).catch(async e=>{console.error(await recipient.locator('body').innerText());console.error(await recipient.evaluate(()=>chrome.tabs.getCurrent()));throw e});
    assert.equal(await recipient.getByTestId('share-target').innerText(),target);
    assert(requests.every(r=>!r.header));
    const before=await popup.evaluate(async()=>(await chrome.runtime.sendMessage({type:'headerly:get'})).state);
    await recipient.reload();await recipient.getByRole('button',{name:'Enable & open',exact:true}).waitFor();
    await fs.mkdir('work/stage-regression',{recursive:true});await recipient.screenshot({path:'work/stage-regression/30-share-preview.png',animations:'disabled'});
    const responsePromise=recipient.waitForResponse(r=>r.url()===base+'/target?q=1');
    await recipient.getByRole('button',{name:'Enable & open',exact:true}).click();
    await recipient.waitForURL(target);const response=await responsePromise;
    assert.equal(response.headers()['x-share-response'],'yes');assert.equal(requests.filter(r=>r.url==='/target?q=1').at(-1).header,'canary');
    const after=await popup.evaluate(async()=>(await chrome.runtime.sendMessage({type:'headerly:get'})).state);
    assert.equal(after.profiles.length,before.profiles.length+1);assert.deepEqual(after.profiles[0],before.profiles[0]);
    const other=await context.newPage();await other.goto(base+'/other');assert.equal(requests.at(-1).header,undefined);
    // Sharing from the real popup uses the active site's URL, and clipboard button is usable.
    await recipient.bringToFront();const made=await popup.evaluate(()=>chrome.runtime.sendMessage({type:'headerly:share-create'}));assert(made.ok,made.error);assert.equal(S.decode(made.link).url,target);
    await popup.setViewportSize({width:560,height:480});await popup.getByRole('button',{name:'Share page & headers',exact:true}).click();await popup.getByLabel('Share link',{exact:true}).waitFor();assert.equal(S.decode(await popup.getByLabel('Share link',{exact:true}).inputValue()).url,target);
    await popup.screenshot({path:'work/stage-regression/31-share-dialog.png',animations:'disabled'});
    await popup.getByRole('button',{name:'Copy link',exact:true}).click();await popup.getByRole('button',{name:'Copied',exact:true}).waitFor();
    await recipient.close();await popup.waitForFunction(async()=>(await chrome.runtime.sendMessage({type:'headerly:get'})).state.paused);
    const bad=await context.newPage();await bad.goto(base+'/#__headerly_share=invalid').catch(()=>{});await bad.waitForURL(root+'/popup.html?receive=*');await bad.getByRole('alert').waitFor();assert.equal(await bad.getByRole('button',{name:'Enable & open'}).count(),0);
    await popup.evaluate(()=>chrome.storage.local.set({'headerly.locale':'zh'}));await bad.reload();await bad.getByRole('alert').waitFor();assert.match(await bad.getByRole('alert').innerText(),/分享链接/);
    const closed=bad.waitForEvent('close');await bad.getByRole('button',{name:'取消',exact:true}).click();await closed;
    console.log('PASS share codec, preview/reload, consent-before-apply, first confirmed navigation, response header, tab isolation, original profiles, sender UI, malformed links, Chinese errors and tab-close pause');
  }finally{await context.close();await new Promise(r=>server.close(r));await fs.rm(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
