importScripts('url-guard.js', 'core.js', 'scope-compiler.js', 'i18n.js', 'engine.js', 'history.js', 'share.js', 'share-controller.js', 'launcher.js', 'agent-workflows.js', 'agent-api.js', 'agent-native.js');
const engine = new HeaderlyEngine(chrome);
const sharing = new HeaderlyShareController(chrome,engine);
const ready = engine.init();
void connectHeaderlyAgent(chrome,engine,ready).catch(()=>{});
const launcher = new HeaderlyLauncher(chrome);
const launcherReady = launcher.init();
chrome.action.onClicked.addListener(tab=>launcherReady.then(()=>launcher.toggle(tab)).catch(console.error));
chrome.tabs.onActivated.addListener(({tabId,windowId})=>launcherReady.then(()=>launcher.activated(tabId,windowId)).catch(()=>{}));
chrome.windows.onFocusChanged.addListener(windowId=>launcherReady.then(()=>launcher.focused(windowId)).catch(()=>{}));
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !message?.type?.startsWith('headerly:')) return;
  if(message.type==='headerly:overlay-dismiss'||message.type==='headerly:overlay-failed'){
    launcherReady.then(()=>launcher.hostMessage(message,sender)).then(respond,error=>respond({ok:false,error:error.message}));
    return true;
  }
  if(message.type==='headerly:opening-set'){
    // Closing an overlay asks its UI to flush edits through the engine; do not hold that queue.
    launcherReady.then(async()=>{
      if(!await launcher.authorized(sender))throw Error('This panel has expired. Reopen Headerly.');
      return launcher.setMode(message.mode);
    }).then(respond,error=>respond({ok:false,error:error.message}));
    return true;
  }
  engine.enqueue(async () => {
    await Promise.all([ready,launcherReady]);
    if(!await launcher.authorized(sender))throw Error('This panel has expired. Reopen Headerly.');
    if(message.type==='headerly:overlay-init')return launcher.frameReady(sender);
    if(message.type==='headerly:overlay-close')return launcher.close(sender.tab.id);
    if(message.type==='headerly:opening-get')return {ok:true,mode:launcher.mode};
    if(message.type.startsWith('headerly:share-'))return sharing.handle(message,sender,message.type==='headerly:share-create');
    if (message.type === 'headerly:get') {
      const stored = (await chrome.storage.local.get(HeaderlyHistory.KEY))[HeaderlyHistory.KEY];
      const headerNames = HeaderlyHistory.remember(stored, []);
      if (JSON.stringify(stored) !== JSON.stringify(headerNames)) await chrome.storage.local.set({[HeaderlyHistory.KEY]:headerNames});
      return {ok:true, state:engine.state, headerNames, capabilities:{redirectModes:true,cookieAppend:true,csp:true,composedScopes:true}};
    }
    if(message.type==='headerly:scope-options'){
      const tabs=(await chrome.tabs.query({})).filter(t=>/^https?:/.test(t.url||''));
      const permitted=await chrome.permissions.contains({permissions:['tabGroups']});
      const groups=permitted?await chrome.tabGroups.query({}):[];
      return {ok:true,tabs:tabs.map(t=>({id:t.id,windowId:t.windowId,title:t.title||new URL(t.url).hostname,url:t.url,favIconUrl:t.favIconUrl})),groups:groups.map(g=>({id:g.id,title:g.title||String(g.id),windowId:g.windowId})),groupPermission:permitted};
    }
    if (message.type === 'headerly:remember-name') {
      const previous = (await chrome.storage.local.get(HeaderlyHistory.KEY))[HeaderlyHistory.KEY];
      const headerNames = HeaderlyHistory.remember(previous, [message.name]);
      await chrome.storage.local.set({[HeaderlyHistory.KEY]:headerNames});
      return {ok:true, headerNames};
    }
    if (message.type === 'headerly:update') return engine.update(message.state, !!message.apply, message.revision);
    throw Error('Unknown action.');
  }).then(respond, error => respond({ok:false, error:error.message}));
  return true;
});
chrome.tabs.onRemoved.addListener(tabId => {
  void launcher.close(tabId);
  engine.enqueue(async () => {await ready; await sharing.removed(tabId); await engine.tabRemoved(tabId);}).catch(console.error);
});
chrome.tabs.onUpdated.addListener((tabId,change,tab)=>{
  if('groupId' in change)refreshScopes();
  if(change.url||change.status==='loading'){
    void launcher.close(tabId);
    void launcherReady.then(()=>launcher.tab(tab));
  }
  const url=change.url || (change.status==='loading'?tab.url:null);
  if(url?.includes(HeaderlyShare.MARKER))engine.enqueue(async()=>{await ready;await sharing.capture(tabId,url)}).catch(console.error);
});
chrome.tabs.onReplaced.addListener((added, removed) => {
  engine.enqueue(async () => {await ready; await sharing.removed(removed); await engine.tabRemoved(removed);}).catch(console.error);
});
chrome.runtime.onStartup.addListener(() => ready.catch(console.error));
let scopeTimer;
function refreshScopes(){clearTimeout(scopeTimer);scopeTimer=setTimeout(()=>engine.enqueue(async()=>{await ready;await engine.refreshScopes()}).catch(console.error),0);}
chrome.tabs.onCreated.addListener(refreshScopes);
chrome.tabs.onAttached.addListener(refreshScopes);
chrome.tabs.onDetached.addListener(refreshScopes);
chrome.windows.onRemoved.addListener(refreshScopes);
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==='local'&&changes[HeaderlyI18n.KEY])engine.enqueue(async()=>{await ready;await engine.badge()}).catch(console.error);
});
