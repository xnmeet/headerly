const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const C=require('../outputs/extension/core.js');
(async()=>{
  const extension=path.resolve('outputs/extension');
  const context=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,viewport:{width:500,height:480},args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
  try{
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');await require('./english-fixture.cjs')(context,worker);
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`chrome-extension://${new URL(worker.url()).host}/popup.html`);
    await page.getByLabel('Request header 1 name',{exact:true}).fill('X-Debug');await page.getByLabel('Request header 1 value',{exact:true}).fill('true');await page.getByLabel('Request header 1 value',{exact:true}).press('Enter');
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('1 changes applied'));
    assert(await page.locator('button[data-variant]').count());
    for(const slot of ['input','checkbox','switch'])assert(await page.locator(`[data-slot="${slot}"]`).count());
    const menu=page.getByRole('button',{name:'More actions',exact:true});await menu.click();await page.getByRole('menu').waitFor();await page.keyboard.press('ArrowDown');await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='More actions');
    console.log('PASS shadcn primitives and menu keyboard focus restoration');
    await page.getByRole('button',{name:'Request header 1 actions',exact:true}).click();
    const checkSelectContrast=async(select,label)=>{
      assert.equal((await select.locator('[data-slot="select-value"]').textContent()).trim(),label);
      const contrast=await select.evaluate(el=>{
        const luminance=color=>{const channels=color.match(/[\d.]+/g).slice(0,3).map(Number).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return channels[0]*.2126+channels[1]*.7152+channels[2]*.0722};
        const fg=luminance(getComputedStyle(el.querySelector('[data-slot="select-value"]')).color),bg=luminance(getComputedStyle(el).backgroundColor);
        return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
      });assert(contrast>=4.5,`${label} contrast: ${contrast}`);
    };
    const select=page.getByRole('combobox',{name:'Request header 1 operation',exact:true});
    await checkSelectContrast(select,'Set');await select.click();await page.getByRole('option',{name:'Append',exact:true}).click();await checkSelectContrast(select,'Append');
    await page.locator('#error').waitFor();assert.match(await page.locator('#error').textContent(),/does not support append/);
    await select.click();await page.screenshot({path:path.resolve('outputs/screenshots-shadcn/24-select-contrast.png'),animations:'disabled'});await page.getByRole('option',{name:'Remove',exact:true}).click();await checkSelectContrast(select,'Remove');
    await page.waitForFunction(()=>document.querySelector('[aria-label="Request header 1 value"]').disabled);
    await select.click();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Request header 1 operation');
    await select.click();await page.getByRole('option',{name:'Set',exact:true}).click();
    assert(!await page.getByLabel('Request header 1 value',{exact:true}).isDisabled());
    console.log('PASS Select portal, operation change, Escape and focus restoration');
    await page.getByRole('button',{name:'Profile actions',exact:true}).click();await page.getByRole('menuitem',{name:'Rename…',exact:true}).click();
    const dialog=page.getByRole('dialog');await dialog.waitFor();
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Profile name');
    for(let i=0;i<8;i++){await page.keyboard.press('Tab');assert(await dialog.evaluate(el=>el.contains(document.activeElement)))}
    await page.getByLabel('Profile name',{exact:true}).fill('Component test');await page.getByLabel('Profile name',{exact:true}).press('Enter');await dialog.waitFor({state:'hidden'});
    assert(await page.getByRole('button',{name:'Switch profile: Component test',exact:true}).count());
    console.log('PASS Dialog accessible title, initial focus, focus trap and rename');
    await page.getByRole('button',{name:'Add items',exact:true}).click();await page.getByRole('menuitem',{name:'Filters',exact:true}).hover();await page.getByRole('menuitem',{name:'Resource',exact:true}).waitFor();
    for(const box of await page.locator('[role="menu"]').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}}))){assert(box.x>=0&&box.y>=0&&box.right<=500&&box.bottom<=480,JSON.stringify(box))}
    await page.getByRole('menuitem',{name:'Resource',exact:true}).click();
    await page.getByRole('combobox',{name:'Filter 1 content',exact:true}).click();
    const choices=page.getByRole('listbox');const bounds=await choices.boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=500&&bounds.y>=0&&bounds.y+bounds.height<=480);
    await page.getByRole('option',{name:'Image',exact:true}).click();
    await checkSelectContrast(page.getByRole('combobox',{name:'Filter 1 content',exact:true}),'Image');
    console.log('PASS Nested menus and Select collision handling inside 500 × 480 popup');
    const layout=await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,button:document.querySelector('[aria-label="Add request header"]').getBoundingClientRect().height}));
    assert.deepEqual(layout,{width:500,height:480,button:24});assert.deepEqual(errors,[]);
    console.log('PASS Popup bounds, compact 24 px section action and no runtime errors');
    const checkToast=async()=>{
      const toast=page.locator('[data-sonner-toast][data-front="true"]');await toast.waitFor();
      await page.waitForFunction(()=>{const el=document.querySelector('[data-sonner-toast][data-front="true"]');return el&&Math.abs(el.getBoundingClientRect().bottom-464)<1});
      const box=await toast.boundingBox(),close=await toast.locator('[data-close-button]').boundingBox(),content=await toast.locator('[data-content]').boundingBox();
      assert(Math.abs(box.x+box.width/2-250)<1,JSON.stringify(box));
      assert.equal(box.width,400);assert(close.x>box.x+box.width/2);assert(close.x+close.width<=box.x+box.width-7);assert(close.y>=box.y+7&&close.y<=box.y+9);assert(content.x+content.width<=close.x);
      return toast;
    };
    await page.getByRole('button',{name:'More actions',exact:true}).click();await page.getByRole('menuitem',{name:'Export profile…',exact:true}).click();await page.getByRole('button',{name:'Select JSON',exact:true}).click();
    let toast=await checkToast();await toast.locator('[data-close-button]').click();await toast.waitFor({state:'hidden'});
    // Simulate the older worker reply that produced the user's multiline error.
    await page.addInitScript(()=>{const send=chrome.runtime.sendMessage.bind(chrome.runtime);chrome.runtime.sendMessage=async(...args)=>{const reply=await send(...args);if(args[0]?.type==='headerly:get'&&reply.state)for(const p of reply.state.profiles)delete p.cookie;return reply}});
    await page.reload();await page.getByRole('button',{name:'Add items',exact:true}).click();await page.getByRole('menuitem',{name:'Cookie',exact:true}).click();
    toast=await checkToast();assert((await toast.textContent()).includes('Reload Headerly'));await page.screenshot({path:path.resolve('outputs/screenshots-shadcn/21-toast.png'),animations:'disabled'});
    await toast.locator('[data-close-button]').click();await toast.waitFor({state:'hidden'});
    console.log('PASS short and multiline toasts centered in popup; close button inside upper-right, no text overlap, dismissal works');
  }finally{await context.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
