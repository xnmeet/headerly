// Compatibility fixture: old worker accepts profile operations but not remember-name.
importScripts('core.js','engine.js');
const engine=new HeaderlyEngine(chrome),ready=engine.init();
globalThis.rememberAttempts=0;
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(sender.id!==chrome.runtime.id)return;
  engine.enqueue(async()=>{
    await ready;
    if(message.type==='headerly:get'){
      const stored=await chrome.storage.local.get(['headerly.test.historyReply','headerly.headerNames.v1']);
      return {ok:true,state:engine.state,...(stored['headerly.test.historyReply']?{headerNames:stored['headerly.headerNames.v1']||[]}: {})};
    }
    if(message.type==='headerly:update')return engine.update(message.state,!!message.apply,message.revision);
    if(message.type==='headerly:remember-name')globalThis.rememberAttempts++;
    throw Error('未知操作。');
  }).then(respond,error=>respond({ok:false,error:error.message}));
  return true;
});
