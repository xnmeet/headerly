/* Runs only in Chrome's isolated world. The page receives no configuration or bridge API. */
(()=>{
  if(globalThis.__headerlyOverlayHost)return;
  globalThis.__headerlyOverlayHost=true;
  let host,frame,panel,motion,leaving,token,timeout,previousFocus;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.hidden;
  const remove=()=>{
    clearTimeout(timeout);motion?.cancel();document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape);document.removeEventListener('visibilitychange',visibility);
    const restore=document.activeElement===host;
    host?.remove();host=null;frame=null;panel=null;motion=null;leaving=null;token=null;
    if(restore&&previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
  };
  const enter=()=>{
    if(!host||leaving||host.dataset.phase)return;
    const current=host;host.dataset.phase='entering';panel.style.opacity='1';
    motion=panel.animate([{opacity:0,transform:'translateY(-6px) scale(.985)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:reduced()?0:180,easing:'cubic-bezier(.16,1,.3,1)'});
    motion.finished.then(()=>{if(host===current&&!leaving)host.dataset.phase='open'}).catch(()=>{});
  };
  const leave=()=>{
    if(!host)return Promise.resolve();
    if(leaving)return leaving;
    const current=host;host.dataset.phase='closing';host.style.setProperty('pointer-events','none','important');
    const from=getComputedStyle(panel);const start={opacity:from.opacity,transform:from.transform};motion?.cancel();
    motion=panel.animate([start,{opacity:0,transform:'translateY(-4px) scale(.99)'}],{duration:reduced()?0:120,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
    leaving=motion.finished.catch(()=>{}).then(()=>{if(host===current)remove()});return leaving;
  };
  const close=()=>{if(token)chrome.runtime.sendMessage({type:'headerly:overlay-dismiss',token}).catch(remove)};
  const outside=e=>{if(host&&!e.composedPath().includes(host))close()};
  const escape=e=>{if(e.key==='Escape'&&!e.defaultPrevented)close()};
  const visibility=()=>{if(document.hidden)close()};
  chrome.runtime.onMessage.addListener((message,sender,reply)=>{
    if(sender.id!==chrome.runtime.id)return;
    if(message.type==='headerly:overlay-ping'){reply({open:!!host?.isConnected&&token===message.token});return}
    if(message.type==='headerly:overlay-remove'&&token===message.token){leave().then(()=>reply({ok:true}));return true}
    if(message.type==='headerly:overlay-ready'&&token===message.token){clearTimeout(timeout);enter();frame?.focus();reply({ok:true});return}
    if(message.type!=='headerly:overlay-show')return;
    remove();token=message.token;previousFocus=document.activeElement;
    host=document.createElement('div');host.setAttribute('popover','manual');host.setAttribute('data-headerly-overlay','');
    // Inline important resets defeat host-page author styles. The top layer escapes transforms and stacking contexts.
    const styles={all:'initial',position:'fixed',inset:'auto',top:'12px',right:'clamp(12px, calc(100vw - 572px), 220px)',left:'auto',bottom:'auto',margin:'0',padding:'0',border:'0',width:'min(560px, calc(100vw - 24px))',height:'min(480px, calc(100dvh - 24px))','min-width':'0','min-height':'0','max-width':'none','max-height':'none','box-sizing':'border-box',display:'block',visibility:'visible',opacity:'1',transform:'none',filter:'none',isolation:'isolate','pointer-events':'auto','z-index':'2147483647',background:'transparent','border-radius':'24px','box-shadow':'0 18px 60px #0005, 0 0 0 1px #ffffff14',overflow:'hidden',animation:'none',transition:'none','color-scheme':'normal'};
    for(const [name,value]of Object.entries(styles))host.style.setProperty(name,value,'important');
    host.style.setProperty('box-shadow','none','important');host.style.setProperty('overflow','visible','important');
    const shadow=host.attachShadow({mode:'closed'}),style=document.createElement('style');
    style.textContent=':host::backdrop{all:initial!important;background:transparent!important;pointer-events:none!important}.panel{width:100%;height:100%;border-radius:24px;overflow:hidden;opacity:0;transform-origin:top right;box-shadow:0 18px 60px #0005,0 0 0 1px #ffffff14}iframe{all:initial;display:block;width:100%;height:100%;border:0;color-scheme:normal}';
    panel=document.createElement('div');panel.className='panel';
    frame=document.createElement('iframe');frame.src=message.url;frame.title='Headerly';frame.setAttribute('allow','clipboard-write');
    panel.append(frame);shadow.append(style,panel);document.documentElement.append(host);
    try{host.showPopover()}catch{remove();reply({ok:false});return}
    document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',escape);document.addEventListener('visibilitychange',visibility);
    const value=token;
    timeout=setTimeout(()=>{if(token===value)chrome.runtime.sendMessage({type:'headerly:overlay-failed',token:value}).catch(()=>{})},5000);
    reply({ok:true});
  });
})();
