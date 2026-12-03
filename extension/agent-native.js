/* No web listener or polling. Missing host is normal for non-agent users. */
((root)=>{
  'use strict';
  root.connectHeaderlyAgent=async function(api,engine,ready){
    await ready;const key='headerly.agent.instance';let instance=(await api.storage.local.get(key))[key];
    if(!/^[a-f0-9]{32}$/.test(instance||'')){instance=crypto.randomUUID().replaceAll('-','');await api.storage.local.set({[key]:instance});}
    const controller=new root.HeaderlyAgentAPI(engine,api);let attempts=0;
    const connect=()=>{
      const port=api.runtime.connectNative('com.headerly.agent');let pending=0;
      port.postMessage({type:'hello',instance,extensionId:api.runtime.id,version:api.runtime.getManifest().version});
      port.onMessage.addListener(message=>{
        if(message?.type==='ready')return;
        if(message?.type!=='command'||typeof message.transportId!=='string')return;
        if(pending>=16){port.postMessage({type:'result',transportId:message.transportId,result:{v:1,id:message.command?.id,ok:false,error:{code:'BUSY',message:'Too many pending commands.'}}});return;}
        pending++;
        engine.enqueue(()=>controller.handle(message.command)).then(result=>{try{port.postMessage({type:'result',transportId:message.transportId,result});}catch{}}).finally(()=>pending--);
      });
      port.onDisconnect.addListener(()=>{
        const error=api.runtime.lastError?.message||'';
        if(!/not found|forbidden/i.test(error)&&attempts++<3)setTimeout(connect,1000*attempts);
      });
    };connect();
  };
})(globalThis);
