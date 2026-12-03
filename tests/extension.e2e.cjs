/* Runs the actual unpacked MV3 extension, not a mocked API or preview page. */
const {chromium}=require('playwright');
const http=require('node:http');
const path=require('node:path');
const fs=require('node:fs/promises');
const assert=require('node:assert/strict');
const C=require('../extension/core.js');
const KEY='headerly.state.v1';
const results=[];
const received=[];
const pass=name=>{results.push(name);console.log('PASS '+name)};
const extensionPath=path.resolve('outputs/extension');
let context,server,userDir,base,worker,extensionId,popup;
async function start(){
  context=await chromium.launchPersistentContext(userDir,{channel:'chromium',headless:true,viewport:{width:500,height:480},args:[`--disable-extensions-except=${extensionPath}`,`--load-extension=${extensionPath}`]});
  worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');await require('./english-fixture.cjs')(context,worker);
  extensionId=new URL(worker.url()).host;
  popup=await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.getByLabel('Request header 1 name',{exact:true}).waitFor();
}
const getState=()=>popup.evaluate(async()=>{const r=await chrome.runtime.sendMessage({type:'headerly:get'});if(!r.ok)throw Error(r.error);return r.state});
async function waitApplied(){await popup.waitForFunction(()=>{const status=document.getElementById('status');if(!status)return false;const text=status.textContent||'';return !/Applying|Editing|Updating/.test(text)&&(text===''||/applied|Paused/.test(text))});}
async function configure(edit){
  const state=await getState();edit(state);
  const result=await popup.evaluate(async state=>chrome.runtime.sendMessage({type:'headerly:update',state,revision:state.revision,apply:true}),state);
  if(!result.ok)throw Error(result.error);
  await popup.reload();await popup.getByRole('switch').waitFor();
  return result.state;
}
async function echo(tab,pathname='/echo',options={}){
  return tab.evaluate(async({pathname,options})=>{const r=await fetch(pathname+'?n='+crypto.randomUUID(),{cache:'no-store',...options});return {body:await r.json(),response:Object.fromEntries(r.headers)}},{pathname,options});
}
(async()=>{
  await fs.mkdir(path.resolve('work'),{recursive:true});userDir=await fs.mkdtemp(path.resolve('work/e2e-profile-'));
  server=http.createServer((req,res)=>{
    received.push({url:req.url,method:req.method,headers:{...req.headers}});
    res.setHeader('Cache-Control','no-store');
    if(req.url.startsWith('/page')){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Headerly test</title><h1>Local request receiver</h1>');return}
    res.setHeader('Content-Type','application/json');res.setHeader('X-Server-Original','from-server');res.setHeader('X-Remove-Response','remove-me');
    res.end(JSON.stringify({headers:req.headers,method:req.method,url:req.url}));
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port;
  await start();
  const tab=await context.newPage();await tab.goto(base+'/page');
  const errors=[];popup.on('pageerror',error=>errors.push(error.message));
  const key=popup.getByLabel('Request header 1 name',{exact:true}),value=popup.getByLabel('Request header 1 value',{exact:true});
  await key.fill('X-Headerly-Test');await value.fill('enabled');await value.press('Enter');await waitApplied();
  let actual=await echo(tab);assert.equal(actual.body.headers['x-headerly-test'],'enabled');pass('Popup KV changes a real HTTP request');
  await popup.close();popup=await context.newPage();await popup.goto(`chrome-extension://${extensionId}/popup.html`);await waitApplied();
  assert.equal(await popup.getByLabel('Request header 1 value',{exact:true}).inputValue(),'enabled');pass('Closing and reopening popup preserves configuration');
  await popup.getByLabel('Request header 1 name',{exact:true}).fill('Bad Name');await popup.getByLabel('Request header 1 name',{exact:true}).press('Enter');
  await popup.waitForFunction(()=>document.querySelector('#error')?.textContent.includes('valid'));
  assert.equal((await echo(tab)).body.headers['x-headerly-test'],'enabled');pass('Invalid input retains real last-applied rule');
  await popup.getByLabel('Request header 1 name',{exact:true}).fill('X-Headerly-Test');await popup.getByLabel('Request header 1 name',{exact:true}).press('Enter');await waitApplied();
  await popup.getByRole('switch',{name:'Pause all changes'}).click();await waitApplied();assert.equal((await echo(tab)).body.headers['x-headerly-test'],undefined);
  await popup.getByRole('switch',{name:'Resume all changes'}).click();await waitApplied();assert.equal((await echo(tab)).body.headers['x-headerly-test'],'enabled');pass('Global pause removes rules and resume restores them');
  await popup.getByRole('checkbox',{name:'Enable Request header 1',exact:true}).uncheck();await waitApplied();assert.equal((await echo(tab)).body.headers['x-headerly-test'],undefined);
  await popup.getByRole('checkbox',{name:'Enable Request header 1',exact:true}).check();await waitApplied();pass('Per-row toggle changes the network');
  await popup.getByRole('button',{name:'Delete Request header 1',exact:true}).click();await waitApplied();assert.equal((await echo(tab)).body.headers['x-headerly-test'],undefined);
  assert.equal(await popup.locator('[data-sonner-toast]').count(),0);assert.equal(await popup.locator('.row-tools').count(),0);
  await popup.getByLabel('Request header 1 name',{exact:true}).fill('X-Headerly-Test');await popup.getByLabel('Request header 1 value',{exact:true}).fill('enabled');await popup.getByLabel('Request header 1 value',{exact:true}).press('Enter');await waitApplied();pass('Direct delete updates network rules silently and preserves an editable empty row');
  await configure(s=>{const p=s.profiles[0];p.request=[C.row('X-Headerly-Test','overridden'),{...C.row('Accept-Language','fr'),op:'append'},{...C.row('X-Remove-Request',''),op:'remove'}];p.response=[C.row('X-Server-Original','overridden'),{...C.row('X-Append-Response','one'),op:'append'},{...C.row('X-Remove-Response',''),op:'remove'}]});
  actual=await echo(tab,'/echo',{headers:{'X-Headerly-Test':'original','X-Remove-Request':'remove','Accept-Language':'en'}});
  assert.equal(actual.body.headers['x-headerly-test'],'overridden');assert.equal(actual.body.headers['x-remove-request'],undefined);assert.match(actual.body.headers['accept-language'],/en.*fr/);
  assert.equal(actual.response['x-server-original'],'overridden');assert.equal(actual.response['x-remove-response'],undefined);assert.equal(actual.response['x-append-response'],'one');pass('Request and response Set / Append / Remove verified end to end');
  await configure(s=>{s.profiles[0].filters=[{id:C.id(),type:'include',value:base+'/api/*',enabled:true},{id:C.id(),type:'include',value:base+'/api/public/*',enabled:true},{id:C.id(),type:'exclude',value:base+'/api/private/*',enabled:true}]});
  assert.equal((await echo(tab,'/echo')).body.headers['x-headerly-test'],undefined);
  assert.equal((await echo(tab,'/api/private/echo')).body.headers['x-headerly-test'],undefined);
  actual=await echo(tab,'/api/public/echo',{headers:{'Accept-Language':'en'}});assert.equal(actual.body.headers['x-headerly-test'],'overridden');assert.equal((actual.body.headers['accept-language'].match(/fr/g)||[]).length,1);pass('Include/exclude URL rules and overlapping includes do not double append');
  await configure(s=>s.profiles[0].filters.push({id:C.id(),type:'method',value:'POST',enabled:true},{id:C.id(),type:'resource',value:'xmlhttprequest',enabled:true}));
  assert.equal((await echo(tab,'/api/public/echo')).body.headers['x-headerly-test'],undefined);
  assert.equal((await echo(tab,'/api/public/echo',{method:'POST'})).body.headers['x-headerly-test'],'overridden');
  await configure(s=>{s.profiles[0].filters=s.profiles[0].filters.filter(f=>f.type!=='method')});
  assert.equal((await echo(tab,'/api/public/echo')).body.headers['x-headerly-test'],'overridden');
  await tab.evaluate(url=>new Promise(resolve=>{const img=new Image();img.onload=img.onerror=resolve;img.src=url}),base+'/api/public/image');
  const imageRequest=received.find(r=>r.url==='/api/public/image');assert(imageRequest);assert.equal(imageRequest.headers['x-headerly-test'],undefined);pass('Method and resource constraints combine with URL conditions');
  await configure(s=>{s.profiles[0].filters=[];s.profiles[0].request=[C.row('X-Headerly-Test','tab-scoped')];s.profiles[0].response=[]});
  const tabId=await popup.evaluate(async url=>(await chrome.tabs.query({url:url+'/*'}))[0].id,base);
  await popup.evaluate(async id=>chrome.tabs.update(id,{active:true}),tabId);
  await popup.getByRole('button',{name:'Tab scope',exact:true}).click();await popup.getByRole('menuitemradio',{name:/^Current tab only/}).click();await waitApplied();
  const other=await context.newPage();await other.goto(base+'/page');
  assert.equal((await echo(tab)).body.headers['x-headerly-test'],'tab-scoped');assert.equal((await echo(other)).body.headers['x-headerly-test'],undefined);pass('Current-tab button binds the real tab ID');
  await tab.close();await popup.waitForFunction(()=>document.querySelector('#head-state').textContent==='Paused');assert.equal((await echo(other)).body.headers['x-headerly-test'],undefined);pass('Closing bound tab pauses without widening scope');
  await configure(s=>{const p=s.profiles[0];p.tabOnly=false;p.tabId=null;s.paused=false;p.request=[C.row('X-Persist','ordinary'),C.row('Authorization','Bearer TEST-SESSION-SECRET')];p.filters=[]});
  await popup.getByRole('button',{name:'More actions',exact:true}).click();await popup.getByRole('menuitem',{name:'Export profile…',exact:true}).click();
  const exported=await popup.getByLabel('Profile JSON',{exact:true}).inputValue();assert(!exported.includes('TEST-SESSION-SECRET'));assert.equal(JSON.parse(exported).profiles[0].request[1].enabled,false);pass('Export strips sensitive values and disables the redacted row');
  await popup.getByRole('button',{name:'Back to editor',exact:true}).click();
  const local=await popup.evaluate(()=>chrome.storage.local.get(null));assert(!JSON.stringify(local).includes('TEST-SESSION-SECRET'));
  assert.equal((await echo(other)).body.headers.authorization,'Bearer TEST-SESSION-SECRET');pass('Secrets exist in session rules but not persistent storage');
  await popup.getByRole('button',{name:'New profile',exact:true}).click();await waitApplied();assert.equal((await echo(other)).body.headers['x-persist'],undefined);
  await popup.getByRole('button',{name:'Switch profile: Default',exact:true}).click();await waitApplied();assert.equal((await echo(other)).body.headers['x-persist'],'ordinary');pass('Profile switching applies only the selected profile');
  await popup.getByRole('button',{name:'More actions',exact:true}).click();await popup.getByRole('menuitem',{name:'Import profiles…',exact:true}).click();
  await popup.getByLabel('Profile JSON',{exact:true}).fill('{broken');await popup.getByRole('button',{name:'Import and pause',exact:true}).click();assert.equal((await echo(other)).body.headers['x-persist'],'ordinary');
  await popup.getByLabel('Profile JSON',{exact:true}).fill(exported);await popup.getByRole('button',{name:'Import and pause',exact:true}).click();await waitApplied();assert.equal((await echo(other)).body.headers['x-persist'],undefined);pass('Invalid import is atomic; valid import pauses before activation');
  await configure(s=>{s.active=s.profiles[0].id;s.paused=false});
  const applied=await getState();
  const stale=await popup.evaluate(state=>chrome.runtime.sendMessage({type:'headerly:update',state,revision:0,apply:true}),applied);assert(stale.conflict);assert.equal((await echo(other)).body.headers['x-persist'],'ordinary');pass('Stale clients cannot overwrite the active configuration');
  await popup.getByRole('button',{name:'Add request header',exact:true}).click();
  await popup.getByLabel('Request header 3 name',{exact:true}).fill('X-Uncommitted');await popup.getByLabel('Request header 3 value',{exact:true}).fill('draft-only');
  await popup.waitForFunction(async()=>{const s=(await chrome.runtime.sendMessage({type:'headerly:get'})).state;return s.profiles[0].request.some(h=>h.value==='draft-only')});
  const storage=await getState();assert(!storage.profiles[0].committed.request.some(h=>h.name==='X-Uncommitted'));pass('Draft persistence does not prematurely apply unfinished rows');
  await popup.screenshot({path:path.resolve('work/headerly-regression.png')});
  assert.deepEqual(errors,[]);
  await context.close();context=null;
  await start();const restarted=await context.newPage();await restarted.goto(base+'/page');
  actual=await echo(restarted);assert.equal(actual.body.headers['x-persist'],'ordinary');assert.equal(actual.body.headers.authorization,undefined);assert.equal(actual.body.headers['x-uncommitted'],undefined);pass('Browser restart restores ordinary rules, preserves drafts and clears session secrets');
  await fs.writeFile(path.resolve('work/e2e-result.json'),JSON.stringify({browser:context.browser().version(),passed:results.length,checks:results},null,2));
  console.log(`Completed ${results.length} real-browser checks.`);
})().catch(error=>{console.error(error);process.exitCode=1}).finally(async()=>{if(context)await context.close();if(server)await new Promise(resolve=>server.close(resolve));if(userDir)await fs.rm(userDir,{recursive:true,force:true})});
