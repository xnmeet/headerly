importScripts('core.js', 'i18n.js', 'engine.js', 'history.js');
const engine = new HeaderlyEngine(chrome);
const ready = engine.init();
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !message?.type?.startsWith('headerly:')) return;
  engine.enqueue(async () => {
    await ready;
    if (message.type === 'headerly:get') {
      const stored = (await chrome.storage.local.get(HeaderlyHistory.KEY))[HeaderlyHistory.KEY];
      const headerNames = HeaderlyHistory.remember(stored, []);
      if (JSON.stringify(stored) !== JSON.stringify(headerNames)) await chrome.storage.local.set({[HeaderlyHistory.KEY]:headerNames});
      return {ok:true, state:engine.state, headerNames};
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
  engine.enqueue(async () => {await ready; await engine.tabRemoved(tabId);}).catch(console.error);
});
chrome.tabs.onReplaced.addListener((added, removed) => {
  engine.enqueue(async () => {await ready; await engine.tabRemoved(removed);}).catch(console.error);
});
chrome.runtime.onStartup.addListener(() => ready.catch(console.error));
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==='local'&&changes[HeaderlyI18n.KEY])engine.enqueue(async()=>{await ready;await engine.badge()}).catch(console.error);
});
