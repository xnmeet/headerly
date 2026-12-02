/* Opening mode and authenticated extension-frame lifecycle. No page messages carry configuration. */
((root) => {
  const KEY='headerly.openMode', PREFIX='headerly.overlay.';
  const normal=v=>v==='popup'?'popup':'overlay';
  class HeaderlyLauncher {
    constructor(api){this.api=api;this.mode='overlay';this.queue=Promise.resolve();this.closing=new Map()}
    key(id){return PREFIX+id}
    supported(url){try{const u=new URL(url);return /^https?:$/.test(u.protocol)&&u.hostname!=='chromewebstore.google.com'&&!(u.hostname==='chrome.google.com'&&u.pathname.startsWith('/webstore'))}catch{return false}}
    async init(){this.mode=normal((await this.api.storage.local.get(KEY))[KEY]);await this.configure()}
    async configure(){
      await this.api.action.setPopup({popup:this.mode==='popup'?'popup.html':''});
      for(const tab of await this.api.tabs.query({}))await this.tab(tab);
    }
    async tab(tab){if(Number.isInteger(tab?.id))await this.api.action.setPopup({tabId:tab.id,popup:this.mode==='popup'||!this.supported(tab.url)?'popup.html':''}).catch(()=>{})}
    async dismissWhere(predicate){
      const records=await this.api.storage.session.get(null);
      await Promise.all(Object.entries(records).filter(([key,value])=>key.startsWith(PREFIX)&&predicate(value,Number(key.slice(PREFIX.length)))).map(([key])=>this.dismiss(Number(key.slice(PREFIX.length)))));
    }
    async activated(tabId,windowId){
      await this.dismissWhere((record,id)=>record.windowId===windowId&&id!==tabId);
      await this.tab(await this.api.tabs.get(tabId));
    }
    async focused(windowId){await this.dismissWhere(record=>record.windowId!==windowId)}
    async setMode(value){
      if(value!=='popup'&&value!=='overlay')throw Error('Invalid opening mode.');
      // Share the toolbar queue so an in-flight open cannot recreate a panel after switching.
      const work=this.queue.then(async()=>{
        if(value==='popup'){
          await this.dismissWhere(()=>true);
          // A blur may already have invalidated its token while the exit animation is running.
          await Promise.all(this.closing.values());
        }
        await this.api.storage.local.set({[KEY]:value});this.mode=value;await this.configure();return {ok:true,mode:value};
      });
      this.queue=work.catch(()=>{});return work;
    }
    async authorized(sender){
      if(sender.id!==this.api.runtime.id)return false;
      const url=sender.url||'';
      if(url===this.api.runtime.getURL('popup.html')||url.startsWith(this.api.runtime.getURL('popup.html')+'?'))return true;
      if(!url.startsWith(this.api.runtime.getURL('overlay.html')+'#')||!Number.isInteger(sender.tab?.id)||!(sender.frameId>0))return false;
      const record=(await this.api.storage.session.get(this.key(sender.tab.id)))[this.key(sender.tab.id)];
      return !!record&&url===this.api.runtime.getURL('overlay.html')+'#'+record.token&&(!record.documentId||record.documentId===sender.documentId);
    }
    async frameReady(sender){
      if(!await this.authorized(sender))throw Error('This panel has expired. Reopen Headerly.');
      const key=this.key(sender.tab.id),record=(await this.api.storage.session.get(key))[key];
      await this.api.storage.session.set({[key]:{...record,documentId:sender.documentId}});
      await this.api.tabs.sendMessage(sender.tab.id,{type:'headerly:overlay-ready',token:record.token},{frameId:0});
      return {ok:true};
    }
    close(tabId){
      if(this.closing.has(tabId))return this.closing.get(tabId);
      const work=(async()=>{
        const key=this.key(tabId),record=(await this.api.storage.session.get(key))[key];
        await this.api.storage.session.remove(key);
        if(record)await this.api.tabs.sendMessage(tabId,{type:'headerly:overlay-remove',token:record.token},{frameId:0}).catch(()=>{});
        return {ok:true};
      })();
      this.closing.set(tabId,work);
      return work.finally(()=>{if(this.closing.get(tabId)===work)this.closing.delete(tabId)});
    }
    async dismiss(tabId){
      const key=this.key(tabId),record=(await this.api.storage.session.get(key))[key];
      if(record?.documentId){
        // Let blur/queued edits finish before removing the iframe. Never block the engine queue here.
        let timer;
        try{await Promise.race([
          this.api.tabs.sendMessage(tabId,{type:'headerly:overlay-before-close'},{documentId:record.documentId}).catch(()=>{}),
          new Promise(resolve=>{timer=setTimeout(resolve,3000)})
        ])}finally{clearTimeout(timer)}
      }
      const current=(await this.api.storage.session.get(key))[key];
      if(record?.token===current?.token)return this.close(tabId);
      return {ok:true};
    }
    async fallback(tab){
      await this.close(tab.id);
      await this.api.action.setPopup({tabId:tab.id,popup:'popup.html'});
      // Chrome 120–126 may require another toolbar click; 127+ can open immediately.
      try{await this.api.action.openPopup({windowId:tab.windowId})}catch{}
    }
    toggle(tab){
      const work=this.queue.then(()=>this.open(tab));this.queue=work.catch(()=>{});return work;
    }
    async open(tab){
      if(!Number.isInteger(tab?.id))return;
      if(this.mode!=='overlay'||!this.supported(tab.url))return this.fallback(tab);
      const key=this.key(tab.id),previous=(await this.api.storage.session.get(key))[key];
      if(previous){
        const reply=await this.api.tabs.sendMessage(tab.id,{type:'headerly:overlay-ping',token:previous.token},{frameId:0}).catch(()=>null);
        if(reply?.open)return this.dismiss(tab.id);
        await this.close(tab.id);
      }
      const token=crypto.randomUUID();
      await this.api.storage.session.set({[key]:{token,windowId:tab.windowId}});
      try{
        await this.api.scripting.executeScript({target:{tabId:tab.id},files:['overlay-host.js'],world:'ISOLATED'});
        const reply=await this.api.tabs.sendMessage(tab.id,{type:'headerly:overlay-show',token,url:this.api.runtime.getURL('overlay.html')+'#'+token},{frameId:0});
        if(!reply?.ok)throw Error('Could not open panel.');
      }catch{await this.fallback(tab)}
    }
    async hostMessage(message,sender){
      if(sender.id!==this.api.runtime.id||sender.frameId!==0||!Number.isInteger(sender.tab?.id))return {ok:false};
      const key=this.key(sender.tab.id),record=(await this.api.storage.session.get(key))[key];
      if(!record||record.token!==message.token)return {ok:false};
      if(message.type==='headerly:overlay-failed'){await this.fallback(sender.tab);return {ok:true}}
      return this.dismiss(sender.tab.id);
    }
  }
  root.HeaderlyLauncher=HeaderlyLauncher;
  if(typeof module!=='undefined')module.exports=HeaderlyLauncher;
})(globalThis);
