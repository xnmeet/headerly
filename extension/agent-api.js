/* Local automation protocol. Never exposed to content scripts or web pages. */
((root) => {
  'use strict';
  const C=root.HeaderlyCore;
  const sections=['request','response','cookie','query','csp','redirects','filters'];
  const operations=['capabilities','status','tabs.list','profiles.list','profile.get','profile.create','profile.patch','profile.delete','profile.validate','profile.apply','runtime.select'];
  const fail=(code,message)=>{throw Object.assign(Error(message),{code});};
  function fields(x,allowed){
    if(!x||typeof x!=='object'||Array.isArray(x))fail('INVALID_ARGUMENT','Expected an object.');
    for(const k of Object.keys(x))if(!allowed.includes(k))fail('INVALID_ARGUMENT',`Unknown field: ${k}`);
  }
  class HeaderlyAgentAPI {
    constructor(engine,api){this.engine=engine;this.api=api;}
    dirty(p){try{return JSON.stringify(C.compile(p))!==JSON.stringify(p.committed);}catch{return true;}}
    status(){const s=this.engine.state,p=s.profiles.find(p=>p.id===s.active);return {revision:s.revision,activeProfileId:s.active,paused:s.paused,profileCount:s.profiles.length,installedRuleCount:this.engine.appliedRules?.length??0,hasDraftChanges:this.dirty(p),hasError:!!p.error};}
    view(p,reveal=false){
      const result=C.clone(p);
      // Arbitrarily named values may be credentials: redact all values, not only known secrets.
      const redact=obj=>{if(!obj||typeof obj!=='object')return;for(const k of Object.keys(obj)){
        if(['value','from','to','comment','error'].includes(k)&&typeof obj[k]==='string'&&obj[k])obj[k]='[REDACTED]';else redact(obj[k]);
      }};
      if(!reveal)redact(result);result.hasDraftChanges=this.dirty(p);return result;
    }
    async validate(p){
      const c=C.compile(p);if(p.tabOnly)await this.api.tabs.get(p.tabId);
      const candidate=C.clone(this.engine.state);candidate.paused=false;candidate.active=p.id;
      candidate.profiles.find(x=>x.id===p.id).committed=c;
      const rules=await this.engine.rulesFor(candidate);
      for(const r of rules)if(r.condition.regexFilter)await this.engine.checkRegex(r.condition.regexFilter,!!r.action.redirect?.regexSubstitution);
      return {valid:true,ruleCount:rules.length};
    }
    async save(next,apply){
      const r=await this.engine.update(next,apply,this.engine.state.revision);
      if(!r.ok)fail(r.conflict?'REVISION_CONFLICT':'APPLY_FAILED','Changes were not applied. Read status before retrying.');
      if(apply&&this.engine.state.profiles.find(p=>p.id===next.active).error)fail('APPLY_FAILED','The draft did not apply; previous rules retained.');
    }
    async handle(command){
      let id=null;
      try{
        fields(command,['v','id','op','expectedRevision','params']);
        if(command.v!==1)fail('UNSUPPORTED_VERSION','Use protocol version 1.');
        if(typeof command.id!=='string'||!command.id.length||command.id.length>100)fail('INVALID_ARGUMENT','Request id required.');id=command.id;
        if(!operations.includes(command.op))fail('UNKNOWN_OPERATION','Unsupported operation.');
        const p=command.params??{},s=this.engine.state,op=command.op;fields(p,Object.keys(p));let data;
        if(op==='capabilities'){
          fields(p,[]);data={protocol:1,operations,sections,filterTypes:['include','exclude','regex','excludeRegex','method','resource','pageDomain','initiatorDomain','requestDomain','excludeDomain'],methods:C.METHODS,resources:C.RESOURCES,limits:{profiles:20,rowsPerSection:100,filters:50,redirects:50,messageBytes:524288},reads:'values redacted',writes:'draft by default',transport:'native-messaging',multiProfile:false};
        }else if(op==='status'){fields(p,[]);data=this.status();}
        else if(op==='tabs.list'){fields(p,[]);data=(await this.api.tabs.query({})).filter(t=>/^https?:/.test(t.url||'')).map(t=>({id:t.id,windowId:t.windowId,groupId:t.groupId,active:t.active,origin:new URL(t.url).origin}));}
        else if(op==='profiles.list'){fields(p,[]);data=s.profiles.map(x=>({id:x.id,name:x.name,active:x.id===s.active,hasDraftChanges:this.dirty(x),hasError:!!x.error}));}
        else{
          if(!['profile.get','profile.validate'].includes(op)&&(!Number.isInteger(command.expectedRevision)||command.expectedRevision!==s.revision))fail('REVISION_CONFLICT','Read status and reconcile changes before retrying.');
          const next=C.clone(s);let profile=next.profiles.find(x=>x.id===p.profileId);
          if(op!=='profile.create'&&!profile)fail('NOT_FOUND','Profile not found.');
          if(op==='profile.get'){fields(p,['profileId','reveal']);if(p.reveal!==undefined&&typeof p.reveal!=='boolean')fail('INVALID_ARGUMENT','reveal must be boolean.');data=this.view(profile,p.reveal===true);}
          else if(op==='profile.validate'){fields(p,['profileId']);data=await this.validate(profile);}
          else if(op==='profile.create'){
            fields(p,['name']);if(typeof p.name!=='string'||!p.name.trim())fail('INVALID_ARGUMENT','Profile name required.');
            profile=C.profile(p.name);profile.request=[];profile.tabScope={mode:'selected',tabs:[],groups:[],windows:[]};
            next.profiles.push(profile);await this.save(next,false);data={profileId:profile.id,saved:true,applied:false};
          }else if(op==='profile.patch'){
            fields(p,['profileId','fields','edits']);const update=p.fields??{};
            fields(update,['name',...sections.map(x=>x+'On'),'cookieMode','scope']);
            for(const [k,v]of Object.entries(update)){
              if(k.endsWith('On')&&typeof v!=='boolean')fail('INVALID_ARGUMENT','Section flags must be boolean.');
              if(k==='scope'){
                fields(v,['mode','tabId','tabs','groups','windows']);delete profile.tabScope;profile.tabOnly=false;profile.tabId=null;
                if(v.mode==='tab'){if(!Number.isInteger(v.tabId)||v.tabId<0)fail('INVALID_ARGUMENT','tabId required.');profile.tabOnly=true;profile.tabId=v.tabId;}
                else if(v.mode==='selected')profile.tabScope={mode:'selected',tabs:v.tabs??[],groups:v.groups??[],windows:v.windows??[]};
                else if(v.mode!=='all')fail('INVALID_ARGUMENT','Scope must be all, tab or selected.');
              }else profile[k]=v;
            }
            if(p.edits!==undefined&&(!Array.isArray(p.edits)||p.edits.length>200))fail('INVALID_ARGUMENT','Up to 200 edits per command.');
            const ids=[];
            for(const edit of p.edits??[]){
              fields(edit,['section','action','id','row','index']);if(!sections.includes(edit.section))fail('INVALID_ARGUMENT','Unknown section.');
              const rows=profile[edit.section],index=rows.findIndex(r=>r.id===edit.id);
              if(edit.action==='add'||edit.action==='update'){
                fields(edit.row,edit.section==='filters'?['type','value','enabled']:edit.section==='redirects'?['from','to','mode','enabled','comment']:['name','value','enabled','op','comment']);
                if('enabled'in edit.row&&typeof edit.row.enabled!=='boolean')fail('INVALID_ARGUMENT','enabled must be boolean.');
                if(edit.action==='add'){
                  const base=edit.section==='filters'?{id:C.id(),type:'include',value:'',enabled:true}:edit.section==='redirects'?{id:C.id(),from:'',to:'',mode:'exact',enabled:true,comment:''}:C.row();
                  Object.assign(base,edit.row);rows.push(base);ids.push(base.id);
                }else{if(index<0)fail('NOT_FOUND','Row not found.');Object.assign(rows[index],edit.row);}
              }else if(edit.action==='delete'){if(index<0)fail('NOT_FOUND','Row not found.');rows.splice(index,1);}
              else if(edit.action==='move'){if(index<0||!Number.isInteger(edit.index)||edit.index<0||edit.index>=rows.length)fail('INVALID_ARGUMENT','Invalid row move.');rows.splice(edit.index,0,rows.splice(index,1)[0]);}
              else fail('INVALID_ARGUMENT','Unknown edit action.');
            }
            await this.save(next,false);data={profileId:profile.id,rowIds:ids,saved:true,applied:false};
          }else if(op==='profile.delete'){
            fields(p,['profileId']);if(profile.id===s.active)fail('ACTIVE_PROFILE','Select another profile before deleting.');next.profiles=next.profiles.filter(x=>x.id!==profile.id);await this.save(next,false);data={deleted:true};
          }else if(op==='profile.apply'){
            fields(p,['profileId','resume']);if(p.resume!==undefined&&typeof p.resume!=='boolean')fail('INVALID_ARGUMENT','resume must be boolean.');
            await this.validate(profile);next.active=profile.id;if(p.resume===true)next.paused=false;
            await this.save(next,true);const installedRuleCount=this.engine.appliedRules?.length??0;
            data={profileId:profile.id,applied:true,running:!this.engine.state.paused&&installedRuleCount>0,installedRuleCount};
          }else if(op==='runtime.select'){
            fields(p,['profileId','paused']);if(typeof p.paused!=='boolean')fail('INVALID_ARGUMENT','paused must be boolean.');
            // Restore/switch committed snapshots without silently applying pending UI drafts.
            next.active=profile.id;next.paused=p.paused;next.revision++;
            try{await this.engine.replaceRules(await this.engine.rulesFor(next));await this.engine.store(next);}
            catch(error){await this.engine.replaceRules(await this.engine.rulesFor(s));await this.engine.store(s);throw error;}
            this.engine.state=next;await this.engine.badge().catch(()=>{});data=this.status();
          }
        }
        const response={v:1,id,ok:true,revision:this.engine.state.revision,data};
        if(new TextEncoder().encode(JSON.stringify(response)).length>500000)fail('TOO_LARGE','Response exceeds transport limit. Read without reveal.');
        return response;
      }catch(error){
        return {v:1,id,ok:false,revision:this.engine.state?.revision,error:{code:error.code||'VALIDATION_OR_APPLY_FAILED',message:error.code?error.message:'Configuration could not be validated or applied. Check rule syntax and browser support; previous running rules are retained.'}};
      }
    }
  }
  const install=root.installHeaderlyAgentWorkflows||(typeof require==='function'?require('./agent-workflows.js'):null);
  if(install)install(HeaderlyAgentAPI);
  root.HeaderlyAgentAPI=HeaderlyAgentAPI;if(typeof module!=='undefined')module.exports=HeaderlyAgentAPI;
})(globalThis);
