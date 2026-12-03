/* Isolated MV3 profile and local HTTP receiver; never changes the user's browser. */
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const C=require('../extension/core.js'),S=require('../extension/share.js');
let context,server,dir;const checks=[],timings={};const pass=name=>{checks.push(name);console.log('PASS '+name)};
(async()=>{
  server=http.createServer((req,res)=>{
    res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','*');res.setHeader('Cache-Control','no-store');
    if(req.method==='OPTIONS'){res.end();return}
    if(req.url.startsWith('/page')){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Stage verification</title><h1>Test</h1>');return}
    res.setHeader('Content-Type','application/json');res.end(JSON.stringify({url:req.url,headers:req.headers}));
  });
  await new Promise(resolve=>server.listen(0,resolve));const port=server.address().port,base=`http://127.0.0.1:${port}`;
  dir=await fs.mkdtemp('/tmp/headerly-stages-');
  const cold=performance.now();
  context=await chromium.launchPersistentContext(dir,{channel:'chromium',headless:true,viewport:{width:560,height:480},args:[`--disable-extensions-except=${path.resolve('outputs/extension')}`,`--load-extension=${path.resolve('outputs/extension')}`]});
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
  const popup=await context.newPage(),popupURL=`chrome-extension://${new URL(worker.url()).host}/popup.html`;
  await popup.goto(popupURL);await popup.getByRole('button',{name:'Add rule',exact:true}).waitFor();timings.coldBrowserAndPopupMs=Math.round(performance.now()-cold);
  const errors=[];popup.on('pageerror',e=>errors.push(e.message));
  const state=()=>popup.evaluate(async()=>{const r=await chrome.runtime.sendMessage({type:'headerly:get'});if(!r.ok)throw Error(r.error);return r.state});
  const configure=async edit=>{const s=await state(),p=s.profiles.find(p=>p.id===s.active);edit(p,s);const start=performance.now();const r=await popup.evaluate(s=>chrome.runtime.sendMessage({type:'headerly:update',state:s,revision:s.revision,apply:true}),s);timings.lastApplyMs=Math.round(performance.now()-start);assert(r.ok,r.error);assert(!r.state.profiles.find(p=>p.id===s.active).error,r.state.profiles.find(p=>p.id===s.active).error);await popup.reload();await popup.getByRole('button',{name:'Add rule',exact:true}).waitFor();return r;};
  const page=await context.newPage();await page.goto(base+'/page');
  const echo=(url=base+'/echo')=>page.evaluate(async url=>{const r=await fetch(url,{cache:'no-store'});return r.json()},url);
  const filter=(type,value)=>({id:C.id(),type,value,enabled:true});
  await configure(p=>{p.request=[C.row('X-Stage','earlier'),C.row('x-stage','later')];p.filters=[filter('requestDomain','127.0.0.1')]});
  assert.equal((await echo()).headers['x-stage'],'later');assert.equal((await echo(`http://localhost:${port}/echo`)).headers['x-stage'],undefined);pass('Last duplicate wins and request domain limits real HTTP traffic');
  await configure(p=>{p.filters=[filter('excludeDomain','localhost')]});assert.equal((await echo(`http://localhost:${port}/echo`)).headers['x-stage'],undefined);pass('Excluded request domain bypasses header changes');
  const version=context.browser().version();
  if(Number(version.split('.')[0])>=145){
    await configure(p=>{p.filters=[filter('pageDomain','127.0.0.1')]});
    assert.equal((await echo(`http://localhost:${port}/echo`)).headers['x-stage'],'later');
    await page.goto(`http://localhost:${port}/page`);assert.equal((await echo()).headers['x-stage'],undefined);
    await page.goto(base+'/page');pass('Top-page domain differs from request domain across origins');
  }else throw Error('Real page-domain verification needs Chrome 145+, got '+version);
  await configure(p=>{p.filters=[];p.query=[C.row('env','test value'),{...C.row('remove',''),op:'remove'}]});
  const query=await echo(base+'/echo?keep=1&remove=2&env=old');const url=new URL(query.url,base);
  assert.equal(url.searchParams.get('keep'),'1');assert.equal(url.searchParams.get('env'),'test value');assert.equal(url.searchParams.has('remove'),false);assert.equal(query.headers['x-stage'],'later');pass('Query set/remove preserves unrelated parameters and terminates without loops');
  await configure(p=>{p.redirects=[{id:C.id(),from:base+'/from',to:base+'/echo',enabled:true}]});
  assert.equal(new URL((await echo(base+'/from')).url,base).pathname,'/echo');pass('Exact redirect composes with query and header changes');
  await configure(p=>{p.filters=[filter('exclude',base+'/from')]});assert.equal((await echo(base+'/from')).url,'/from');pass('Exclude URL suppresses redirect, query and header modifications');
  await configure(p=>{p.query=[];p.redirects=[];p.filters=[];p.request=[C.row()]});
  await popup.getByRole('button',{name:'Add rule',exact:true}).click();await popup.getByRole('menuitem',{name:'Paste headers',exact:true}).click();
  await popup.getByRole('textbox',{name:'Headers to import',exact:true}).fill('X-Bulk: one\nX-Bulk: two\nX-Another: yes');await popup.getByRole('button',{name:'Add',exact:true}).click();
  await popup.getByText('Overridden by a later row',{exact:true}).waitFor();
  await popup.waitForFunction(async()=>{const s=(await chrome.runtime.sendMessage({type:'headerly:get'})).state;return s.profiles.find(p=>p.id===s.active).committed.request.some(h=>h.value==='two')});
  assert.equal((await echo()).headers['x-bulk'],'two');
  await popup.getByRole('button',{name:'Request header 2 actions',exact:true}).click();await popup.getByRole('button',{name:'Move up',exact:true}).click();
  await popup.waitForFunction(async()=>{const s=(await chrome.runtime.sendMessage({type:'headerly:get'})).state;return s.profiles.find(p=>p.id===s.active).committed.request.some(h=>h.name==='X-Bulk'&&h.value==='one')});assert.equal((await echo()).headers['x-bulk'],'one');pass('Bulk paste and row order change the real effective header');
  await popup.getByRole('button',{name:'Duplicate row',exact:true}).click();assert.equal((await state()).profiles[0].request.length,4);
  await popup.getByRole('button',{name:'Collapse Request header',exact:true}).click();await popup.reload();await popup.getByRole('button',{name:'Expand Request header',exact:true}).waitFor();pass('Row duplication and per-profile folding survive reopening');
  const shared=C.profile('Shared new rules');shared.request=[C.row('X-Shared','yes')];shared.query=[C.row('shared','1')];shared.filters=[filter('pageDomain','127.0.0.1')];shared.redirects=[{id:C.id(),from:base+'/share-from',to:base+'/echo',enabled:true}];
  const recipient=await context.newPage();await recipient.goto(S.encode(shared,base+'/share-from').link).catch(e=>{if(!/interrupted|ERR_ABORTED/.test(e.message))throw e});
  await recipient.waitForURL(popupURL+'?receive=*');await recipient.getByRole('button',{name:'Enable & open',exact:true}).waitFor();
  assert.equal(await recipient.getByText('Query',{exact:true}).count(),1);assert.equal(await recipient.getByText('Redirect',{exact:true}).count(),1);
  await recipient.getByRole('button',{name:'Enable & open',exact:true}).click();await recipient.waitForURL(base+'/echo?shared=1');
  const received=JSON.parse(await recipient.locator('body').innerText());assert.equal(received.headers['x-shared'],'yes');assert.equal((await echo()).headers['x-shared'],undefined);pass('V2 share preview includes new rules; consent enables them only for recipient tab');
  await popup.reload();await popup.getByRole('button',{name:'Add rule',exact:true}).waitFor();
  const warm=[];for(let i=0;i<5;i++){const start=performance.now();await popup.reload();await popup.getByRole('button',{name:'Add rule',exact:true}).waitFor();warm.push(Math.round(performance.now()-start));}timings.warmPopupMs=warm;
  if(await popup.getByRole('button',{name:'Expand Request header',exact:true}).count())await popup.getByRole('button',{name:'Expand Request header',exact:true}).click();
  await fs.mkdir('work',{recursive:true});await popup.screenshot({path:'work/stages-verified.png'});
  assert.deepEqual(errors,[]);await fs.writeFile('work/stages-verification.json',JSON.stringify({browser:version,checks,timings},null,2));console.log(JSON.stringify({browser:version,checks:checks.length,timings}));
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{if(context)await context.close();if(server)await new Promise(r=>server.close(r));if(dir)await fs.rm(dir,{recursive:true,force:true})});
