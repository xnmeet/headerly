const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const C=require('../outputs/extension/core.js');
(async()=>{
  await fs.mkdir('work',{recursive:true});
  const dir=await fs.mkdtemp(path.resolve('work/theme-')),extension=path.resolve('outputs/extension');
  let context,page,url;
  const launch=async()=>{
    context=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:true,viewport:{width:500,height:480},deviceScaleFactor:2,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
    await require('./english-fixture.cjs')(context,worker);
    url=`chrome-extension://${new URL(worker.url()).host}/popup.html`;
    page=await context.newPage();await page.goto(url);await page.locator('#app').waitFor();
  };
  const switchTheme=async name=>{
    await page.getByRole('button',{name:'More actions',exact:true}).click();
    await page.getByRole('menuitem',{name:'Theme',exact:true}).hover();
    await page.getByRole('menuitemradio',{name,exact:true}).click();
    await page.waitForFunction(theme=>document.documentElement.dataset.theme===theme,name.toLowerCase());
    await page.locator('h1').click();await page.mouse.move(490,470);
    await page.waitForFunction(()=>!document.querySelector('[role="tooltip"]'));
  };
  const checkContrast=async()=>{
    const ratios=await page.evaluate(()=>{
      const lum=color=>{const rgb=color.match(/[\d.]+/g).slice(0,3).map(Number).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
      const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
      const field=document.querySelector('[aria-label="Request header 1 value"]'),input=getComputedStyle(field),panel=getComputedStyle(document.querySelector('.editor-pane'));
      return [contrast(input.color,input.backgroundColor),contrast(getComputedStyle(field,'::placeholder').color,input.backgroundColor),contrast(panel.color,panel.backgroundColor)];
    });for(const ratio of ratios)assert(ratio>=4.5,`Text contrast ${ratio}`);
  };
  const checkJsonContrast=async theme=>{
    for(const screen of ['Export profile…','Import profiles…']){
      await page.getByRole('button',{name:'More actions',exact:true}).click();
      await page.getByRole('menuitem',{name:screen,exact:true}).click();
      const field=page.getByRole('textbox',{name:'Profile JSON',exact:true});await field.waitFor();
      if(screen.startsWith('Import'))await field.fill('{"schemaVersion":4,"profiles":[]}');
      const ratio=await field.evaluate(el=>{
        const lum=color=>{const rgb=color.match(/[\d.]+/g).slice(0,3).map(Number).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722};
        const style=getComputedStyle(el),a=lum(style.color),b=lum(style.backgroundColor);return(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
      });assert(ratio>=4.5,`${theme} ${screen} contrast: ${ratio}`);
      if(screen.startsWith('Export')){assert.match(await field.inputValue(),/schemaVersion/);await page.screenshot({path:path.resolve(`outputs/export-${theme}.png`),animations:'disabled'});}
      await page.getByRole('button',{name:'Back to editor',exact:true}).click();
    }
  };
  try{
    await launch();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
    const state=C.fresh(),p=state.profiles[0];p.name='API Staging';p.request=[C.row('X-TT-Env','boe'),C.row('X-Debug','true')];p.request[1].enabled=false;p.response=[C.row('X-Response','ok')];state.profiles.push(C.profile('DEV Local'),C.profile('PROD Live'));
    await page.evaluate(async state=>{const old=await chrome.runtime.sendMessage({type:'headerly:get'});const reply=await chrome.runtime.sendMessage({type:'headerly:update',state,revision:old.state.revision,apply:true});if(!reply.ok)throw Error(reply.error)},state);
    await page.reload();await page.getByLabel('Request header 1 value',{exact:true}).waitFor();
    const second=await context.newPage();await second.goto(url);await second.locator('#app').waitFor();
    await switchTheme('Light');await second.waitForFunction(()=>document.documentElement.dataset.theme==='light');await second.close();
    await page.reload();await page.getByLabel('Request header 1 value',{exact:true}).waitFor();await page.mouse.move(490,470);
    await checkContrast();await checkJsonContrast('light');await page.screenshot({path:path.resolve('outputs/screenshots-shadcn/25-light-theme.png'),animations:'disabled'});
    await page.getByRole('button',{name:'Request header 1 actions',exact:true}).click();
    const select=page.getByRole('combobox',{name:'Request header 1 operation',exact:true});assert.match(await select.textContent(),/Set/);await select.click();await page.getByRole('option',{name:'Append',exact:true}).waitFor();
    await page.screenshot({path:path.resolve('outputs/screenshots-shadcn/26-light-select.png'),animations:'disabled'});await page.keyboard.press('Escape');await page.getByRole('button',{name:'Close row actions',exact:true}).click();
    await switchTheme('Dark');await checkContrast();await checkJsonContrast('dark');await page.screenshot({path:path.resolve('outputs/screenshots-shadcn/27-dark-theme.png'),animations:'disabled'});
    await switchTheme('Light');assert.equal(await page.getByLabel('Request header 1 value',{exact:true}).inputValue(),'boe');
    await context.close();context=null;await launch();assert.equal(await page.locator('html').getAttribute('data-theme'),'light');assert.equal(await page.getByLabel('Request header 1 value',{exact:true}).inputValue(),'boe');
    console.log('PASS light/dark menu, text contrast, cross-popup sync, restart persistence and unchanged header values');
  }finally{await context?.close();await fs.rm(dir,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exitCode=1});
