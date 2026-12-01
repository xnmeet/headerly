const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../outputs/extension/core.js');
require('../outputs/extension/share.js');
const Engine=require('../outputs/extension/engine.js');
const Controller=require('../outputs/extension/share-controller.js');
async function setup(){
  const data={local:{},session:{},rules:[],reject:false,navigationFail:false};
  const tab={id:7,url:'https://example.com/'},root='chrome-extension://test/';
  const storage=kind=>({get:async k=>({[k]:data[kind][k]}),set:async v=>Object.assign(data[kind],C.clone(v)),remove:async k=>{delete data[kind][k]},setAccessLevel:async()=>{}});
  const api={runtime:{getURL:path=>root+path},storage:{local:storage('local'),session:storage('session')},tabs:{get:async()=>({...tab}),query:async()=>[{...tab}],update:async(id,{url})=>{if(data.navigationFail&&url.startsWith('https:'))throw Error('closed');tab.url=url;return {...tab}},remove:async()=>{}},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{},setTitle:async()=>{}},declarativeNetRequest:{isRegexSupported:async()=>({isSupported:true}),getSessionRules:async()=>C.clone(data.rules),updateSessionRules:async({addRules})=>{if(data.reject){data.reject=false;throw Error('rejected')}data.rules=C.clone(addRules)}}};
  const engine=new Engine(api);await engine.init();const controller=new Controller(api,engine);
  const p=C.profile('Shared');p.request=[C.row('X-Shared','yes')];tab.url=HeaderlyShare.encode(p,tab.url).link;await controller.capture(7,tab.url);
  const token=new URL(tab.url).searchParams.get('receive'),sender={tab:{id:7},url:tab.url};
  const call=action=>engine.enqueue(()=>controller.handle({type:'headerly:share-'+action,token},sender));
  return {data,tab,engine,controller,token,sender,call};
}
test('preview cannot activate; acceptance is one-shot, scoped and preserves old profiles',async()=>{
  const {data,engine,call}=await setup();const before=C.clone(engine.state);
  assert((await call('preview')).ok);assert.equal(data.rules.length,0);assert.deepEqual(engine.state,before);
  assert((await call('accept')).ok);assert.equal(engine.state.profiles.length,2);assert.deepEqual(data.rules[0].condition.tabIds,[7]);
  await assert.rejects(call('accept'),/expired/);assert.equal(engine.state.profiles.length,2);
});
test('foreign tab, expired preview and navigated tab cannot accept',async()=>{
  const x=await setup();await assert.rejects(x.controller.handle({type:'headerly:share-accept',token:x.token},{...x.sender,tab:{id:8}}),/expired/);
  x.tab.url='https://other.example/';await assert.rejects(x.call('accept'),/preview again/);assert.equal(x.engine.state.profiles.length,1);
  x.tab.url=x.sender.url;x.data.session['headerly.share.pending.7'].expires=0;await assert.rejects(x.call('accept'),/expired/);assert.equal(x.data.rules.length,0);
});
test('browser rule rejection and navigation failure restore the previous configuration',async()=>{
  for(const failure of ['reject','navigationFail']){
    const x=await setup(),before=C.clone(x.engine.state);x.data[failure]=true;
    await assert.rejects(x.call('accept'));assert.deepEqual(x.engine.state.profiles,before.profiles);assert.equal(x.engine.state.active,before.active);assert.equal(x.engine.state.paused,before.paused);assert.equal(x.data.rules.length,0);
  }
});
test('profile limit rejects without deleting or activating anything',async()=>{
  const x=await setup();while(x.engine.state.profiles.length<20)x.engine.state.profiles.push(C.profile('Existing'));
  await assert.rejects(x.call('accept'),/20 profiles/);assert.equal(x.engine.state.profiles.length,20);assert.equal(x.data.rules.length,0);
});
