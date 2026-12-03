const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../extension/core.js'),Engine=require('../extension/engine.js'),Agent=require('../extension/agent-api.js');
async function fixture(){
  const data={local:{},session:{},rules:[],writes:0,fail:false};
  const storage=kind=>({get:async key=>({[key]:data[kind][key]}),set:async obj=>Object.assign(data[kind],C.clone(obj)),setAccessLevel:async()=>{}});
  const api={storage:{local:storage('local'),session:storage('session')},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{},setTitle:async()=>{}},tabs:{query:async()=>[{id:12,url:'https://example.com/?token=secret',windowId:1,groupId:-1}],get:async id=>{if(id!==12)throw Error('Missing tab');return {id};}},declarativeNetRequest:{isRegexSupported:async({regex})=>({isSupported:!regex.includes('(?=')}),getSessionRules:async()=>data.rules,updateSessionRules:async({addRules})=>{if(data.fail){data.fail=false;throw Error('Browser rejection');}data.writes++;data.rules=C.clone(addRules);}}};
  const engine=new Engine(api);await engine.init();const agent=new Agent(engine,api);
  const call=async(op,params={},revision=engine.state.revision)=>{
    if(op==='profile.apply'&&!params.planToken){const v=await engine.enqueue(()=>agent.handle({v:1,id:C.id(),op:'profile.validate',params:{profileId:params.profileId,includeDraft:true}}));if(!v.ok)return v;params={...params,planToken:v.data.planToken};}
    return engine.enqueue(()=>agent.handle({v:1,id:C.id(),op,params,expectedRevision:revision}));
  };
  return {data,engine,agent,call,id:engine.state.active};
}
test('capabilities and read-only status do not write browser rules',async()=>{const f=await fixture(),before=f.data.writes;assert((await f.call('capabilities')).data.operations.includes('profile.patch'));assert((await f.call('status')).ok);assert.equal(f.data.writes,before);assert.equal((await f.call('tabs.list')).data.items[0].origin,'https://example.com');});
test('create and targeted patch preserve unrelated data and do not apply; explicit apply reaches rules',async()=>{
  const f=await fixture(),before=C.clone(f.engine.state.profiles[0]);const created=await f.call('profile.create',{name:'Agent 测试'}),id=created.data.profileId;
  const edited=await f.call('profile.patch',{profileId:id,fields:{scope:{mode:'tab',tabId:12}},edits:[{section:'request',action:'add',row:{name:'X-Test',value:'one'}}]});assert(edited.ok);assert.equal(f.data.rules.length,0);assert.deepEqual(f.engine.state.profiles[0],before);
  assert((await f.call('profile.apply',{profileId:id,resume:true})).ok);assert.equal(f.data.rules[0].action.requestHeaders[0].value,'one');assert.deepEqual(f.data.rules[0].condition.tabIds,[12]);
});
test('stale or missing revisions cannot overwrite concurrent UI edits',async()=>{
  const f=await fixture();await f.call('profile.create',{name:'One'});assert.equal((await f.call('profile.create',{name:'Two'},0)).error.code,'REVISION_CONFLICT');
  assert.equal((await f.agent.handle({v:1,id:'x',op:'profile.create',params:{name:'Three'}})).error.code,'REVISION_CONFLICT');assert.equal(f.engine.state.profiles.length,2);
});
test('invalid edits are atomic; invalid apply does not switch active profile or rules',async()=>{
  const f=await fixture();const id=(await f.call('profile.create',{name:'Bad'})).data.profileId;
  const r=await f.call('profile.patch',{profileId:id,edits:[{section:'request',action:'add',row:{name:'X-First',value:'one'}},{section:'request',action:'delete',id:'missing'}]});assert(!r.ok);assert.equal(f.engine.state.profiles[1].request.length,0);
  await f.call('profile.patch',{profileId:id,edits:[{section:'request',action:'add',row:{name:'bad name',value:'one'}}]});assert(!(await f.call('profile.apply',{profileId:id,resume:true})).ok);assert.equal(f.engine.state.active,f.id);assert.equal(f.data.rules.length,0);
});
test('all values redacted by default, explicit reveal and partial edits preserve secrets',async()=>{
  const f=await fixture();const patch=await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'Authorization',value:'SECRET',comment:'private'}}]});const rowId=patch.data.rowIds[0];
  assert(!JSON.stringify(await f.call('profile.get',{profileId:f.id})).includes('SECRET'));
  await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'update',id:rowId,row:{comment:'changed'}}]});
  assert.equal((await f.call('profile.value',{profileId:f.id,section:'request',rowId,field:'value'})).data.text,'SECRET');
});
test('runtime restoration selects previous committed version, not its unsaved draft',async()=>{
  const f=await fixture();const first=await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Test',value:'old'}}]});
  await f.call('profile.apply',{profileId:f.id,resume:true});
  await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'update',id:first.data.rowIds[0],row:{value:'draft'}}]});
  const other=(await f.call('profile.create',{name:'Temporary'})).data.profileId;await f.call('profile.apply',{profileId:other,resume:true});
  assert((await f.call('runtime.select',{profileId:f.id,paused:false})).ok);assert.equal(f.data.rules[0].action.requestHeaders[0].value,'old');assert.equal(f.engine.state.profiles[0].request[1].value,'draft');
  assert((await f.call('profile.delete',{profileId:other})).ok);assert.equal((await f.call('profile.delete',{profileId:f.id})).error.code,'ACTIVE_PROFILE');
});
test('browser rejection retains rules; repeated apply does not rewrite unchanged DNR',async()=>{
  const f=await fixture();const added=await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Test',value:'one'}}]});await f.call('profile.apply',{profileId:f.id});
  const count=f.data.writes;await f.call('profile.apply',{profileId:f.id});assert.equal(f.data.writes,count);
  await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'update',id:added.data.rowIds[0],row:{value:'two'}}]});f.data.fail=true;
  assert.equal((await f.call('profile.apply',{profileId:f.id})).error.code,'APPLY_FAILED');assert.equal(f.data.rules[0].action.requestHeaders[0].value,'one');
});
test('unknown fields/ops/versions rejected; duplicate headers last enabled wins',async()=>{
  const f=await fixture();assert(!(await f.call('eval',{code:'x'})).ok);assert(!(await f.agent.handle({v:2,id:'x',op:'status'})).ok);
  assert(!(await f.call('profile.patch',{profileId:f.id,fields:{committed:{}}})).ok);
  await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Test',value:'one'}},{section:'request',action:'add',row:{name:'x-test',value:'two'}}]});
  await f.call('profile.apply',{profileId:f.id});assert.equal(f.data.rules[0].action.requestHeaders[0].value,'two');
});
test('all rule sections, switches, moves and selected scope survive the protocol',async()=>{
  const f=await fixture();
  const result=await f.call('profile.patch',{profileId:f.id,fields:{cookieMode:'append',scope:{mode:'selected',tabs:[12],groups:[],windows:[]}},edits:[
    {section:'response',action:'add',row:{name:'X-Response',value:'ok'}},
    {section:'cookie',action:'add',row:{name:'test',value:'cookie'}},
    {section:'query',action:'add',row:{name:'debug',value:'1'}},
    {section:'csp',action:'add',row:{name:'connect-src',value:"'self'"}},
    {section:'redirects',action:'add',row:{from:'https://example.com/a',to:'https://example.com/b',mode:'exact'}},
    {section:'filters',action:'add',row:{type:'method',value:'GET'}},
    {section:'request',action:'add',row:{name:'X-Order',value:'first'}},
    {section:'request',action:'add',row:{name:'X-Order',value:'second'}}
  ]});assert(result.ok);
  await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'move',id:result.data.rowIds[6],index:2}]});
  assert((await f.call('profile.validate',{profileId:f.id,includeDraft:true})).ok);assert((await f.call('profile.apply',{profileId:f.id,resume:true})).ok);
  const headers=f.data.rules.find(r=>r.action.type==='modifyHeaders');assert.equal(headers.action.requestHeaders.find(h=>h.header==='x-order').value,'first');assert.equal(headers.action.requestHeaders.find(h=>h.header==='cookie').operation,'append');assert(headers.action.responseHeaders.some(h=>h.header==='content-security-policy'));
  assert(f.data.rules.some(r=>r.action.redirect?.transform?.queryTransform));assert(f.data.rules.some(r=>r.action.redirect?.url==='https://example.com/b'));assert.deepEqual(headers.condition.tabIds,[12]);
  await f.call('profile.patch',{profileId:f.id,fields:{cookieOn:false,cspOn:false,queryOn:false,redirectsOn:false}});await f.call('profile.apply',{profileId:f.id});assert.equal(f.data.rules.length,1);
});
test('prepare never persists; dirty drafts cannot be silently included; commit requires exact preview',async()=>{
  const f=await fixture(),before=C.clone(f.engine.state);
  const prepared=await f.call('change.prepare',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Agent',value:'one'}}]});assert(prepared.ok);assert.deepEqual(f.engine.state,before);assert.equal(f.data.rules.length,0);
  const missing=await f.agent.handle({v:1,id:C.id(),op:'profile.apply',expectedRevision:0,params:{profileId:f.id}});assert.equal(missing.error.code,'PLAN_EXPIRED');
  assert((await f.call('change.commit',{planToken:prepared.data.planToken,resume:true})).ok);assert.equal(f.data.rules[0].action.requestHeaders[0].value,'one');
  await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Pending',value:'user-draft'}}]});
  assert.equal((await f.call('change.prepare',{profileId:f.id,fields:{name:'Rename'}})).error.code,'PENDING_DRAFT');assert.equal((await f.call('profile.validate',{profileId:f.id})).error.code,'PENDING_DRAFT');
  const preview=await f.call('profile.validate',{profileId:f.id,includeDraft:true});assert(preview.data.preview.includesExistingDraft);
  await f.call('profile.create',{name:'Concurrent edit'});assert.equal((await f.call('change.commit',{planToken:preview.data.planToken})).error.code,'REVISION_CONFLICT');
});
test('precise validation issues identify row and field without echoing private values',async()=>{
  const f=await fixture();let r=await f.call('change.prepare',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'invalid name',value:'SECRET'}}]});assert.equal(r.error.code,'INVALID_HEADER_NAME');assert.equal(r.error.details.field,'name');assert(r.error.details.rowId);assert(!JSON.stringify(r).includes('SECRET'));
  r=await f.call('change.prepare',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Test',value:'SECRET\n'}}]});assert.equal(r.error.code,'INVALID_HEADER_VALUE');
  r=await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Test',value:123}}]});assert.equal(r.error.details.path,'edits.0.row.value');
  r=await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Test',op:'overwrite'}}]});assert.deepEqual(r.error.details.allowed,['set','append','remove']);
});
test('large profiles use bounded pages and field slices with revision-consistent reads',async()=>{
  const f=await fixture(),s=C.clone(f.engine.state);s.profiles[0].request=Array.from({length:100},(_,i)=>C.row('X-Large-'+i,'a'.repeat(8192)));s.profiles[0].request[1].name='Authorization';await f.engine.update(s,false,0);
  const meta=await f.call('profile.get',{profileId:f.id});assert(JSON.stringify(meta).length<2000);assert.equal(meta.data.sections.request.rows,100);
  const rows=await f.call('profile.rows',{profileId:f.id,section:'request',limit:20,atRevision:1});assert.equal(rows.data.items.length,20);assert.equal(rows.data.nextOffset,20);assert.equal(rows.data.items[0].value.length,160);assert.equal(rows.data.items[1].value,'[REDACTED]');assert(JSON.stringify(rows).length<12000);
  const value=await f.call('profile.value',{profileId:f.id,section:'request',rowId:s.profiles[0].request[0].id,field:'value',limit:512});assert.equal(value.data.text.length,512);assert.equal(value.data.nextOffset,512);
  assert.equal((await f.call('profile.get',{profileId:f.id,reveal:true})).error.code,'UNKNOWN_FIELD');
  await f.call('profile.create',{name:'Concurrent'});assert.equal((await f.call('profile.rows',{profileId:f.id,section:'request',offset:20,atRevision:1})).error.code,'REVISION_CONFLICT');
});
test('idempotent writes survive API restart, reject changed content and uncertain receipts',async()=>{
  const f=await fixture(),command={v:1,id:'retry-1',op:'profile.create',expectedRevision:0,params:{name:'Once'}};
  const first=await f.agent.handle(command),second=await new Agent(f.engine,f.engine.api).handle(command);assert(first.ok);assert(second.replayed);assert.equal(first.data.profileId,second.data.profileId);assert.equal(f.engine.state.profiles.length,2);
  assert.equal((await f.agent.handle({...command,params:{name:'Different'}})).error.code,'REQUEST_ID_REUSED');
  delete f.data.session['headerly.agent.requests'][0].response;assert.equal((await f.agent.handle(command)).error.code,'OUTCOME_UNKNOWN');
});
test('temporary session preserves existing pending draft and restores original state',async()=>{
  const f=await fixture();await f.call('profile.patch',{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X-Draft',value:'pending'}}]});
  const before=C.clone(f.engine.state),start=await f.call('session.start',{name:'Temporary',tabId:12,request:[{name:'X-Session',value:'one'}]});assert(start.ok);assert.equal(f.data.rules[0].action.requestHeaders[0].header,'x-session');
  assert((await f.call('session.end',{sessionId:start.data.sessionId})).ok);assert.equal(f.engine.state.active,before.active);assert.equal(f.engine.state.paused,before.paused);assert.deepEqual(f.engine.state.profiles,before.profiles);assert.equal(f.data.rules.length,0);
});
test('session does not restore over user changes; browser rejection keeps draft untouched',async()=>{
  const f=await fixture(),start=await f.call('session.start',{name:'Temporary',tabId:12,request:[{name:'X-Session',value:'one'}]});
  await f.call('profile.patch',{profileId:start.data.profileId,fields:{name:'User edit'}});assert.equal((await f.call('session.end',{sessionId:start.data.sessionId})).error.code,'SESSION_CONFLICT');
  const before=C.clone(f.engine.state);const plan=await f.call('change.prepare',{profileId:start.data.profileId,edits:[{section:'request',action:'add',row:{name:'X-New',value:'two'}}]});assert(plan.ok);
  f.data.fail=true;assert.equal((await f.call('change.commit',{planToken:plan.data.planToken})).error.code,'APPLY_FAILED');assert.deepEqual(f.engine.state,before);
});
test('plan expiry, malformed guesses and command-size limits fail closed',async()=>{
  const f=await fixture(),plan=await f.call('change.prepare',{profileId:f.id,fields:{name:'Prepared'}});f.agent.plans.get(plan.data.planToken).expires=0;
  assert.equal((await f.call('change.commit',{planToken:plan.data.planToken})).error.code,'PLAN_EXPIRED');
  for(const params of [{profileId:f.id,edits:[{section:'requestHeaders',action:'add',row:{}}]},{profileId:f.id,edits:[{section:'request',action:'add',row:{name:'X',operation:'set'}}]},{profileId:f.id,edits:[{section:'request',action:'remove',id:'guess'}]}])assert(!(await f.call('profile.patch',params)).ok);
  assert.equal((await f.agent.handle({v:1,id:C.id(),op:'profile.create',expectedRevision:0,params:{name:'x'.repeat(524288)}})).error.code,'TOO_LARGE');assert.equal(f.engine.state.revision,0);
});
test('model-like malformed inputs cannot mutate state or silently widen scope',async()=>{
  const f=await fixture(),before=C.clone(f.engine.state);
  const guesses=[
    {fields:{scope:{mode:'all',tabId:12}}},
    {fields:{requestOn:'false'}},
    {fields:{scope:{mode:'tab',tabId:'12'}}},
    {fields:{scope:{mode:'current'}}},
    {fields:{headers:[]}},
    {edits:[{section:'request',action:'update',row:{value:'new'}}]},
    {edits:[{section:'request',action:'add',id:'invented',row:{name:'X-Test'}}]},
    {edits:[{section:'request',action:'add',index:0,row:{name:'X-Test'}}]},
    {edits:[{section:'request',action:'add',row:{name:'X-Test',enabled:'false'}}]},
    {edits:[{section:'filters',action:'add',row:{type:'includeUrl',value:'*'}}]},
    {edits:[{section:'redirects',action:'add',row:{mode:'wildcard'}}]},
    {edits:[{section:'cookie',action:'add',row:{op:'append'}}]}
  ];
  for(const change of guesses){const r=await f.call('profile.patch',{profileId:f.id,...change});assert(!r.ok,JSON.stringify(change));assert.deepEqual(f.engine.state,before);}
  for(const params of [null,[],false,'{}']){const r=await f.agent.handle({v:1,id:C.id(),op:'status',params});assert.equal(r.error.code,'INVALID_ARGUMENT');}
});
