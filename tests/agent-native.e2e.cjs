/* Real CLI -> Unix socket -> Chrome native host -> DNR -> local HTTP receiver. */
const {chromium}=require('playwright'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {execFile}=require('node:child_process'),{promisify}=require('node:util');const exec=promisify(execFile);
const cli=path.resolve('skills/headerly/scripts/headerly.cjs');
let context,server,dir,manifestFile,oldManifest,installed=false;const checks=[];
const pass=x=>{checks.push(x);console.log('PASS '+x);};
(async()=>{
  dir=await fs.mkdtemp('/tmp/h-agent-');const home=path.join(dir,'bridge'),ext=path.join(dir,'extension');
  await fs.cp(path.resolve('outputs/extension'),ext,{recursive:true});
  // A unique test extension ID avoids touching the installed extension's rules or state.
  const {publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048});const key=publicKey.export({type:'spki',format:'der'});
  const id=crypto.createHash('sha256').update(key).digest('hex').slice(0,32).replace(/[0-9a-f]/g,c=>String.fromCharCode(97+parseInt(c,16)));
  const manifest=JSON.parse(await fs.readFile(path.join(ext,'manifest.json')));manifest.key=key.toString('base64');await fs.writeFile(path.join(ext,'manifest.json'),JSON.stringify(manifest));
  const manifestDir=path.join(dir,'browser','NativeMessagingHosts');
  manifestFile=path.join(manifestDir,'com.headerly.agent.json');try{oldManifest=await fs.readFile(manifestFile);}catch(e){if(e.code!=='ENOENT')throw e;}
  const env={...process.env,HEADERLY_HOME:home};
  await exec(process.execPath,[cli,'install','--extension-id',id,'--manifest-dir',manifestDir],{env});installed=true;
  const started=performance.now();
  context=await chromium.launchPersistentContext(path.join(dir,'browser'),{channel:'chromium',headless:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`]});
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
  let connected=false;for(let i=0;i<60;i++){const r=JSON.parse((await exec(process.execPath,[cli,'connections'],{env})).stdout);if(r.connections.length){connected=true;break;}await new Promise(r=>setTimeout(r,100));}
  if(!connected)console.log('Native diagnostics:',await worker.evaluate(()=>new Promise(resolve=>{const p=chrome.runtime.connectNative('com.headerly.agent');p.onDisconnect.addListener(()=>resolve(chrome.runtime.lastError?.message));p.onMessage.addListener(resolve);})));
  assert(connected,'Native host did not connect');const startupMs=Math.round(performance.now()-started);pass('Chrome starts the native host; CLI connects without opening popup');
  let revision;const times=[];
  async function call(op,params={},ok=true,rev=revision){
    if(op==='profile.apply'&&!params.planToken){const validation=await call('profile.validate',{profileId:params.profileId,includeDraft:true},ok);if(!validation.ok)return validation;params={...params,planToken:validation.data.planToken};}
    const args=[cli,'call',op,'--params',JSON.stringify(params)];if(rev!==undefined)args.push('--revision',String(rev));
    const start=performance.now();let text;try{text=(await exec(process.execPath,args,{env})).stdout;}catch(e){text=e.stdout;}
    const r=JSON.parse(text);times.push(performance.now()-start);if(r.revision!==undefined)revision=r.revision;assert.equal(r.ok,ok,JSON.stringify(r));return r;
  }
  const original=(await call('status')).data;
  server=http.createServer((req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');res.end(JSON.stringify({headers:req.headers,url:req.url}));});
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
  const page=await context.newPage(),other=await context.newPage();await page.goto(base+'/one');await other.goto(base+'/two');
  // Read-only test instrumentation obtains the exact synthetic tab; all writes use CLI.
  const tabId=await worker.evaluate(async url=>(await chrome.tabs.query({})).find(t=>t.url===url).id,base+'/one');
  const profileId=(await call('profile.create',{name:'Agent 联调'})).data.profileId;
  const edited=await call('profile.patch',{profileId,fields:{scope:{mode:'tab',tabId}},edits:[{section:'request',action:'add',row:{name:'X-Agent-Test',value:'native'}},{section:'request',action:'add',row:{name:'Authorization',value:'Bearer synthetic-secret'}},{section:'filters',action:'add',row:{type:'include',value:base+'/*'}},{section:'filters',action:'add',row:{type:'exclude',value:base+'/private*'}}]});
  const rowId=edited.data.rowIds[0];const echo=(p=page,tail='/echo')=>p.evaluate(async url=>(await fetch(url)).json(),base+tail);
  assert.equal((await echo()).headers['x-agent-test'],undefined);pass('Saving draft through CLI does not change live requests');
  await call('profile.validate',{profileId,includeDraft:true});await call('profile.apply',{profileId,resume:true});
  assert.equal((await echo()).headers['x-agent-test'],'native');assert.equal((await echo(other)).headers['x-agent-test'],undefined);assert.equal((await echo(page,'/private')).headers['x-agent-test'],undefined);pass('Applied header reaches selected tab; other tabs and excluded URLs untouched');
  const redacted=await call('profile.get',{profileId});assert(!JSON.stringify(redacted).includes('synthetic-secret'));assert.equal((await call('profile.value',{profileId,section:'request',rowId:edited.data.rowIds[1],field:'value'})).data.text,'Bearer synthetic-secret');pass('Read defaults redact values; explicit reveal works');
  assert.equal((await call('profile.patch',{profileId,fields:{name:'Stale'}},false,0)).error.code,'REVISION_CONFLICT');pass('Stale command cannot overwrite newer state');
  await call('profile.patch',{profileId,edits:[{section:'request',action:'update',id:rowId,row:{name:'bad name'}}]});await call('profile.apply',{profileId},false);assert.equal((await echo()).headers['x-agent-test'],'native');pass('Invalid apply retains last effective network behavior');
  await call('runtime.select',{profileId:original.activeProfileId,paused:original.paused});assert.equal((await echo()).headers['x-agent-test'],undefined);await call('profile.delete',{profileId});pass('Original runtime restored without applying its draft');
  const session=await call('session.start',{name:'Efficient test',tabId,request:[{name:'X-Agent-Test',value:'session'}],include:[base+'/*']});
  assert.equal((await echo()).headers['x-agent-test'],'session');assert.equal((await echo(other)).headers['x-agent-test'],undefined);
  const explanation=await call('rules.explain',{url:base+'/echo',type:'xmlhttprequest',tabId});assert(explanation.data.simulation);assert(explanation.data.matchedRules.some(r=>r.action==='modifyHeaders'));assert.equal(explanation.data.networkVerified,false);
  await call('session.end',{sessionId:session.data.sessionId});assert.equal((await echo()).headers['x-agent-test'],undefined);pass('Two-command session applies and restores; Chrome simulates match without claiming network proof');
  const plan=await call('change.prepare',{profileId:original.activeProfileId,edits:[{section:'request',action:'add',row:{name:'X-Plan',value:'ready'}}]});
  assert.equal((await echo()).headers['x-plan'],undefined);
  const idempotentArgs=[cli,'call','change.commit','--request-id','stable-test-commit','--revision',String(revision),'--params',JSON.stringify({planToken:plan.data.planToken,resume:true})];
  const committed=JSON.parse((await exec(process.execPath,idempotentArgs,{env})).stdout);assert(committed.ok);revision=committed.revision;
  const replay=JSON.parse((await exec(process.execPath,idempotentArgs,{env})).stdout);assert(replay.replayed);assert.equal(replay.revision,revision);assert.equal((await echo()).headers['x-plan'],'ready');pass('Preview does not mutate; exact commit retry returns stored receipt');
  const large=path.join(dir,'large.json');const file=await fs.open(large,'w');await file.truncate(16*1024*1024);await file.close();
  let rejected;try{await exec(process.execPath,[cli,'call','profile.patch','--file',large],{env});}catch(e){rejected=JSON.parse(e.stdout);}
  assert.match(rejected.error.message,/512 KiB/);pass('Oversized JSON file rejected before parsing or contacting extension');
  times.sort((a,b)=>a-b);console.log(JSON.stringify({checks:checks.length,startupMs,commandP50Ms:Math.round(times[Math.floor(times.length*.5)]),commandP95Ms:Math.round(times[Math.floor(times.length*.95)])}));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{
  if(context)await context.close();if(server)await new Promise(r=>server.close(r));
  if(installed){if(oldManifest)await fs.writeFile(manifestFile,oldManifest);else await fs.rm(manifestFile,{force:true});}
  if(dir)await fs.rm(dir,{recursive:true,force:true});
});
