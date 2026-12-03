const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict'),http=require('node:http');
const C=require('../extension/core.js');
(async()=>{
  const server=http.createServer((req,res)=>{
    if(req.url==='/echo'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(req.headers));return}
    if(req.url==='/blocked')res.setHeader('Content-Security-Policy',"frame-src 'none'");
    res.setHeader('Content-Type','text/html');
    res.end(`<!doctype html><html><head><style>
      body{margin:0;background:#e9edf2;color:#243044;font:16px Arial}
      main{max-width:540px;margin:80px 60px;min-height:1400px}h1{font-size:38px;letter-spacing:-1px}
      button{padding:12px 20px;border-radius:12px;border:0;background:#273b50;color:white}
      div,iframe{background:magenta!important;color:lime!important;font-size:80px!important;width:15px!important;height:15px!important;position:absolute!important;transform:rotate(15deg)!important}
      div::backdrop{background:red!important}html{transform:translateZ(0)}
    </style></head><body><main><p>DEVELOPER WORKSPACE</p><h1>Build with your own headers.</h1><p>This page keeps its layout, styles and scrolling while Headerly opens in an isolated floating panel.</p><button id="page-button" onclick="this.dataset.clicks=Number(this.dataset.clicks||0)+1">Page action</button></main></body></html>`);
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  await fs.mkdir('work',{recursive:true});const dir=await fs.mkdtemp(path.resolve('work/opening-'));
  const extension=path.resolve('outputs/extension');let context;
  await fs.mkdir('work/stage-regression',{recursive:true});
  try{
    context=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:true,viewport:{width:1100,height:760},deviceScaleFactor:2,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
    await require('./english-fixture.cjs')(context,worker);
    const popup=await context.newPage();await popup.goto(`chrome-extension://${new URL(worker.url()).host}/popup.html`);await popup.locator('#app').waitFor();
    await popup.getByRole('button',{name:'More actions',exact:true}).click();
    await popup.getByRole('menuitem',{name:'Opening mode',exact:true}).hover();
    await popup.getByRole('menuitemradio',{name:'Page overlay',exact:true}).click();
    await popup.waitForFunction(async()=>(await chrome.storage.local.get('headerly.openMode'))['headerly.openMode']==='overlay');
    const state=C.fresh();state.profiles[0].name='API Staging';state.profiles[0].request=[C.row('X-Debug','true'),C.row('X-Environment','staging')];state.profiles.push(C.profile('Local'));
    await popup.evaluate(async state=>{const old=await chrome.runtime.sendMessage({type:'headerly:get'});const reply=await chrome.runtime.sendMessage({type:'headerly:update',state,revision:old.state.revision,apply:true});if(!reply.ok)throw Error(reply.error)},state);
    const page=await context.newPage();await page.goto(base);await page.bringToFront();
    const tabId=await worker.evaluate(async base=>(await chrome.tabs.query({})).find(tab=>tab.url===base+'/').id,base);
    const geometry=()=>page.evaluate(()=>({rect:document.querySelector('main').getBoundingClientRect().toJSON(),height:document.documentElement.scrollHeight,bodyOverflow:getComputedStyle(document.body).overflow}));
    const before=await geometry();
    const open=async()=>{
      await worker.evaluate(async id=>{await launcherReady;await launcher.toggle(await chrome.tabs.get(id))},tabId);
      await page.waitForFunction(()=>!!document.querySelector('[data-headerly-overlay]'));
      const frame=await new Promise((resolve,reject)=>{const start=Date.now();const poll=()=>{const f=page.frames().find(f=>f.url().includes('/overlay.html#'));if(f)resolve(f);else if(Date.now()-start>10000)reject(Error('No overlay frame'));else setTimeout(poll,50)};poll()});
      await frame.locator('#app').waitFor();
      await page.waitForFunction(()=>document.querySelector('[data-headerly-overlay]')?.dataset.phase==='open');return frame;
    };
    let frame=await open();
    assert.deepEqual(await geometry(),before);
    const host=page.locator('[data-headerly-overlay]'),rect=await host.boundingBox();
    assert.equal(rect.x,320);assert.equal(rect.y,12);assert.equal(rect.width,560);assert.equal(rect.height,480);
    assert.equal(await host.evaluate(el=>el.shadowRoot),null);
    const style=await frame.getByLabel('Request header 1 value',{exact:true}).evaluate(el=>({font:getComputedStyle(el).fontSize,color:getComputedStyle(el).color,bg:getComputedStyle(el).backgroundColor}));
    const nativeFont=await popup.getByLabel('Request header 1 value',{exact:true}).evaluate(el=>getComputedStyle(el).fontSize);
    assert.equal(style.font,nativeFont);assert.notEqual(style.bg,'rgb(255, 0, 255)');
    await frame.getByLabel('Request header 1 value',{exact:true}).fill('enabled');await frame.getByLabel('Request header 1 value',{exact:true}).press('Enter');
    await page.waitForFunction(async()=>{const r=await fetch('/echo');return (await r.json())['x-debug']==='enabled'});
    await frame.evaluate(()=>document.fonts.ready);
    await page.mouse.move(560,700);
    await page.screenshot({path:path.resolve('work/stage-regression/28-page-overlay.png'),animations:'disabled'});
    await frame.getByRole('button',{name:'More actions',exact:true}).click();await frame.getByRole('menuitem',{name:'Opening mode',exact:true}).hover();
    await frame.getByRole('menuitemradio',{name:'Page overlay',exact:true}).waitFor();
    const menuSize=await frame.getByRole('menuitemradio',{name:'Page overlay',exact:true}).evaluate(el=>({font:getComputedStyle(el).fontSize,height:getComputedStyle(el).height}));
    assert.equal(menuSize.font,'11px');assert.equal(menuSize.height,'24px');
    await page.screenshot({path:path.resolve('work/stage-regression/29-opening-mode.png'),animations:'disabled'});
    await host.screenshot({path:path.resolve('work/stage-regression/32-compact-submenu.png'),animations:'disabled'});
    await frame.locator('body').press('Escape');assert.equal(await host.count(),1);
    await frame.locator('body').press('Escape');
    await frame.getByRole('button',{name:'Share page & headers',exact:true}).click();
    await frame.getByLabel('Share link',{exact:true}).waitFor();
    assert((await frame.getByLabel('Share link',{exact:true}).inputValue()).startsWith(base+'/'));
    assert.deepEqual(await geometry(),before);
    await page.keyboard.press('Escape');await frame.getByRole('dialog').waitFor({state:'detached'});assert.equal(await host.count(),1);
    await frame.getByLabel('Request header 1 value',{exact:true}).fill('saved-on-dismiss');
    await page.getByRole('button',{name:'Page action'}).click();await host.waitFor({state:'detached'});
    assert.equal(await page.locator('#page-button').getAttribute('data-clicks'),'1');
    await page.waitForFunction(async()=>{const r=await fetch('/echo');return (await r.json())['x-debug']==='saved-on-dismiss'});
    frame=await open();await frame.getByRole('button',{name:'Close panel',exact:true}).click();await host.waitFor({state:'detached'});
    frame=await open();await frame.getByLabel('Request header 1 value',{exact:true}).focus();await page.keyboard.press('Escape');await host.waitFor({state:'detached'});
    frame=await open();await worker.evaluate(async id=>launcher.toggle(await chrome.tabs.get(id)),tabId);await host.waitFor({state:'detached'});
    frame=await open();await frame.getByLabel('Request header 1 value',{exact:true}).fill('saved-on-tab-switch');
    const another=await context.newPage();await another.goto(base+'/another');await another.bringToFront();
    await host.waitFor({state:'detached'});await page.bringToFront();assert.equal(await host.count(),0);
    await page.waitForFunction(async()=>{const r=await fetch('/echo');return (await r.json())['x-debug']==='saved-on-tab-switch'});
    await another.close();
    await page.emulateMedia({reducedMotion:'reduce'});frame=await open();
    await frame.getByRole('button',{name:'Close panel',exact:true}).click();await host.waitFor({state:'detached'});
    await page.emulateMedia({reducedMotion:'no-preference'});
    // Switching from inside the overlay must save and remove it before exposing native popup.
    frame=await open();await frame.getByLabel('Request header 1 value',{exact:true}).fill('saved-on-mode-switch');
    await frame.getByRole('button',{name:'More actions',exact:true}).click();
    await frame.getByRole('menuitem',{name:'Opening mode',exact:true}).hover();
    await frame.getByRole('menuitemradio',{name:'Browser popup',exact:true}).click();
    await host.waitFor({state:'detached'});
    assert.equal(await worker.evaluate(async id=>(await chrome.storage.session.get('headerly.overlay.'+id))['headerly.overlay.'+id],tabId),undefined);
    await popup.waitForFunction(async id=>(await chrome.action.getPopup({tabId:id})).endsWith('popup.html'),tabId);
    assert.match(await worker.evaluate(async id=>chrome.action.getPopup({tabId:id}),tabId),/popup.html$/);
    await page.waitForFunction(async()=>{const r=await fetch('/echo');return (await r.json())['x-debug']==='saved-on-mode-switch'});
    await popup.bringToFront();await popup.reload();await popup.locator('#app').waitFor();
    assert.equal(await popup.getByLabel('Request header 1 value',{exact:true}).inputValue(),'saved-on-mode-switch');
    await popup.getByRole('button',{name:'More actions',exact:true}).click();await popup.getByRole('menuitem',{name:'Opening mode',exact:true}).hover();await popup.getByRole('menuitemradio',{name:'Page overlay',exact:true}).click();
    await page.bringToFront();
    // A page embedding the public entry without a valid token cannot access the editor.
    const badNavigation=page.waitForEvent('framenavigated',{predicate:f=>f.url().endsWith('#forged')});
    await page.evaluate(src=>{const el=document.createElement('iframe');el.src=src;document.body.append(el)},`chrome-extension://${new URL(worker.url()).host}/overlay.html#forged`);
    const bad=await badNavigation;
    await bad.getByText('This panel has expired. Reopen Headerly.',{exact:true}).waitFor();assert.equal(await bad.locator('#app').count(),0);
    await page.goto(base);frame=await open();await page.setViewportSize({width:390,height:380});
    assert.equal((await host.boundingBox()).width,366);assert.equal((await host.boundingBox()).height,356);
    assert.equal(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    await page.goto(base+'/next');assert.equal(await host.count(),0);
    const restricted=await context.newPage();await restricted.goto('chrome://extensions');await restricted.bringToFront();
    assert.match(await worker.evaluate(async()=>{const [tab]=await chrome.tabs.query({active:true,currentWindow:true});await launcher.tab(tab);return chrome.action.getPopup({tabId:tab.id})}),/popup.html$/);
    await page.bringToFront();await page.goto(base+'/blocked');
    // Chromium permits an extension-owned iframe even under this page's frame-src CSP.
    frame=await open();await frame.locator('#app').waitFor();
    await frame.getByRole('button',{name:'Close panel',exact:true}).click();await host.waitFor({state:'detached'});
    // Switch back using the same menu; configuration remains shared with native popup.
    await popup.bringToFront();await popup.reload();await popup.locator('#app').waitFor();
    assert.equal(await popup.getByLabel('Request header 1 value',{exact:true}).inputValue(),'saved-on-mode-switch');
    await popup.getByRole('button',{name:'More actions',exact:true}).click();await popup.getByRole('menuitem',{name:'Opening mode',exact:true}).hover();await popup.getByRole('menuitemradio',{name:'Browser popup',exact:true}).click();
    await popup.waitForFunction(async id=>(await chrome.action.getPopup({tabId:id})).endsWith('popup.html'),tabId);
    assert.match(await worker.evaluate(async id=>chrome.action.getPopup({tabId:id}),tabId),/popup.html$/);
    console.log('PASS mode menu, hostile CSS isolation, no layout shift, real request edits, outside click, Escape, close, toggle, forged frame rejection, small viewport, navigation cleanup and native fallback');
    await worker.evaluate(()=>launcher.setMode('overlay'));await page.bringToFront();frame=await open();
    await page.evaluate(()=>{window.headerlyTestKeys=0;document.addEventListener('keydown',()=>window.headerlyTestKeys++)});
    await frame.getByRole('button',{name:'Switch profile: API Staging',exact:true}).click();
    await page.keyboard.press('Delete');
    await frame.getByRole('button',{name:'Switch profile: API Staging',exact:true}).waitFor({state:'detached'});
    assert.equal(await frame.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Switch profile: Local');
    assert.equal(await page.evaluate(()=>window.headerlyTestKeys),0);
    await page.getByRole('button',{name:'Page action'}).focus();await page.keyboard.press('Backspace');
    assert.equal(await page.evaluate(()=>window.headerlyTestKeys),1);
    assert.equal(await frame.getByRole('navigation',{name:'Profiles',exact:true}).getByRole('button').count(),1);
    console.log('PASS overlay profile deletion keeps focus inside the rail and leaves host-page keyboard events untouched');
  }finally{await context?.close();await fs.rm(dir,{recursive:true,force:true});await new Promise(resolve=>server.close(resolve))}
})().catch(error=>{console.error(error);process.exitCode=1});
