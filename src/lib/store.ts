import {useSyncExternalStore} from 'react';
import {C, H, current, installed, type State, type Profile, type Section} from './model';

type View={state:State;headerNames:string[];ready:boolean;editing:boolean;applying:number;error:string};
type Reply={ok:boolean;state?:State;error?:string;conflict?:boolean;headerNames?:string[]};
const params=new URLSearchParams(location.search);
const key='headerly.mod.v4.'+(params.get('preview')||'installed');
class PopupStore {
  private view:View={state:C.fresh(),headerNames:[],ready:false,editing:false,applying:0,error:''};
  private historyQueue=Promise.resolve();
  private listeners=new Set<()=>void>();
  private queue=Promise.resolve();
  private pending=0;
  private serial=0;
  private revision=0;
  private conflicted=false;
  private started=false;
  memoryOnly=false;
  subscribe=(listener:()=>void)=>{this.listeners.add(listener);return ()=>this.listeners.delete(listener)};
  snapshot=()=>this.view;
  private emit(partial:Partial<View>={}){this.view={...this.view,...partial};this.listeners.forEach(fn=>fn())}
  async init(){
    if(this.started)return;this.started=true;
    try{
      let state=this.view.state;
      if(installed){
        const reply:Reply=await chrome.runtime.sendMessage({type:'headerly:get'});
        if(!reply.ok||!reply.state)throw Error(reply.error||'无法载入配置。');
        state=reply.state;this.revision=state.revision;
        this.emit({headerNames:H.remember(reply.headerNames,[])});
        chrome.storage.onChanged.addListener((changes:Record<string,{newValue?:unknown}>,area:string)=>{
          if(area==='local'&&changes[H.KEY])this.emit({headerNames:H.remember(changes[H.KEY].newValue,[])});
        });
        chrome.storage.onChanged.addListener((changes:Record<string,{newValue?:State}>,area:string)=>{
          const next=changes['headerly.state.v1']?.newValue;
          if(area!=='session'||!next||this.pending||next.revision<=this.revision)return;
          if(this.view.editing){this.conflicted=true;this.emit({error:'配置已在其他窗口更新，请关闭后重新打开插件。'});return}
          this.revision=next.revision;this.emit({state:next});
        });
      }else{
        try{const saved=JSON.parse(sessionStorage.getItem(key)||'null');if(saved?.version===4)state=saved;this.emit({headerNames:H.remember(JSON.parse(sessionStorage.getItem(key+'.names')||'[]'),[])})}catch{this.memoryOnly=true}
        const stage=params.get('stage');
        if(stage){
          state=C.fresh();const p=current(state);
          if(stage!=='empty'){
            p.name='API 联调';p.request=[C.row('Authorization','Bearer demo-token'),C.row('X-Environment','staging')];
            p.request[0].comment='测试身份';p.response=[C.row('X-Debug-Mode','enabled')];
            p.filters=[{id:C.id(),type:'include',value:'https://api.example.com/*',enabled:true}];
            const q=C.profile('本地开发');q.request=[C.row('X-Environment','local')];q.committed=C.compile(q);state.profiles.push(q);
            if(stage==='details'){p.request=[C.row('X-Debug','true')];p.request[0].comment='接口调试';p.response=[];p.filters=[]}
            if(stage==='filters'){p.response=[];p.tabOnly=true;p.tabId=0;p.filters.push({id:C.id(),type:'exclude',value:'https://api.example.com/private/*',enabled:true})}
            p.committed=C.compile(p);
          }
        }
      }
      this.emit({state,ready:true});
    }catch(error){this.emit({error:(error as Error).message,ready:false})}
  }
  change(edit:(state:State,p:Profile)=>void,mode:'apply'|'draft'|'save'='apply'){
    if(this.conflicted)throw Error('配置已更新，请重新打开插件后编辑。');
    const state=C.clone(this.view.state);edit(state,current(state));
    if(!installed&&mode==='apply'){
      const p=current(state);try{p.committed=C.compile(p);p.error=''}catch(error){p.error=(error as Error).message}
    }
    this.emit({state,editing:mode==='draft'?true:mode==='apply'?false:this.view.editing,error:''});
    this.save(state,mode==='apply');
  }
  commit=()=>{if(this.view.editing)this.change(()=>{},'apply')};
  editHeader(section:Section,id:string,field:'name'|'value'|'comment',value:string){
    this.change((_s,p)=>{p[section].find(row=>row.id===id)![field]=value},'draft');
  }
  rememberName=(name:string)=>{
    if(!H.remember([], [name]).length)return;
    if(!installed){
      const headerNames=H.remember(this.view.headerNames,[name]);this.emit({headerNames});
      try{sessionStorage.setItem(key+'.names',JSON.stringify(headerNames))}catch{this.memoryOnly=true}
      return;
    }
    this.historyQueue=this.historyQueue.then(async()=>{
      const reply:Reply=await chrome.runtime.sendMessage({type:'headerly:remember-name',name});
      if(!reply.ok)throw Error(reply.error||'名称历史保存失败');
      if(reply.headerNames)this.emit({headerNames:reply.headerNames});
    }).catch(error=>this.emit({error:'名称历史保存失败：'+error.message}));
  };
  setAll(section:Section|'filters',enabled:boolean){
    this.change((_s,p)=>{p[section+'On' as 'requestOn'|'responseOn'|'filtersOn']=true;p[section].forEach(row=>{row.enabled=enabled})});
  }
  setRowEnabled(section:Section|'filters',id:string,enabled:boolean){
    this.change((_s,p)=>{
      const group=section+'On' as 'requestOn'|'responseOn'|'filtersOn';
      if(!p[group]){p[section].forEach(row=>{row.enabled=false});p[group]=true}
      p[section].find(row=>row.id===id)!.enabled=enabled;
    });
  }
  private save(state:State,apply:boolean){
    if(!installed){
      try{if(!this.memoryOnly){sessionStorage.setItem(key,JSON.stringify(state));sessionStorage.setItem(key+'.names',JSON.stringify(this.view.headerNames))}}catch{this.memoryOnly=true}return;
    }
    const snapshot=C.clone(state),serial=++this.serial;
    this.pending++;if(apply)this.emit({applying:this.view.applying+1});
    this.queue=this.queue.then(async()=>{
      if(this.conflicted)return;
      const reply:Reply=await chrome.runtime.sendMessage({type:'headerly:update',state:snapshot,apply,revision:this.revision});
      if(reply.state)this.revision=reply.state.revision;
      this.conflicted=!!reply.conflict;
      if(serial===this.serial){
        const state=C.clone(this.view.state);
        for(const p of state.profiles){const saved=reply.state?.profiles.find(x=>x.id===p.id);if(saved){p.committed=saved.committed;p.error=saved.error}}
        state.revision=this.revision;
        if(reply.state){state.paused=reply.state.paused;if(state.profiles.some(p=>p.id===reply.state!.active))state.active=reply.state.active}
        this.emit({state,error:reply.ok?'':reply.error||'保存失败，请重试。'});
      }
    }).catch(error=>this.emit({error:'保存失败：'+error.message})).finally(()=>{
      this.pending--;if(apply)this.emit({applying:this.view.applying-1});
    });
  }
  addHeader(section:Section){
    const row=C.row();this.change((_s,p)=>{if(p[section].length>=100)throw Error('每区最多 100 行。');p[section].push(row)},'save');return row.id;
  }
  newProfile(){
    this.commit();const p=C.profile('配置 '+(this.view.state.profiles.length+1));
    this.change(s=>{if(s.profiles.length>=20)throw Error('最多 20 份配置。');s.profiles.push(p);s.active=p.id});return p.request[0].id;
  }
  async toggleTab(){
    const p=current(this.view.state);
    if(p.tabOnly&&p.tabId!==null){this.change((_s,p)=>{p.tabOnly=false;p.tabId=null});return}
    let tabId=0;
    if(installed){const [tab]=await chrome.tabs.query({active:true,currentWindow:true});if(!tab||!/^https?:/.test(tab.url||''))throw Error('请先切换到 HTTP / HTTPS 网页。');tabId=tab.id}
    this.change((_s,p)=>{p.tabOnly=true;p.tabId=tabId});
  }
  export(){
    this.commit();const p=C.clone(current(this.view.state));
    const {committed,error,id,tabId,...data}=p;data.tabOnly=false;
    for(const section of ['request','response'] as const)for(const h of data[section])if(C.sensitive(h.name)){h.value='';h.enabled=false}
    return JSON.stringify({schemaVersion:4,profiles:[data]},null,2);
  }
  import(text:string){
    if(text.length>150000)throw Error('导入文件超过 150 KB。');
    const data=JSON.parse(text);if(data.schemaVersion!==4||!Array.isArray(data.profiles)||!data.profiles.length)throw Error('需要 Headerly schemaVersion 4 格式。');
    if(this.view.state.profiles.length+data.profiles.length>20)throw Error('导入后超过 20 份配置。');
    const profiles:Profile[]=data.profiles.map((raw:Profile)=>{
      const p={...raw,id:C.id(),tabOnly:false,tabId:null};
      for(const section of ['request','response','filters'] as const){if(!Array.isArray(p[section]))throw Error('配置结构不完整。');p[section]=p[section].map(h=>({...h,id:C.id()})) as never}
      const clean=C.validateState({version:4,revision:0,active:p.id,profiles:[p],paused:true}).profiles[0];
      clean.committed=C.compile(clean);return clean;
    });
    this.change(s=>{s.profiles.push(...profiles);s.active=profiles[0].id;s.paused=true});
  }
}
export const store=new PopupStore();
export const useStore=()=>useSyncExternalStore(store.subscribe,store.snapshot);
