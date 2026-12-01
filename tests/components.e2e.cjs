const {chromium}=require('playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
const C=require('../outputs/extension/core.js');
(async()=>{
  const extension=path.resolve('outputs/extension');
  const context=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,viewport:{width:500,height:560},args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
  try{
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(`chrome-extension://${new URL(worker.url()).host}/popup.html`);
    await page.getByLabel('请求头第 1 行名称',{exact:true}).fill('X-Debug');await page.getByLabel('请求头第 1 行值',{exact:true}).fill('true');await page.getByLabel('请求头第 1 行值',{exact:true}).press('Enter');
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('1 项修改已应用'));
    for(const slot of ['button','input','checkbox','switch'])assert(await page.locator(`[data-slot="${slot}"]`).count());
    const menu=page.getByRole('button',{name:'更多操作',exact:true});await menu.click();await page.getByRole('menu').waitFor();await page.keyboard.press('ArrowDown');await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='更多操作');
    console.log('PASS shadcn primitives and menu keyboard focus restoration');
    await page.getByRole('button',{name:'请求头第 1 行更多操作',exact:true}).click();
    const select=page.getByRole('combobox',{name:'请求头第 1 行操作',exact:true});await select.click();await page.getByRole('option',{name:'移除字段',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('[aria-label="请求头第 1 行值"]').disabled);
    await select.click();await page.keyboard.press('Escape');await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='请求头第 1 行操作');
    await select.click();await page.getByRole('option',{name:'设置 / 覆盖',exact:true}).click();
    assert(!await page.getByLabel('请求头第 1 行值',{exact:true}).isDisabled());
    console.log('PASS Select portal, operation change, Escape and focus restoration');
    await page.getByRole('button',{name:'配置操作',exact:true}).click();await page.getByRole('menuitem',{name:'重命名…',exact:true}).click();
    const dialog=page.getByRole('dialog');await dialog.waitFor();
    await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='配置名称');
    for(let i=0;i<8;i++){await page.keyboard.press('Tab');assert(await dialog.evaluate(el=>el.contains(document.activeElement)))}
    await page.getByLabel('配置名称',{exact:true}).fill('组件测试');await page.getByLabel('配置名称',{exact:true}).press('Enter');await dialog.waitFor({state:'hidden'});
    assert(await page.getByRole('button',{name:'切换配置：组件测试',exact:true}).count());
    console.log('PASS Dialog accessible title, initial focus, focus trap and rename');
    await page.getByRole('button',{name:'更多添加 ⌄',exact:true}).click();await page.getByRole('menuitem',{name:'过滤条件',exact:true}).hover();await page.getByRole('menuitem',{name:'资源类型',exact:true}).waitFor();
    for(const box of await page.locator('[role="menu"]').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}}))){assert(box.x>=0&&box.y>=0&&box.right<=500&&box.bottom<=560,JSON.stringify(box))}
    await page.getByRole('menuitem',{name:'资源类型',exact:true}).click();
    await page.getByRole('combobox',{name:'过滤器 1 内容',exact:true}).click();
    const choices=page.getByRole('listbox');const bounds=await choices.boundingBox();assert(bounds.x>=0&&bounds.x+bounds.width<=500&&bounds.y>=0&&bounds.y+bounds.height<=560);
    await page.getByRole('option',{name:'图片',exact:true}).click();
    console.log('PASS Nested menus and Select collision handling inside 500 × 560 popup');
    const layout=await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,buttons:[...document.querySelectorAll('.action-dock button')].map(el=>el.getBoundingClientRect().height)}));
    assert.deepEqual(layout,{width:500,height:560,buttons:[32,32]});assert.deepEqual(errors,[]);
    console.log('PASS Popup bounds, 32 px action buttons and no runtime errors');
  }finally{await context.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
