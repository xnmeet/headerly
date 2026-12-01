const {chromium}=require('playwright'),fs=require('node:fs/promises'),path=require('node:path');
const C=require('../outputs/extension/core.js');
(async()=>{
  const out=path.resolve('outputs/store');await fs.mkdir(out,{recursive:true});
  const extension=path.resolve('outputs/extension');
  const context=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,viewport:{width:500,height:480},deviceScaleFactor:2,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
  let browser;
  try{
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
    const popup=await context.newPage();await popup.goto(`chrome-extension://${new URL(worker.url()).host}/popup.html`);await popup.locator('#app').waitFor();
    const state=C.fresh(),p=state.profiles[0];p.name='API Staging';p.request=[C.row('X-Environment','staging'),C.row('X-Debug','1')];p.request[1].enabled=false;p.response=[C.row('Cache-Control','no-store')];state.profiles.push(C.profile('DEV Local'),C.profile('PROD Live'));
    const update=async()=>{await popup.evaluate(async state=>{const old=await chrome.runtime.sendMessage({type:'headerly:get'});const reply=await chrome.runtime.sendMessage({type:'headerly:update',state,revision:old.state.revision,apply:true});if(!reply.ok)throw Error(reply.error)},state);await popup.reload();await popup.locator('#app').waitFor()};
    await update();await popup.screenshot({path:path.join(out,'popup-dark.png'),animations:'disabled'});
    p.filters=[{id:C.id(),type:'include',value:'https://api.example.com/*',enabled:true},{id:C.id(),type:'exclude',value:'https://api.example.com/private/*',enabled:true}];await update();await popup.screenshot({path:path.join(out,'popup-filters.png'),animations:'disabled'});
    await popup.evaluate(()=>chrome.storage.local.set({'headerly.theme':'light'}));await popup.reload();await popup.locator('#app').waitFor();await popup.screenshot({path:path.join(out,'popup-light.png'),animations:'disabled'});
    browser=await chromium.launch({channel:'chromium'});const page=await browser.newPage({viewport:{width:1280,height:800},deviceScaleFactor:1});
    const icon=await fs.readFile(path.join(extension,'icons/source.svg'),'utf8');
    const screens=[['01-headers.png','popup-dark.png','HEADERS, SIMPLIFIED.','Edit. Enable.\nGet back to work.','Request and response headers,\nright in your browser toolbar.'],['02-filters.png','popup-filters.png','ONLY WHERE YOU NEED IT.','Choose your scope.','Include and exclude URLs.\nSwitch profiles in one click.'],['03-light-theme.png','popup-light.png','YOUR WORKSPACE. YOUR THEME.','Light or dark.\nAlways focused.','A compact popup.\nEnglish and Chinese.']];
    for(const [file,shot,kicker,title,sub] of screens){
      const data=(await fs.readFile(path.join(out,shot))).toString('base64');
      await page.setContent(`<html><style>*{box-sizing:border-box}body{margin:0;background:#242321;color:#fff2df;font-family:-apple-system,BlinkMacSystemFont,Arial,sans-serif}.copy{position:absolute;left:64px;top:80px;width:490px}.brand{display:flex;align-items:center;gap:16px;font-size:28px;font-weight:600}.brand svg{width:52px;height:52px}.kicker{margin-top:98px;color:#ff8a00;font-size:13px;letter-spacing:2px}h1{font-size:51px;line-height:1.12;letter-spacing:-1.6px;margin:24px 0;white-space:pre-line}p{font-size:21px;line-height:1.5;color:#bdb4a6;white-space:pre-line}.shot{position:absolute;right:44px;top:84px;width:625px;height:600px;border:1px solid #514d47;box-shadow:0 22px 60px #0005}.foot{position:absolute;left:64px;bottom:56px;font-size:14px;color:#bdb4a6}</style><div class="copy"><div class="brand">${icon}Headerly</div><div class="kicker">${kicker}</div><h1>${title}</h1><p>${sub}</p></div><img class="shot" src="data:image/png;base64,${data}"><div class="foot">Local profiles · No account required</div></html>`);
      await page.screenshot({path:path.join(out,file)});
    }
    for(const [file,width,height] of [['promo-440x280.png',440,280],['marquee-1400x560.png',1400,560]]){
      await page.setViewportSize({width,height});await page.setContent(`<html><style>*{box-sizing:border-box}body{margin:0;background:#242321;color:#fff2df;font-family:-apple-system,BlinkMacSystemFont,Arial,sans-serif;display:flex;height:100vh;align-items:center;justify-content:center}.wrap{text-align:center}svg{width:${width===440?56:86}px;height:auto}h1{font-size:${width===440?38:76}px;margin:12px 0 8px;letter-spacing:-1px}p{font-size:${width===440?15:28}px;margin:0;color:#bdb4a6}.line{height:3px;width:40px;margin:18px auto 0;background:#ff8a00;border-radius:4px}</style><div class="wrap">${icon}<h1>Headerly</h1><p>HTTP headers. Simply edited.</p><div class="line"></div></div></html>`);await page.screenshot({path:path.join(out,file)});
    }
    await page.setViewportSize({width:128,height:128});await page.setContent(`<html><body style="margin:0;background:transparent;padding:16px">${icon.replace('width="128" height="128"','width="96" height="96"')}</body></html>`);await page.screenshot({path:path.join(out,'icon-128.png'),omitBackground:true});
    console.log('Generated 3 store screenshots, promo, marquee and padded store icon in outputs/store');
  }finally{await context.close();await browser?.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
