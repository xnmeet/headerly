const {test}=require('node:test'),assert=require('node:assert/strict');
const Launcher=require('../outputs/extension/launcher.js');
function fixture(){
  const local={},session={},popups=new Map(),calls=[],tabs=[{id:1,url:'https://example.com/',windowId:1},{id:2,url:'chrome://extensions',windowId:1}];
  const area=data=>({get:async key=>key===null?{...data}:({[key]:data[key]}),set:async value=>Object.assign(data,value),remove:async key=>{delete data[key]}});
  const api={
    runtime:{id:'test',getURL:path=>'chrome-extension://test/'+path},
    storage:{local:area(local),session:area(session)},
    action:{setPopup:async value=>popups.set(value.tabId??'global',value.popup),openPopup:async()=>calls.push('popup')},
    tabs:{query:async()=>tabs,get:async id=>tabs.find(tab=>tab.id===id),sendMessage:async(id,message)=>{calls.push(message);return {ok:true,open:message.type==='headerly:overlay-ping'}}},
    scripting:{executeScript:async()=>calls.push('inject')}
  };
  return {api,local,session,popups,calls,tabs,launcher:new Launcher(api)};
}
test('default overlay; persisted preference; restricted pages keep native popup',async()=>{
  const f=fixture();await f.launcher.init();assert.equal(f.popups.get(1),'');assert.equal(f.popups.get(2),'popup.html');
  await f.launcher.setMode('overlay');assert.equal(f.popups.get(1),'');assert.equal(f.popups.get(2),'popup.html');
  const restarted=new Launcher(f.api);await restarted.init();assert.equal(restarted.mode,'overlay');
  await restarted.setMode('popup');const legacy=new Launcher(f.api);await legacy.init();assert.equal(legacy.mode,'popup');assert.equal(f.popups.get(1),'popup.html');
  assert.equal(restarted.supported('https://chromewebstore.google.com/detail/test'),false);
  await assert.rejects(()=>restarted.setMode('other'));
});
test('tab activation dismisses the previous panel and focus loss dismisses other windows',async()=>{
  const f=fixture();await f.launcher.setMode('overlay');await f.launcher.toggle(f.tabs[0]);
  await f.launcher.activated(2,1);assert.equal(f.session['headerly.overlay.1'],undefined);
  await f.launcher.toggle(f.tabs[0]);await f.launcher.focused(1);assert(f.session['headerly.overlay.1']);
  await f.launcher.focused(-1);assert.equal(f.session['headerly.overlay.1'],undefined);
});
test('switch to popup waits for panel removal and serializes with an in-flight open',async()=>{
  const f=fixture();await f.launcher.setMode('overlay');
  let release;const removed=new Promise(resolve=>{release=resolve});
  const send=f.api.tabs.sendMessage;
  f.api.tabs.sendMessage=async(id,message)=>{
    if(message.type==='headerly:overlay-remove')await removed;
    return send(id,message);
  };
  const opening=f.launcher.toggle(f.tabs[0]);
  const switching=f.launcher.setMode('popup');
  await opening;
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.popups.get(1),'');assert.equal(f.local['headerly.openMode'],'overlay');
  release();await switching;
  assert.equal(f.session['headerly.overlay.1'],undefined);assert.equal(f.popups.get(1),'popup.html');
  assert(f.calls.some(message=>message?.type==='headerly:overlay-remove'));
});
test('mode switch also waits for an exit animation whose token was already removed',async()=>{
  const f=fixture();await f.launcher.setMode('overlay');await f.launcher.toggle(f.tabs[0]);
  let release;const exit=new Promise(resolve=>{release=resolve});
  f.api.tabs.sendMessage=async(_id,message)=>{if(message.type==='headerly:overlay-remove')await exit;return {ok:true}};
  const closing=f.launcher.close(1);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.session['headerly.overlay.1'],undefined);
  const switching=f.launcher.setMode('popup');await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.popups.get(1),'');release();await Promise.all([closing,switching]);
  assert.equal(f.popups.get(1),'popup.html');
});
test('toolbar toggles overlay; denied injection falls back',async()=>{
  const f=fixture();await f.launcher.setMode('overlay');await f.launcher.toggle(f.tabs[0]);
  assert(f.session['headerly.overlay.1']);assert(f.calls.includes('inject'));
  await f.launcher.toggle(f.tabs[0]);assert.equal(f.session['headerly.overlay.1'],undefined);
  f.api.scripting.executeScript=async()=>{throw Error('Denied')};
  await f.launcher.toggle(f.tabs[0]);assert.equal(f.popups.get(1),'popup.html');assert(f.calls.includes('popup'));
});
test('overlay requires matching tab, nonce and document; stale and forged frames denied',async()=>{
  const f=fixture();await f.launcher.setMode('overlay');await f.launcher.toggle(f.tabs[0]);
  const token=f.session['headerly.overlay.1'].token;
  const sender={id:'test',tab:{id:1},frameId:5,documentId:'doc',url:'chrome-extension://test/overlay.html#'+token};
  assert.equal(await f.launcher.authorized(sender),true);await f.launcher.frameReady(sender);
  for(const change of [{documentId:'other'},{tab:{id:2}},{frameId:0},{id:'other'},{url:'chrome-extension://test/overlay.html#fake'}]){
    assert.equal(await f.launcher.authorized({...sender,...change}),false);
  }
  assert.equal((await f.launcher.hostMessage({type:'headerly:overlay-dismiss',token:'fake'},{...sender,frameId:0})).ok,false);
  await f.launcher.close(1);assert.equal(await f.launcher.authorized(sender),false);
  assert.equal(await f.launcher.authorized({id:'test',url:'chrome-extension://test/popup.html?receive=abc'}),true);
});
