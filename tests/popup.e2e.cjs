const {chromium}=require('playwright');
const path=require('node:path'),assert=require('node:assert/strict');
const C=require('../outputs/extension/core.js');
(async()=>{
  const extension=path.resolve('outputs/extension');
  const context=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,viewport:{width:500,height:560},deviceScaleFactor:2,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});
  try{
    const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
    const url=`chrome-extension://${new URL(worker.url()).host}/popup.html`;
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);await page.getByLabel('全选请求头',{exact:true}).waitFor();
    const read=()=>page.evaluate(async()=>(await chrome.runtime.sendMessage({type:'headerly:get'})).state);
    const seed=async state=>{const result=await page.evaluate(async state=>{const {state:old}=await chrome.runtime.sendMessage({type:'headerly:get'});return chrome.runtime.sendMessage({type:'headerly:update',state,apply:true,revision:old.revision})},state);assert(result.ok);await page.goto(url);await page.getByLabel('全选请求头',{exact:true}).waitFor()};
    const waitRows=async(section,enabled)=>page.waitForFunction(async({section,enabled})=>{const {state}=await chrome.runtime.sendMessage({type:'headerly:get'});return JSON.stringify(state.profiles.find(p=>p.id===state.active)[section].map(h=>h.enabled))===JSON.stringify(enabled)},{section,enabled});
    const state=C.fresh(),p=state.profiles[0];p.name='API 联调';p.request=[C.row('X-TT-Env','boe'),C.row('X-Debug','true')];p.response=[C.row('X-Response','ok'),C.row('Cache-Control','no-cache')];p.filters=[{id:C.id(),type:'include',value:'https://api.example.com/*',enabled:true},{id:C.id(),type:'exclude',value:'https://api.example.com/private/*',enabled:true}];
    await seed(state);
    for(const [section,title] of [['request','请求头'],['response','响应头'],['filters','过滤器']]){
      const all=page.getByLabel('全选'+title,{exact:true});
      const row=page.getByLabel(section==='filters'?'启用过滤器 1':'启用'+title+'第 1 行',{exact:true});
      await row.click();await waitRows(section,[false,true]);assert.equal(await all.getAttribute('aria-checked'),'mixed');
      await all.click();await waitRows(section,[true,true]);assert.equal(await all.getAttribute('aria-checked'),'true');
      await all.click();await waitRows(section,[false,false]);assert.equal(await all.getAttribute('aria-checked'),'false');
      const saved=await read();assert.equal(saved.profiles[0].committed[section].length,0);
      await row.click();await waitRows(section,[true,false]);assert.equal(await all.getAttribute('aria-checked'),'mixed');
      await all.click();await waitRows(section,[true,true]);
    }
    console.log('PASS request/response/filter select-all updates rows and compiled rules; mixed state follows row selection');
    p.requestOn=false;await seed(state);
    assert.equal(await page.getByLabel('全选请求头',{exact:true}).getAttribute('aria-checked'),'false');
    await page.getByLabel('启用请求头第 1 行',{exact:true}).click();await waitRows('request',[true,false]);assert.equal((await read()).profiles[0].requestOn,true);
    console.log('PASS legacy disabled section becomes individual row selection without enabling siblings');
    p.requestOn=true;p.request[1].enabled=false;p.response=p.response.slice(0,1);p.filters=[];
    const dev=C.profile('本地开发'),prod=C.profile('线上检查');dev.request=[C.row('X-TT-Env','local')];prod.request=[C.row('X-TT-Env','prod')];state.profiles.push(dev,prod);await seed(state);
    await page.getByRole('button',{name:'切换配置：本地开发',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('[aria-label="请求头第 1 行值"]').value==='local');
    await page.waitForFunction(async()=>{const {state}=await chrome.runtime.sendMessage({type:'headerly:get'});return state.profiles.find(p=>p.id===state.active).name==='本地开发'});
    assert.equal(await page.getByRole('button',{name:'切换配置：本地开发',exact:true}).getAttribute('aria-pressed'),'true');
    await page.getByRole('button',{name:'切换配置：API 联调',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[aria-label="请求头第 1 行值"]').value==='boe');
    const rail=await page.locator('.profile-rail').boundingBox(),editor=await page.locator('.editor-pane').boundingBox();assert(rail.x+rail.width<=editor.x);assert(rail.width===44);
    assert(Math.abs(rail.y+rail.height/2-editor.y-editor.height/2)<1);
    assert.equal(await page.getByText('已停用',{exact:true}).count(),0);
    const first=await page.getByLabel('请求头第 1 行名称',{exact:true}).boundingBox(),second=await page.getByLabel('请求头第 2 行名称',{exact:true}).boundingBox();
    assert(second.y-first.y-first.height<=6);
    await page.getByRole('button',{name:'请求头第 1 行更多操作',exact:true}).hover();
    await page.waitForTimeout(650);assert.equal(await page.getByRole('tooltip').count(),0);
    await page.mouse.move(495,555);await page.screenshot({path:path.resolve('outputs/screenshots-shadcn/14-compact-panel.png'),animations:'disabled'});
    console.log('PASS floating left capsule switches configuration directly; row menu has no tooltip');
    await page.getByRole('button',{name:'新建配置',exact:true}).click();await page.getByRole('button',{name:'配置操作',exact:true}).click();await page.getByRole('menuitem',{name:'重命名…',exact:true}).click();await page.getByLabel('配置名称',{exact:true}).fill('沙箱');await page.getByRole('button',{name:'保存名称',exact:true}).click();await page.getByRole('button',{name:'切换配置：沙箱',exact:true}).waitFor();
    await page.getByRole('button',{name:'配置操作',exact:true}).click();await page.getByRole('menuitem',{name:'复制当前配置',exact:true}).click();await page.getByRole('button',{name:'切换配置：沙箱 副本',exact:true}).waitFor();
    await page.getByRole('button',{name:'配置操作',exact:true}).click();await page.getByRole('menuitem',{name:'删除当前配置…',exact:true}).click();await page.getByRole('button',{name:'确认删除',exact:true}).click();await page.getByRole('button',{name:'切换配置：沙箱 副本',exact:true}).waitFor({state:'detached'});
    console.log('PASS sidebar add and profile rename/copy/delete remain available');
    const many=C.fresh();many.profiles=Array.from({length:20},(_,i)=>C.profile('环境 '+(i+1)));many.active=many.profiles[19].id;await seed(many);
    const nav=page.getByRole('navigation',{name:'配置',exact:true});assert.equal(await nav.getByRole('button').count(),20);assert(await nav.evaluate(el=>el.scrollHeight>el.clientHeight));
    const add=await page.getByRole('button',{name:'新建配置',exact:true}).boundingBox();assert(add.y+add.height<=560);
    await page.getByRole('button',{name:'切换配置：环境 1',exact:true}).click();await page.getByRole('heading',{name:'环境 1',exact:true}).waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),500);assert.deepEqual(errors,[]);
    console.log('PASS twenty configurations scroll inside capsule; add action remains visible; no viewport overflow');
  }finally{await context.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
