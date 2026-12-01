/* Existing regression suites explicitly opt into English, independent of host UI language. */
module.exports=async(context,worker)=>{
  const page=await context.newPage();
  try{
    await page.goto(`chrome-extension://${new URL(worker.url()).host}/popup.html`);
    await page.evaluate(()=>chrome.storage.local.set({'headerly.locale':'en'}));
    await page.locator('#app').waitFor();
    await page.waitForFunction(()=>document.documentElement.lang==='en');
    await page.evaluate(async()=>{
      const {state}=await chrome.runtime.sendMessage({type:'headerly:get'});
      if(state.revision===0&&state.profiles.length===1&&state.profiles[0].name==='默认配置'){
        state.profiles[0].name='Default';
        const reply=await chrome.runtime.sendMessage({type:'headerly:update',state,revision:state.revision,apply:false});
        if(!reply.ok)throw Error(reply.error);
      }
    });
  }finally{await page.close()}
};
