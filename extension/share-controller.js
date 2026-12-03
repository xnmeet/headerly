/* All activation runs in the engine queue. Only the extension preview can accept. */
((root) => {
  const C=root.HeaderlyCore, S=root.HeaderlyShare, PREFIX='headerly.share.pending.', TTL=30*60*1000;
  class HeaderlyShareController {
    constructor(api,engine){this.api=api;this.engine=engine;}
    key(tabId){return PREFIX+tabId}
    async isPreview(sender){
      const tab=await this.api.tabs.get(sender.tab.id);
      // With host permissions only, Chrome omits URL for extension-owned tabs.
      if((tab.url && tab.url!==sender.url) || (tab.pendingUrl && tab.pendingUrl!==sender.url))return false;
      if(sender.documentId){
        const contexts=await this.api.runtime.getContexts({documentIds:[sender.documentId],contextTypes:['TAB']});
        return contexts.some(c=>c.tabId===sender.tab.id && c.documentUrl===sender.url);
      }
      return true;
    }
    async capture(tabId,url){
      if(!url || !/^https?:/.test(url) || !new URL(url).hash.startsWith(S.MARKER))return;
      const tab=await this.api.tabs.get(tabId);
      if(tab.url!==url && tab.pendingUrl!==url)return;
      let data,error;
      try{data=S.decode(url)}catch(e){error=e.message}
      const token=C.id();
      await this.api.storage.session.set({[this.key(tabId)]:{token,data,error,expires:Date.now()+TTL}});
      await this.api.tabs.update(tabId,{url:this.api.runtime.getURL('popup.html')+'?receive='+token});
    }
    async pending(sender,token){
      const tabId=sender.tab?.id;
      if(!Number.isInteger(tabId) || sender.url!==this.api.runtime.getURL('popup.html')+'?receive='+token)throw Error('Open the share preview again.');
      const value=(await this.api.storage.session.get(this.key(tabId)))[this.key(tabId)];
      if(!value || value.token!==token || value.expires<Date.now())throw Error('Share preview expired. Open the link again.');
      if(!await this.isPreview(sender))throw Error('Open the share preview again.');
      return {...value,tabId};
    }
    async handle(message,sender,trustedEditor=false){
      if(message.type==='headerly:share-create'){
        if(!trustedEditor&&sender.url!==this.api.runtime.getURL('popup.html'))throw Error('Open the Headerly popup to share.');
        const params=new URL(sender.url).searchParams;
        const workspace=trustedEditor&&params.get('view')==='workspace';
        const tab=workspace?(params.has('sourceTab')?await this.api.tabs.get(Number(params.get('sourceTab'))).catch(()=>null):null):trustedEditor&&sender.frameId>0?await this.api.tabs.get(sender.tab.id):(await this.api.tabs.query({active:true,currentWindow:true}))[0];
        if(workspace&&(!tab?.url||!/^https?:/.test(tab.url)))throw Error('Source page closed. Reopen the workspace from a web page.');
        if(!tab?.url || !/^https?:/.test(tab.url))throw Error('Open an HTTP or HTTPS page first.');
        const p=this.engine.state.profiles.find(p=>p.id===this.engine.state.active);
        if(p.error)throw Error(p.error);
        return {ok:true,...S.encode(p,tab.url)};
      }
      const pending=await this.pending(sender,message.token);
      if(message.type==='headerly:share-preview')return {ok:true,data:pending.data,error:pending.error};
      if(message.type==='headerly:share-cancel'){
        await this.api.storage.session.remove(this.key(pending.tabId));
        await this.api.tabs.remove(pending.tabId);
        return {ok:true};
      }
      if(message.type!=='headerly:share-accept')throw Error('Unknown action.');
      if(pending.error)throw Error(pending.error);
      const before=C.clone(this.engine.state),next=C.clone(before),p=C.clone(pending.data.profile);
      if(next.profiles.length>=20)throw Error('Import would exceed 20 profiles.');
      p.id=C.id();p.tabOnly=true;p.tabId=pending.tabId;
      // Validation happens before writing anything, and browser rules before navigation.
      p.committed=C.compile(p);
      next.profiles.push(p);next.active=p.id;next.paused=false;
      const result=await this.engine.update(next,true,before.revision);
      if(!result.ok){
        await this.engine.update(before,true,this.engine.state.revision);
        throw Error(result.error);
      }
      try{
        if(!await this.isPreview(sender))throw Error('Tab changed');
        await this.api.tabs.update(pending.tabId,{url:pending.data.url});
      }catch(error){
        await this.engine.update(before,true,this.engine.state.revision);
        throw Error('Could not open shared page. Previous configuration restored.');
      }
      await this.api.storage.session.remove(this.key(pending.tabId));
      return {ok:true};
    }
    async removed(tabId){await this.api.storage.session.remove(this.key(tabId))}
  }
  root.HeaderlyShareController=HeaderlyShareController;
  if(typeof module!=='undefined')module.exports=HeaderlyShareController;
})(globalThis);
