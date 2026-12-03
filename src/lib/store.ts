import {useSyncExternalStore} from 'react';
import {initLocale,t} from './i18n';
import {C, H, current, installed, type State, type Profile, type Section,type RowSection,type RuleSection} from './model';

type View={state:State;headerNames:string[];ready:boolean;editing:boolean;applying:number;error:string};
type Reply={ok:boolean;state?:State;error?:string;conflict?:boolean;headerNames?:string[];capabilities?:{redirectModes?:boolean;cookieAppend?:boolean;csp?:boolean;composedScopes?:boolean}};
const params=new URLSearchParams(location.search);
const key='headerly.mod.v4.'+(params.get('preview')||'installed');
class PopupStore {
  private view:View={state:C.fresh(),headerNames:[],ready:false,editing:false,applying:0,error:''};
  private historyQueue=Promise.resolve();
  private historyUsesStorage=false;
  private cookieSupported=true;
  private advancedSupported=true;
  private redirectModesSupported=true;
  private cookieAppendSupported=true;
  private cspSupported=true;
  private composedSupported=true;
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
      await initLocale();
      let state=this.view.state;
      if(installed){
        const reply:Reply=await chrome.runtime.sendMessage({type:'headerly:get'});
        if(!reply.ok||!reply.state)throw Error(reply.error||'Could not load profiles.');
        state=reply.state;this.revision=state.revision;
        this.composedSupported=!!reply.capabilities?.composedScopes;
        this.cspSupported=!!reply.capabilities?.csp;this.redirectModesSupported=!!reply.capabilities?.redirectModes;this.cookieAppendSupported=!!reply.capabilities?.cookieAppend;
        this.cookieSupported=state.profiles.every(p=>Array.isArray(p.cookie));
        this.advancedSupported=state.profiles.every(p=>Array.isArray(p.query)&&Array.isArray(p.redirects));
        this.historyUsesStorage=!Array.isArray(reply.headerNames);
        const savedNames=this.historyUsesStorage?(await chrome.storage.local.get(H.KEY))[H.KEY]:reply.headerNames;
        this.emit({headerNames:H.remember(savedNames,[])});
        chrome.storage.onChanged.addListener((changes:Record<string,{newValue?:unknown}>,area:string)=>{
          if(area==='local'&&changes[H.KEY])this.emit({headerNames:H.remember(changes[H.KEY].newValue,[])});
        });
        chrome.storage.onChanged.addListener((changes:Record<string,{newValue?:State}>,area:string)=>{
          const next=changes['headerly.state.v1']?.newValue;
          if(area!=='session'||!next||this.pending||next.revision<=this.revision)return;
          if(this.view.editing){this.conflicted=true;this.emit({error:'Profile changed in another window. Reopen the popup.'});return}
          this.revision=next.revision;this.emit({state:next});
        });
      }else{
        try{const saved=JSON.parse(sessionStorage.getItem(key)||'null');if(saved?.version===4)state=saved;this.emit({headerNames:H.remember(JSON.parse(sessionStorage.getItem(key+'.names')||'[]'),[])})}catch{this.memoryOnly=true}
        const stage=params.get('stage');
        if(stage){
          state=C.fresh();const p=current(state);
          if(stage!=='empty'){
            p.name='API Staging';p.request=[C.row('Authorization','Bearer demo-token'),C.row('X-Environment','staging')];
            p.request[0].comment='Demo identity';p.response=[C.row('X-Debug-Mode','enabled')];
            p.filters=[{id:C.id(),type:'include',value:'https://api.example.com/*',enabled:true}];
            const q=C.profile('DEV Local');q.request=[C.row('X-Environment','local')];q.committed=C.compile(q);state.profiles.push(q);
            if(stage==='details'){p.request=[C.row('X-Debug','true')];p.request[0].comment='API debugging';p.response=[];p.filters=[]}
            if(stage==='filters'){p.response=[];p.tabOnly=true;p.tabId=0;p.filters.push({id:C.id(),type:'exclude',value:'https://api.example.com/private/*',enabled:true})}
            p.committed=C.compile(p);
          }
        }
      }
      for(const p of state.profiles){p.csp??=[];p.cspOn??=true;p.cookie??=[];p.cookieOn??=true;p.query??=[];p.queryOn??=true;p.redirects??=[];p.redirectsOn??=true}
      this.emit({state,ready:true});
    }catch(error){this.emit({error:(error as Error).message,ready:false})}
  }
  change(edit:(state:State,p:Profile)=>void,mode:'apply'|'draft'|'save'='apply'){
    if(this.conflicted)throw Error('Profile changed. Reopen the popup before editing.');
    const state=C.clone(this.view.state);edit(state,current(state));
    if(installed&&!this.composedSupported&&state.profiles.some(p=>p.tabScope||p.filters.some(f=>['regex','excludeRegex','initiatorDomain'].includes(f.type))))throw Error('Reload Headerly in chrome://extensions to enable the new rules.');
    if(installed&&!this.advancedSupported&&state.profiles.some(p=>p.query.length||p.redirects.length||p.filters.some(f=>['pageDomain','requestDomain','excludeDomain'].includes(f.type))))throw Error('Reload Headerly in chrome://extensions to enable the new rules.');
    if(installed&&state.profiles.some(p=>(!this.cspSupported&&p.csp.length)||(!this.redirectModesSupported&&p.redirects.some(r=>r.mode&&r.mode!=='exact'))||(!this.cookieAppendSupported&&p.cookieMode==='append'&&p.cookie.length)))throw Error('Reload Headerly in chrome://extensions to enable the new rules.');
    if(!installed&&mode==='apply'){
      const p=current(state);try{p.committed=C.compile(p);p.error=''}catch(error){p.error=(error as Error).message}
    }
    this.emit({state,editing:mode==='draft'?true:mode==='apply'?false:this.view.editing,error:''});
    this.save(state,mode==='apply');
  }
  commit=()=>{if(this.view.editing)this.change(()=>{},'apply')};
  async flush(){this.commit();await Promise.all([this.queue,this.historyQueue])}
  editHeader(section:RowSection,id:string,field:'name'|'value'|'comment',value:string){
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
      if(!this.historyUsesStorage){
        const reply:Reply=await chrome.runtime.sendMessage({type:'headerly:remember-name',name});
        if(reply.ok){
          if(reply.headerNames)this.emit({headerNames:H.remember(reply.headerNames,[])});
          return;
        }
        // An unpacked extension can load new UI assets while its old worker is still running.
        if(!/^(Unknown action\.?|未知操作[。.]?)$/i.test(reply.error||''))throw Error(reply.error||'Could not save header history.');
        this.historyUsesStorage=true;
      }
      // This isolated key never changes profiles, revisions or network rules.
      // Share a lock across popups so concurrent read/modify/write operations retain both names.
      await navigator.locks.request('headerly:name-history',async()=>{
        const previous=(await chrome.storage.local.get(H.KEY))[H.KEY];
        const headerNames=H.remember(previous,[name]);
        await chrome.storage.local.set({[H.KEY]:headerNames});
        this.emit({headerNames,...(this.view.error.startsWith('Could not save header history: ')?{error:''}:{})});
      });
    }).catch(error=>this.emit({error:'Could not save header history: '+error.message}));
  };
  setAll(section:RuleSection|'filters',enabled:boolean){
    this.change((_s,p)=>{p[section+'On' as 'requestOn'|'responseOn'|'cookieOn'|'queryOn'|'cspOn'|'redirectsOn'|'filtersOn']=true;p[section].forEach(row=>{row.enabled=enabled})});
  }
  setRowEnabled(section:RuleSection|'filters',id:string,enabled:boolean){
    this.change((_s,p)=>{
      const group=section+'On' as 'requestOn'|'responseOn'|'cookieOn'|'queryOn'|'cspOn'|'redirectsOn'|'filtersOn';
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
      // A newer snapshot includes these keystrokes; avoid queued redundant draft writes.
      if(!apply&&serial!==this.serial)return;
      const reply:Reply=await chrome.runtime.sendMessage({type:'headerly:update',state:snapshot,apply,revision:this.revision});
      if(reply.state)this.revision=reply.state.revision;
      this.conflicted=!!reply.conflict;
      if(serial===this.serial){
        const state=C.clone(this.view.state);
        for(const p of state.profiles){const saved=reply.state?.profiles.find(x=>x.id===p.id);if(saved){p.committed=saved.committed;p.error=saved.error}}
        state.revision=this.revision;
        if(reply.state){state.paused=reply.state.paused;if(state.profiles.some(p=>p.id===reply.state!.active))state.active=reply.state.active}
        this.emit({state,error:reply.ok?'':reply.error||'Could not save changes. Try again.'});
      }
    }).catch(error=>this.emit({error:'Could not save changes: '+error.message})).finally(()=>{
      this.pending--;if(apply)this.emit({applying:this.view.applying-1});
    });
  }
  addHeader(section:RowSection){
    if(section==='cookie'&&!this.cookieSupported)throw Error('Reload Headerly in chrome://extensions to enable Cookie editing.');
    const row=C.row();this.change((_s,p)=>{if(p[section].length>=100)throw Error('Up to 100 rows per section.');if(section==='cookie'&&!p.cookie.length)p.cookieMode='append';p[section].push(row)},'save');return row.id;
  }
  async addQuery(){
    const p=current(this.view.state);
    const scoped=p.tabOnly||p.tabScope||p.filtersOn&&p.filters.some(f=>f.enabled&&f.value.trim()&&['include','regex','pageDomain','initiatorDomain','requestDomain'].includes(f.type));
    const url=!p.query.length&&!scoped?(await this.currentPage()).url:null;
    const row=C.row();
    this.change((_s,p)=>{
      if(p.query.length>=100)throw Error('Up to 100 rows per section.');
      if(url){
        if(p.filters.length>=50)throw Error('Up to 50 filters per profile.');
        if(!p.filtersOn)p.filters.forEach(f=>{f.enabled=false});
        p.filtersOn=true;p.filters.push({id:C.id(),type:'include',value:new URL(url).origin+'/*',enabled:true});
      }
      p.query.push(row);
    },'save');return row.id;
  }
  pasteHeaders(text:string,section:Section='request'){
    const rows=globalThis.HeaderlyImport.headers(text);
    this.change((_s,p)=>{const previous=p[section].filter(h=>h.name||h.value);if(previous.length+rows.length>100)throw Error('Up to 100 rows per section.');p[section]=[...previous,...rows]});return rows[0].id;
  }
  moveHeader(section:RuleSection,id:string,offset:number){
    this.change((_s,p)=>{const list=p[section],i=list.findIndex(h=>h.id===id),j=i+offset;if(i<0||j<0||j>=list.length)return;[list[i],list[j]]=[list[j],list[i]]});
  }
  duplicateHeader(section:RuleSection,id:string){
    this.change((_s,p)=>{
      if(section==='redirects'&&p.redirects.length>=50)throw Error('Up to 50 redirect rules.');
      if(p[section].length>=100)throw Error('Up to 100 rows per section.');
      const rows:{id:string}[]=p[section],i=rows.findIndex(h=>h.id===id);if(i>=0)rows.splice(i+1,0,{...rows[i],id:C.id()});
    });
  }
  async currentPage(){
    if(!installed)return {id:0,url:'https://api.example.com/'};
    if(params.get('view')==='workspace'){
      const source=params.get('sourceTab');
      const tab=source!==null?await chrome.tabs.get(Number(source)).catch(()=>null):null;
      if(!tab||!/^https?:/.test(tab.url||''))throw Error('Source page closed. Reopen the workspace from a web page.');
      return tab as {id:number;url:string};
    }
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    if(!tab||!/^https?:/.test(tab.url||''))throw Error('Open an HTTP or HTTPS page first.');return tab as {id:number;url:string};
  }
  newProfile(){
    this.commit();const p=C.profile(t('Profile '+(this.view.state.profiles.length+1)));
    this.change(s=>{if(s.profiles.length>=20)throw Error('Up to 20 profiles.');s.profiles.push(p);s.active=p.id});return p.request[0].id;
  }
  deleteSelectedProfile(id:string){
    const {state}=this.view,index=state.profiles.findIndex(p=>p.id===id);
    if(state.profiles.length<=1||id!==state.active||index<0)return;
    const next=state.profiles[index+1]??state.profiles[index-1];
    this.change(s=>{s.profiles=s.profiles.filter(p=>p.id!==id);s.active=next.id;s.paused=true});
    return next.id;
  }
  async toggleTab(){
    const p=current(this.view.state);
    if(p.tabOnly&&p.tabId!==null){this.change((_s,p)=>{p.tabOnly=false;p.tabId=null;delete p.tabScope});return}
    let tabId=0;
    if(installed)tabId=(await this.currentPage()).id;
    this.change((_s,p)=>{p.tabOnly=true;p.tabId=tabId;delete p.tabScope});
  }
  export(){
    this.commit();const p=C.clone(current(this.view.state));
    const {committed,error,id,tabId,...data}=p;data.tabOnly=false;
    if(data.tabScope)data.tabScope={mode:'selected',tabs:[],groups:[],windows:[],expired:true};
    for(const section of ['request','response','cookie','query'] as const)for(const h of data[section])if(section==='cookie'||C.sensitive(h.name)){h.value='';h.enabled=false}
    return JSON.stringify({schemaVersion:4,profiles:[data]},null,2);
  }
  async share(){
    if(!installed)throw Error('Install Headerly to share this page.');
    this.commit();await this.queue;
    if(this.view.error)throw Error(this.view.error);
    const reply=await chrome.runtime.sendMessage({type:'headerly:share-create'});
    if(!reply.ok)throw Error(reply.error);
    return reply as {link:string;omitted:number};
  }
  async import(text:string){
    if(text.length>150000)throw Error('Import exceeds 150 KB.');
    let data;try{data=JSON.parse(text)}catch{try{data=(await import('json5')).default.parse(text)}catch{throw Error('Invalid JSON. Check the syntax and try again.')}}
    data={profiles:globalThis.HeaderlyImport.profiles(data)};
    if(!data.profiles.length)throw Error('Expected Headerly or ModHeader JSON.');
    if(this.view.state.profiles.length+data.profiles.length>20)throw Error('Import would exceed 20 profiles.');
    const profiles:Profile[]=data.profiles.map((raw:Profile)=>{
      const p={...raw,cookie:raw.cookie??[],csp:raw.csp??[],query:raw.query??[],redirects:raw.redirects??[],id:C.id(),tabOnly:false,tabId:null};
      if(p.tabScope)p.tabScope={mode:'selected',tabs:[],groups:[],windows:[],expired:true};
      for(const section of ['request','response','cookie','query','csp','redirects','filters'] as const){if(!Array.isArray(p[section]))throw Error('Incomplete profile structure.');p[section]=p[section].map(h=>({...h,id:C.id()})) as never}
      const clean=C.validateState({version:4,revision:0,active:p.id,profiles:[p],paused:true}).profiles[0];
      clean.committed=C.compile(clean);return clean;
    });
    this.change(s=>{s.profiles.push(...profiles);s.active=profiles[0].id;s.paused=true});
  }
}
export const store=new PopupStore();
export const useStore=()=>useSyncExternalStore(store.subscribe,store.snapshot);
