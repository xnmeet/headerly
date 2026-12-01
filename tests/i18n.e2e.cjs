const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs/promises'),assert=require('node:assert/strict');
const C=require('../outputs/extension/core.js'),I=require('../outputs/extension/i18n.js');
(async()=>{
  await fs.mkdir('work',{recursive:true});const dir=await fs.mkdtemp(path.resolve('work/i18n-')),extension=path.resolve('outputs/extension');
  let context,page,url;
  const launch=async()=>{context=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:true,viewport:{width:500,height:480},deviceScaleFactor:2,args:[`--disable-extensions-except=${extension}`,`--load-extension=${extension}`]});const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');url=`chrome-extension://${new URL(worker.url()).host}/popup.html`;page=await context.newPage();await page.goto(url);await page.locator('#app').waitFor()};
  const locale=async()=>await page.locator('html').getAttribute('lang')==='zh-CN'?'zh':'en';
  const language=async option=>{const lang=await locale();await page.getByRole('button',{name:I.translate('More actions',lang),exact:true}).click();await page.getByRole('menuitem',{name:I.translate('Language',lang),exact:true}).hover();await page.getByRole('menuitemradio',{name:option,exact:true}).click()};
  const applied=()=>page.waitForFunction(()=>{const text=document.querySelector('#status')?.textContent||'';return !/Applying|Editing|正在应用|正在编辑/.test(text)});
  try{
    await launch();const expected=await page.evaluate(()=>chrome.i18n.getUILanguage());assert.equal(await locale(),'en');
    assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');assert.equal(await page.locator('h1').textContent(),'Default');
    await page.waitForFunction(async()=>/changes/.test(await chrome.action.getTitle({})));
    await language('English');await page.getByLabel('Request header 1 name',{exact:true}).waitFor();
    const state=C.fresh(),p=state.profiles[0];p.name='API / 我的配置';p.request=[C.row('X-Environment','staging')];p.filters=[{id:C.id(),type:'exclude',value:'https://api.example.com/private/*',enabled:true}];
    await page.evaluate(async state=>{const {state:old}=await chrome.runtime.sendMessage({type:'headerly:get'});const reply=await chrome.runtime.sendMessage({type:'headerly:update',state,revision:old.revision,apply:true});if(!reply.ok)throw Error(reply.error)},state);await page.reload();await page.getByLabel('Request header 1 name',{exact:true}).waitFor();
    assert.equal(await page.locator('#profile-summary').textContent(),'1 filter');
    await page.getByLabel('Request header 1 value',{exact:true}).fill('中文值');await page.getByLabel('Request header 1 value',{exact:true}).press('Enter');await page.locator('#error').waitFor();assert.match(await page.locator('#error').textContent(),/Latin-1/);
    await language('中文');await page.getByLabel('请求头 1 名称',{exact:true}).waitFor();assert.match(await page.locator('#error').textContent(),/请先编码/);assert.equal(await page.getByLabel('请求头 1 值',{exact:true}).inputValue(),'中文值');assert.equal(await page.locator('h1').textContent(),'API / 我的配置');
    assert.equal(await page.locator('#profile-summary').textContent(),'1 条过滤条件');assert.equal(await page.getByLabel('请求头 1 名称',{exact:true}).getAttribute('placeholder'),'名称');
    await page.waitForFunction(async()=>/项修改/.test(await chrome.action.getTitle({})));
    await page.getByLabel('请求头 1 值',{exact:true}).fill('staging');await page.getByLabel('请求头 1 值',{exact:true}).press('Enter');await applied();
    await page.getByRole('button',{name:'请求头 1 操作',exact:true}).hover();await page.getByRole('tooltip',{name:'编辑操作与备注',exact:true}).waitFor();await page.keyboard.press('Escape');await page.mouse.move(490,470);await page.waitForFunction(()=>!document.querySelector('[role="tooltip"]'));
    await page.screenshot({path:path.resolve('outputs/screenshots-shadcn/22-chinese.png'),animations:'disabled'});
    await page.getByRole('button',{name:'添加项目',exact:true}).click();await page.getByRole('menuitem',{name:'响应',exact:true}).click();await page.getByRole('button',{name:'添加项目',exact:true}).click();await page.getByRole('menuitem',{name:'Cookie',exact:true}).click();
    for(const title of ['Request','Response','Filters']){assert.equal(await page.locator(`[data-dot-title="${title}"]`).count(),0);assert.equal(await page.locator(`[data-text-title="${title}"]`).count(),1)}
    assert(await page.locator('[data-dot-title="Cookie"] circle').count()>20);
    const second=await context.newPage();await second.goto(url);await second.getByLabel('请求头 1 名称',{exact:true}).waitFor();
    await language('English');await page.getByLabel('Request header 1 name',{exact:true}).waitFor();await second.getByLabel('Request header 1 name',{exact:true}).waitFor();await second.close();
    await page.waitForFunction(async()=>/changes/.test(await chrome.action.getTitle({})));
    for(const title of ['Request','Response','Cookie','Filters'])assert(await page.locator(`[data-dot-title="${title}"] circle`).count()>20);
    assert(await page.locator('svg.wordmark circle').count()>20);
    await page.screenshot({path:path.resolve('outputs/screenshots-shadcn/23-english.png'),animations:'disabled'});
    console.log('PASS automatic locale, language switch, errors, Chinese system font, English dot titles, Headerly wordmark and cross-popup sync');
    // Reproduce a Chinese error returned by an older worker without rewriting saved data.
    const legacyPage=await context.newPage();await legacyPage.addInitScript(()=>{
      const send=chrome.runtime.sendMessage.bind(chrome.runtime);
      chrome.runtime.sendMessage=async(...args)=>{const reply=await send(...args);if(args[0]?.type==='headerly:get'&&reply.state)reply.state.profiles.find(p=>p.id===reply.state.active).error='x-tt-env 不支持追加，请使用“设置 / 覆盖”。';return reply};
    });await legacyPage.goto(url);await legacyPage.locator('#error').waitFor();
    assert.equal(await legacyPage.locator('#error').textContent(),'x-tt-env does not support append. Use Set instead.');
    await language('中文');await legacyPage.getByText('x-tt-env 不支持追加，请使用设置操作。',{exact:true}).waitFor();
    await language('English');await legacyPage.getByText('x-tt-env does not support append. Use Set instead.',{exact:true}).waitFor();await legacyPage.close();
    console.log('PASS legacy Chinese worker error renders in English and retranslates on language switch');
    await language('中文');await page.getByRole('button',{name:'更多操作',exact:true}).click();await page.getByRole('menuitem',{name:'导入配置…',exact:true}).click();await page.getByLabel('配置 JSON',{exact:true}).fill('{bad');await page.getByRole('button',{name:'导入并暂停',exact:true}).click();assert.match(await page.getByRole('alert').textContent(),/JSON 格式错误/);await page.getByRole('button',{name:'返回编辑器',exact:true}).click();
    await page.getByRole('button',{name:'配置操作',exact:true}).click();await page.getByRole('menuitem',{name:'重命名…',exact:true}).click();await page.getByLabel('配置名称',{exact:true}).fill('');await page.getByRole('button',{name:'保存名称',exact:true}).click();assert(await page.getByText('请输入配置名称。',{exact:true}).isVisible());await page.getByRole('button',{name:'关闭',exact:true}).click();
    await page.getByRole('button',{name:'更多操作',exact:true}).click();await page.getByRole('menuitem',{name:'导出配置…',exact:true}).click();await page.getByRole('button',{name:'选择 JSON',exact:true}).click();await page.getByText('已选中，按 Ctrl / Cmd + C 复制。',{exact:true}).waitFor();await page.getByRole('button',{name:'关闭通知',exact:true}).click();await page.getByRole('button',{name:'返回编辑器',exact:true}).click();
    await page.addInitScript(()=>{const send=chrome.runtime.sendMessage.bind(chrome.runtime);chrome.runtime.sendMessage=async(...args)=>{const reply=await send(...args);if(args[0]?.type==='headerly:get'&&reply.state)for(const p of reply.state.profiles)delete p.cookie;return reply}});
    await page.reload();await page.getByRole('button',{name:'添加项目',exact:true}).click();await page.getByRole('menuitem',{name:'Cookie',exact:true}).click();await page.getByText('请在 chrome://extensions 重新加载 Headerly，以启用 Cookie 编辑。',{exact:true}).waitFor();
    await language('English');await page.getByText('Reload Headerly in chrome://extensions to enable Cookie editing.',{exact:true}).waitFor();await page.getByRole('button',{name:'Close notification',exact:true}).click();
    console.log('PASS localized JSON errors, dialog errors, notifications and legacy-worker errors; live toast retranslation');
    const stored=await page.evaluate(()=>chrome.storage.local.get('headerly.locale'));assert.equal(stored['headerly.locale'],'en');await context.close();context=null;await launch();assert.equal(await locale(),'en');assert.equal(await page.getByLabel('Request header 1 value',{exact:true}).inputValue(),'staging');
    await language('Follow browser');await page.waitForFunction(expected=>document.documentElement.lang===expected,I.detect(expected)==='zh'?'zh-CN':'en');
    const bounds=await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight}));assert.deepEqual(bounds,{width:500,height:480});
    console.log('PASS browser restart remembers selection, follow-browser reset and popup bounds');
  }finally{await context?.close();await fs.rm(dir,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exitCode=1});
