const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../extension/core.js');
const Engine=require('../extension/engine.js');
function fake(){
  const data={local:{},session:{},rules:[],fail:false};
  const storage=kind=>({get:async key=>C.clone({[key]:data[kind][key]??null}),set:async obj=>Object.assign(data[kind],C.clone(obj)),setAccessLevel:async()=>{}});
  const api={storage:{local:storage('local'),session:storage('session')},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{},setTitle:async()=>{}},tabs:{get:async id=>{if(id===999)throw Error('No tab');return {id}}},declarativeNetRequest:{isRegexSupported:async()=>({isSupported:true}),getSessionRules:async()=>C.clone(data.rules),updateSessionRules:async({addRules})=>{if(data.fail){data.fail=false;throw Error('browser rejection')}data.rules=C.clone(addRules)}}};
  return {api,data};
}
async function setup(){const f=fake(),e=new Engine(f.api);await e.init();return {...f,e};}
test('draft is saved but not applied; apply is browser-confirmed',async()=>{
  const {e,data}=await setup();const s=C.clone(e.state);s.profiles[0].request=[C.row('X-Test','one')];
  await e.update(s,false,e.state.revision);assert.equal(data.rules.length,0);
  const r=await e.update(s,true,e.state.revision);assert(r.ok);assert.equal(data.rules[0].action.requestHeaders[0].value,'one');
});
test('invalid edit preserves last applied snapshot including pause toggle',async()=>{
  const {e,data}=await setup(),s=C.clone(e.state);s.profiles[0].request=[C.row('X-Test','one')];await e.update(s,true,e.state.revision);
  s.profiles[0].request[0].name='bad name';await e.update(s,true,e.state.revision);assert.equal(data.rules[0].action.requestHeaders[0].header,'x-test');assert.match(e.state.profiles[0].error,/valid/);
  s.paused=true;await e.update(s,true,e.state.revision);assert.equal(data.rules.length,0);
});
test('duplicate rows remain saved while only the last enabled row reaches browser rules',async()=>{
  const {e,data,api}=await setup(),s=C.clone(e.state);
  s.profiles[0].request=[C.row('X-Test','first'),C.row('x-test','last')];
  assert((await e.update(s,true,e.state.revision)).ok);
  assert.equal(e.state.profiles[0].error,'');
  assert.equal(e.state.profiles[0].request.length,2);
  assert.deepEqual(data.rules[0].action.requestHeaders,[{header:'x-test',operation:'set',value:'last'}]);
  const worker=new Engine(api);await worker.init();
  assert.equal(worker.state.profiles[0].request.length,2);
  const next=C.clone(worker.state);next.profiles[0].request[1].enabled=false;
  await worker.update(next,true,worker.state.revision);
  assert.equal(data.rules[0].action.requestHeaders[0].value,'first');
});
test('stale writers cannot overwrite later state and browser rejects atomically',async()=>{
  const {e,data}=await setup(),s=C.clone(e.state);s.profiles[0].request=[C.row('X-Test','one')];await e.update(s,true,e.state.revision);
  assert((await e.update(s,true,0)).conflict);const before=C.clone(data.rules);s.profiles[0].request[0].value='two';data.fail=true;
  assert.equal((await e.update(s,true,e.state.revision)).ok,false);assert.deepEqual(data.rules,before);assert.equal(e.state.profiles[0].request[0].value,'two');assert.equal(e.state.profiles[0].committed.request[0].value,'one');
});
test('tab closure clears rules and cannot switch scope to all tabs',async()=>{
  const {e,data}=await setup(),s=C.clone(e.state);s.profiles[0].request=[C.row('X-Test','one')];s.profiles[0].tabOnly=true;s.profiles[0].tabId=12;
  await e.update(s,true,e.state.revision);await e.tabRemoved(12);assert.equal(data.rules.length,0);assert(e.state.paused);assert(e.state.profiles[0].tabOnly);assert.equal(e.state.profiles[0].tabId,null);
});
test('worker restart restores session secrets, browser restart only ordinary rows',async()=>{
  const {e,data,api}=await setup(),s=C.clone(e.state);s.profiles[0].request=[C.row('X-Test','one'),C.row('Authorization','SECRET')];await e.update(s,true,e.state.revision);
  assert(!JSON.stringify(data.local).includes('SECRET'));
  const worker=new Engine(api);await worker.init();assert.equal(data.rules[0].action.requestHeaders.length,2);
  data.session={};data.rules=[];const restart=new Engine(api);await restart.init();assert.equal(data.rules[0].action.requestHeaders.length,1);assert.equal(restart.state.profiles[0].request[1].enabled,false);
});
test('no-op apply avoids browser writes; unchanged URL regex is validated once',async()=>{
  const {e,api}=await setup();let checks=0,writes=0;
  const validate=api.declarativeNetRequest.isRegexSupported,write=api.declarativeNetRequest.updateSessionRules;
  api.declarativeNetRequest.isRegexSupported=async x=>{checks++;return validate(x)};
  api.declarativeNetRequest.updateSessionRules=async x=>{writes++;return write(x)};
  const s=C.clone(e.state);s.profiles[0].request=[C.row('X-Test','one')];await e.update(s,true,e.state.revision);
  s.profiles[0].request[0].comment='note only';await e.update(s,true,e.state.revision);
  assert.equal(writes,1);assert.equal(checks,1);
  s.profiles[0].request[0].value='two';await e.update(s,true,e.state.revision);
  assert.equal(writes,2);assert.equal(checks,1);
});
test('startup rule rejection pauses but preserves all valid configurations',async()=>{
  const {e,api,data}=await setup(),s=C.clone(e.state);s.profiles[0].name='Keep me';s.profiles[0].request=[C.row('X-Test','one')];await e.update(s,true,e.state.revision);
  data.rules=[];data.fail=true;
  const restarted=new Engine(api);await restarted.init();assert.equal(restarted.state.profiles[0].name,'Keep me');assert.equal(restarted.state.profiles[0].request[0].value,'one');assert.equal(restarted.state.paused,true);
});
test('regex validation cache distinguishes capture-required redirects from filters',async()=>{
  const {e,api}=await setup(),calls=[];
  api.declarativeNetRequest.isRegexSupported=async x=>{calls.push(x);return {isSupported:true}};
  const condition={regexFilter:'^https?://(.*)$'};
  await e.replaceRules([{id:1,condition,action:{type:'allow'}}]);
  await e.replaceRules([{id:1,condition,action:{type:'redirect',redirect:{regexSubstitution:'https://example.com/\\1'}}}]);
  assert.deepEqual(calls.map(x=>x.requireCapturing),[false,true]);
});
