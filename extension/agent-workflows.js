/* Bounded agent workflows; wraps the low-level API without a second state writer. */
((root)=>{
  'use strict';
  const C=root.HeaderlyCore;
  const KEY='headerly.agent.requests',SESSION='headerly.agent.sessions',TTL=15*60*1000;
  const sections=['request','response','cookie','query','csp','redirects','filters'];
  const filters=['include','exclude','regex','excludeRegex','method','resource','pageDomain','initiatorDomain','requestDomain','excludeDomain'];
  const extra=['change.prepare','change.commit','session.start','session.end','session.list','profile.rows','profile.value','rules.explain','schema'];
  const writes=new Set(['profile.create','profile.patch','profile.delete','profile.apply','runtime.select','change.commit','session.start','session.end']);
  const fault=(code,message,details)=>{throw Object.assign(Error(message),{code,details});};
  function object(x,keys,path='params'){
    if(!x||typeof x!=='object'||Array.isArray(x))fault('INVALID_ARGUMENT','Expected object.',{path});
    for(const k of Object.keys(x))if(!keys.includes(k))fault('UNKNOWN_FIELD','Unknown field.',{path:path+'.'+k,allowed:keys});
  }
  const hash=async x=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(x))))).map(v=>v.toString(16).padStart(2,'0')).join('');
  const bool=(x,path)=>{if(x!==undefined&&typeof x!=='boolean')fault('INVALID_ARGUMENT','Expected boolean.',{path});};
  function integer(n,min,max,path){if(!Number.isInteger(n)||n<min||n>max)fault('INVALID_ARGUMENT',`Expected integer ${min}–${max}.`,{path});}
  function checkEdits(p){
    if(p.fields!==undefined){
      object(p.fields,['name',...sections.map(s=>s+'On'),'cookieMode','scope'],'fields');
      for(const [k,v]of Object.entries(p.fields))if(k.endsWith('On'))bool(v,'fields.'+k);
      if(p.fields.scope!==undefined){
        const scope=p.fields.scope;if(!scope||!['all','tab','selected'].includes(scope.mode))fault('INVALID_ARGUMENT','Scope mode must be all, tab or selected.',{path:'fields.scope.mode'});
        object(scope,scope.mode==='all'?['mode']:scope.mode==='tab'?['mode','tabId']:['mode','tabs','groups','windows'],'fields.scope');
      }
    }
    if(p.edits===undefined)return;
    if(!Array.isArray(p.edits)||p.edits.length>200)fault('INVALID_ARGUMENT','Provide at most 200 edits.',{path:'edits'});
    p.edits.forEach((e,i)=>{
      const path='edits.'+i;object(e,['section','action','id','row','index'],path);
      if(!sections.includes(e.section))fault('INVALID_ARGUMENT','Unknown section.',{path:path+'.section',allowed:sections});
      if(!['add','update','delete','move'].includes(e.action))fault('INVALID_ARGUMENT','Unknown action.',{path:path+'.action',allowed:['add','update','delete','move']});
      if(e.action!=='add'&&(typeof e.id!=='string'||!e.id))fault('INVALID_ARGUMENT','Observed row ID required.',{path:path+'.id'});
      if(e.action==='add'&&e.id!==undefined)fault('UNKNOWN_FIELD','Add generates its own row ID.',{path:path+'.id'});
      if(e.action==='move')integer(e.index,0,99,path+'.index');
      else if(e.index!==undefined)fault('UNKNOWN_FIELD','Only move accepts index.',{path:path+'.index'});
      if(['delete','move'].includes(e.action)&&e.row!==undefined)fault('UNKNOWN_FIELD','This action does not accept row data.',{path:path+'.row'});
      if(['add','update'].includes(e.action)){
        object(e.row,e.section==='filters'?['type','value','enabled']:e.section==='redirects'?['from','to','mode','enabled','comment']:['name','value','enabled','op','comment'],path+'.row');
        for(const [k,v]of Object.entries(e.row))if(k==='enabled')bool(v,path+'.row.enabled');else if(typeof v!=='string')fault('INVALID_ARGUMENT','Expected string.',{path:path+'.row.'+k});
        if(e.row.op!==undefined){const allowed=['cookie','csp'].includes(e.section)?['set']:e.section==='query'?['set','remove']:['set','append','remove'];if(!allowed.includes(e.row.op))fault('INVALID_ARGUMENT','Unsupported operation.',{path:path+'.row.op',allowed});}
        if(e.row.type!==undefined&&!filters.includes(e.row.type))fault('INVALID_ARGUMENT','Unknown filter type.',{path:path+'.row.type',allowed:filters});
        if(e.row.mode!==undefined&&!['exact','text','regex'].includes(e.row.mode))fault('INVALID_ARGUMENT','Unknown redirect mode.',{path:path+'.row.mode',allowed:['exact','text','regex']});
        for(const [k,v]of Object.entries(e.row))if(typeof v==='string'){
          const max=k==='comment'?200:k==='name'?256:['from','to'].includes(k)?2048:e.section==='filters'?1024:8192;
          if(v.length>max)fault('INVALID_ARGUMENT','Field exceeds length limit.',{path:path+'.row.'+k,maxLength:max});
        }
      }
    });
  }
  function sanitizeUrl(value){try{const u=new URL(value);return {origin:u.origin,path:u.pathname.slice(0,256),hasQuery:!!u.search};}catch{return {};}}
  function safeIssue(error,section,rowId){
    const m=error.message||'';let code='INVALID_RULE',field='value',hint='Check this row against the rule reference.';
    if(/valid header name/i.test(m)){code='INVALID_HEADER_NAME';field='name';hint='Use an HTTP token without spaces.';}
    else if(/line breaks|control characters|Latin-1/i.test(m)){code='INVALID_HEADER_VALUE';hint='Remove control characters or encode the value.';}
    else if(/does not support append/i.test(m)){code='UNSUPPORTED_APPEND';field='op';hint='Use Set for this header.';}
    else if(/regex|RE2|capture/i.test(m)){code='INVALID_REGEX';hint='Use RE2 without lookaround; check capture references.';}
    else if(/cookie name/i.test(m)){code='INVALID_COOKIE_NAME';field='name';hint='Use a valid unique cookie name.';}
    else if(/cookie value/i.test(m)){code='INVALID_COOKIE_VALUE';hint='URL-encode unsupported characters.';}
    else if(/domain/i.test(m)){code='INVALID_DOMAIN';hint='Use a hostname without scheme, path or wildcard.';}
    else if(/URL|Wildcards/i.test(m)){code='INVALID_URL';hint='Use a complete HTTP(S) URL or the supported URL glob syntax.';}
    else if(/method/i.test(m)){code='INVALID_METHOD';hint='Use a method listed by capabilities.';}
    else if(/CSP/i.test(m)){code='INVALID_CSP';hint='Use an ASCII directive value without semicolons or line breaks.';}
    return {code,message:hint,details:{section,rowId,field}};
  }
  function install(Agent){
    const low=Agent.prototype.handle,oldValidate=Agent.prototype.validate;
    Agent.prototype.commitState=async function(next){
      const previous=this.engine.state;next.revision=previous.revision+1;
      try{await this.engine.replaceRules(await this.engine.rulesFor(next));await this.engine.store(next);}
      catch{await this.engine.replaceRules(await this.engine.rulesFor(previous));await this.engine.store(previous);fault('APPLY_FAILED','Browser rejected the change; previous draft and running state retained.');}
      this.engine.state=next;await this.engine.badge().catch(()=>{});
    };
    Agent.prototype.validate=async function(p){
      // Isolate rows only on the error path, not on every successful validation.
      try{return await oldValidate.call(this,p);}catch(error){
        if(/Duplicate cookie name/i.test(error.message))fault('DUPLICATE_COOKIE','Cookie names must be unique among enabled rows.',{section:'cookie',field:'name'});
        if(/either Cookie/i.test(error.message))fault('COOKIE_CONFLICT','Use Cookie rows or a raw Cookie request header, not both.',{sections:['cookie','request']});
        if(/either CSP/i.test(error.message))fault('CSP_CONFLICT','Use CSP directives or a raw CSP response header, not both.',{sections:['csp','response']});
        for(const section of sections)if(p[section+'On']!==false)for(const row of p[section]||[])if(row.enabled!==false){
          const one=C.profile('validation');for(const s of sections)one[s]=[];one[section]=[row];one.cookieMode=p.cookieMode;
          try{C.compile(one);if(section==='filters'&&['regex','excludeRegex'].includes(row.type))await this.engine.checkRegex(row.value,false);if(section==='redirects'&&row.mode==='regex')await this.engine.checkRegex(row.from,true);}
          catch(e){const issue=safeIssue(e,section,row.id);fault(issue.code,issue.message,issue.details);}
        }
        if(p.tabOnly){try{await this.api.tabs.get(p.tabId);}catch{fault('TAB_NOT_FOUND','Target tab no longer exists.',{field:'scope.tabId'});}}
        fault('INVALID_CONFIGURATION','Rules conflict or are not supported together. Check Cookie/CSP conflicts, redirect cycles and browser capabilities.');
      }
    };
    Agent.prototype.plan=async function(profile,preview){
      this.plans??=new Map();const now=Date.now();for(const [k,v]of this.plans)if(v.expires<now)this.plans.delete(k);
      if(this.plans.size>=8)this.plans.delete(this.plans.keys().next().value);
      const validation=await this.validate(profile),token=C.id();
      this.plans.set(token,{profile:C.clone(profile),revision:this.engine.state.revision,expires:now+120000});
      return {planToken:token,expiresInSeconds:120,revision:this.engine.state.revision,profileId:profile.id,ruleCount:validation.ruleCount,preview,
        warnings:validation.ruleCount?[]:['No executable rules for this scope or no enabled actions.']};
    };
    Agent.prototype.applyPlan=async function(p,revision){
      object(p,['planToken','profileId','resume']);bool(p.resume,'params.resume');
      const plan=this.plans?.get(p.planToken);
      if(!plan||plan.expires<Date.now())fault('PLAN_EXPIRED','Prepare or validate again to obtain a fresh plan token.');
      if(plan.revision!==revision||revision!==this.engine.state.revision)fault('REVISION_CONFLICT','State changed after preview; prepare again.');
      if(p.profileId!==undefined&&p.profileId!==plan.profile.id)fault('PLAN_TARGET_MISMATCH','Plan belongs to another profile.');
      await this.validate(plan.profile);
      const next=C.clone(this.engine.state);next.profiles[next.profiles.findIndex(x=>x.id===plan.profile.id)]=C.clone(plan.profile);next.active=plan.profile.id;if(p.resume===true)next.paused=false;
      next.profiles.find(x=>x.id===plan.profile.id).committed=C.compile(plan.profile);next.profiles.find(x=>x.id===plan.profile.id).error='';
      await this.commitState(next);this.plans.delete(p.planToken);
      return {profileId:plan.profile.id,applied:true,installedRuleCount:this.engine.appliedRules?.length??0,running:!this.engine.state.paused&&!!this.engine.appliedRules?.length};
    };
    Agent.prototype.dispatch=async function(command){
      const p=command.params||{},op=command.op,s=this.engine.state,profile=s.profiles.find(x=>x.id===p.profileId);
      const requireProfile=()=>{if(!profile)fault('NOT_FOUND','Profile not found.',{field:'profileId'});};
      if(op==='profile.patch'||op==='change.prepare')checkEdits(p);
      if(op==='schema'){
        object(p,['operation']);
        const schemas={
          'change.prepare':{required:['profileId'],optional:['fields','edits'],requiresRevision:true,example:{profileId:'observed-profile-id',edits:[{section:'request',action:'add',row:{name:'X-Environment',value:'staging'}}]}},
          'change.commit':{required:['planToken'],optional:['resume'],requiresRevision:true},
          'session.start':{required:['name','tabId','request'],optional:['include'],requiresRevision:true,example:{name:'Integration test',tabId:123,request:[{name:'X-Environment',value:'staging'}],include:['https://api.example.com/*']}},
          'session.end':{required:['sessionId'],requiresRevision:true},
          'profile.rows':{required:['profileId','section'],optional:['offset','limit','atRevision'],sections,maxLimit:50},
          'profile.value':{required:['profileId','section','rowId','field'],optional:['offset','limit','atRevision'],maxLimit:2048},
          'profile.apply':{required:['profileId','planToken'],optional:['resume'],requiresRevision:true},
          'profile.validate':{required:['profileId'],optional:['includeDraft']},
          'profile.patch':{required:['profileId'],optional:['fields','edits'],requiresRevision:true},
          'rules.explain':{required:['url','type','tabId'],optional:['method','initiator','topUrl'],unpackedOnly:true}
        };
        if(!schemas[p.operation])fault('UNKNOWN_OPERATION','No schema for this operation.',{available:Object.keys(schemas)});
        return schemas[p.operation];
      }
      if(op==='tabs.list'){
        object(p,['offset','limit','origin','windowId']);const offset=p.offset??0,limit=p.limit??20;integer(offset,0,100000,'offset');integer(limit,1,50,'limit');
        if(p.origin!==undefined){let valid=false;try{valid=typeof p.origin==='string'&&new URL(p.origin).origin===p.origin;}catch{}if(!valid)fault('INVALID_ARGUMENT','Use an exact origin, without path.');}
        if(p.windowId!==undefined)integer(p.windowId,0,2147483647,'windowId');
        const window=await this.api.windows?.getLastFocused?.().catch(()=>null);
        const all=(await this.api.tabs.query({})).filter(t=>/^https?:/.test(t.url||'')&&(!p.origin||new URL(t.url).origin===p.origin)&&(p.windowId===undefined||p.windowId===t.windowId));
        return {items:all.slice(offset,offset+limit).map(t=>({id:t.id,windowId:t.windowId,groupId:t.groupId,active:!!t.active,focusedWindow:window?.id===t.windowId,title:(t.title||'').slice(0,160),...sanitizeUrl(t.url)})),total:all.length,nextOffset:offset+limit<all.length?offset+limit:null};
      }
      if(op==='profile.get'){
        object(p,['profileId']);requireProfile();
        return {id:profile.id,name:profile.name,hasDraftChanges:this.dirty(profile),hasError:!!profile.error,scope:profile.tabScope||{mode:profile.tabOnly?'tab':'all',tabId:profile.tabId},sections:Object.fromEntries(sections.map(k=>[k,{enabled:profile[k+'On']!==false,rows:profile[k].length}]))};
      }
      if(op==='profile.rows'||op==='profile.value'){
        object(p,op==='profile.rows'?['profileId','section','offset','limit','atRevision']:['profileId','section','rowId','field','offset','limit','atRevision']);requireProfile();
        if(!sections.includes(p.section))fault('INVALID_ARGUMENT','Unknown section.',{allowed:sections});
        if(p.atRevision!==undefined&&p.atRevision!==s.revision)fault('REVISION_CONFLICT','Configuration changed while reading; restart pagination.');
        const offset=p.offset??0,limit=p.limit??(op==='profile.rows'?20:512);integer(offset,0,100000,'offset');integer(limit,1,op==='profile.rows'?50:2048,'limit');
        if(op==='profile.value'){
          const row=profile[p.section].find(x=>x.id===p.rowId);if(!row)fault('NOT_FOUND','Row not found.');
          if(!['value','from','to','comment'].includes(p.field)||typeof row[p.field]!=='string')fault('INVALID_ARGUMENT','Select a string field: value, from, to or comment.');
          const value=row[p.field];return {rowId:row.id,field:p.field,text:value.slice(offset,offset+limit),totalCharacters:value.length,nextOffset:offset+limit<value.length?offset+limit:null};
        }
        const rows=profile[p.section];
        return {items:rows.slice(offset,offset+limit).map(r=>{const v={...r};for(const k of ['value','from','to','comment'])if(typeof v[k]==='string'){
          const raw=v[k],secret=p.section==='cookie'||C.sensitive(r.name||'')||['from','to','comment'].includes(k)||p.section==='filters';
          v[k]=secret&&raw?'[REDACTED]':raw.slice(0,160);v[k+'Length']=raw.length;if(!secret&&raw.length>160)v[k+'Truncated']=true;
        }return v;}),total:rows.length,nextOffset:offset+limit<rows.length?offset+limit:null};
      }
      if(op==='change.prepare'){
        object(p,['profileId','fields','edits']);requireProfile();
        if(this.dirty(profile))fault('PENDING_DRAFT','Existing draft differs from running rules. Use a temporary session or explicitly review the draft before applying.');
        if(!(p.edits?.length||Object.keys(p.fields||{}).length))fault('EMPTY_CHANGE','Provide fields or edits.');
        // Reuse the exact low-level patch validation in a storage-free sandbox.
        const fake=Object.create(this.engine);fake.state=C.clone(s);fake.update=async input=>{
          const next=C.validateState(input);for(const x of next.profiles){x.committed=s.profiles.find(y=>y.id===x.id)?.committed||C.emptyCompiled();x.error='';}fake.state=next;return {ok:true};
        };
        const sandbox=new Agent(fake,this.api),result=await low.call(sandbox,{...command,op:'profile.patch'});
        if(!result.ok)fault(result.error.code,result.error.message,result.error.details);
        const candidate=fake.state.profiles.find(x=>x.id===profile.id);
        return this.plan(candidate,{fields:Object.keys(p.fields||{}),edits:(p.edits||[]).map(e=>({section:e.section,action:e.action,rowId:e.id||null})),includesExistingDraft:false});
      }
      if(op==='profile.validate'){
        object(p,['profileId','includeDraft']);requireProfile();bool(p.includeDraft,'includeDraft');
        if(this.dirty(profile)&&p.includeDraft!==true)fault('PENDING_DRAFT','Review the saved draft, then validate with includeDraft:true to preview its entire application.');
        return {...await this.plan(profile,{includesExistingDraft:this.dirty(profile),rows:Object.fromEntries(sections.map(k=>[k,profile[k].length]))}),valid:true};
      }
      if(op==='profile.apply'||op==='change.commit')return this.applyPlan(p,command.expectedRevision);
      if(op==='session.list'){
        object(p,[]);const records=(await this.api.storage.session.get(SESSION))[SESSION]||[];
        return records.map(({id,profileId,originalId,revision,startedAt,status})=>({id,profileId,originalId,revision,startedAt,status}));
      }
      if(op==='session.start'){
        object(p,['name','tabId','request','include']);integer(p.tabId,0,2147483647,'tabId');
        if(typeof p.name!=='string'||!p.name.trim()||p.name.length>50)fault('INVALID_ARGUMENT','Name must be 1–50 characters.');
        if(!Array.isArray(p.request)||!p.request.length||p.request.length>100)fault('INVALID_ARGUMENT','Provide 1–100 request rows.');
        if(p.include!==undefined&&(!Array.isArray(p.include)||p.include.length>50||p.include.some(v=>typeof v!=='string')))fault('INVALID_ARGUMENT','include must be an array of URL globs.');
        const tab=await this.api.tabs.get(p.tabId).catch(()=>null);if(!tab||tab.url&&!/^https?:/.test(tab.url))fault('TAB_NOT_FOUND','Select a live HTTP(S) tab.');
        const records=(await this.api.storage.session.get(SESSION))[SESSION]||[];
        if(records.some(x=>x.profileId===s.active&&x.status!=='ended'))fault('SESSION_ACTIVE','End the current temporary session first.');
        if(s.profiles.length>=20)fault('PROFILE_LIMIT','Remove an unused profile before starting a temporary session.');
        const next=C.clone(s),temp=C.profile(p.name);temp.tabOnly=true;temp.tabId=p.tabId;
        checkEdits({edits:p.request.map(row=>({section:'request',action:'add',row}))});
        temp.request=p.request.map(row=>({...C.row(),...row}));
        temp.filters=(p.include||[]).map(value=>({id:C.id(),type:'include',value,enabled:true}));next.profiles.push(temp);next.active=temp.id;next.paused=false;
        C.validateState(next);
        // Validate via a sandbox containing the new profile, without a draft write.
        const checker=new Agent(Object.assign(Object.create(this.engine),{state:next}),this.api);await checker.validate(temp);temp.committed=C.compile(temp);
        if(!temp.committed.request.length)fault('EMPTY_CHANGE','Provide at least one enabled, nonempty request header.');
        const record={id:C.id(),profileId:temp.id,originalId:s.active,paused:s.paused,originalHash:await hash(s.profiles.find(x=>x.id===s.active).committed),revision:s.revision+1,startedAt:Date.now(),status:'pending'};
        const kept=records.filter(x=>x.status!=='ended').slice(-15);kept.push(record);
        await this.api.storage.session.set({[SESSION]:kept});await this.commitState(next);record.status='active';await this.api.storage.session.set({[SESSION]:kept});
        return {sessionId:record.id,profileId:temp.id,tabId:p.tabId,revision:this.engine.state.revision,applied:true,running:!!this.engine.appliedRules?.length};
      }
      if(op==='session.end'){
        object(p,['sessionId']);const records=(await this.api.storage.session.get(SESSION))[SESSION]||[],record=records.find(x=>x.id===p.sessionId&&x.status!=='ended');
        if(!record)fault('NOT_FOUND','Session not found.');
        const original=s.profiles.find(x=>x.id===record.originalId);
        if(s.active!==record.profileId||s.revision!==record.revision||!original||await hash(original.committed)!==record.originalHash)fault('SESSION_CONFLICT','Configuration changed during the session. Inspect current state; automatic restoration is stopped.');
        const next=C.clone(s);next.active=record.originalId;next.paused=record.paused;next.profiles=next.profiles.filter(x=>x.id!==record.profileId);next.revision++;
        try{await this.engine.replaceRules(await this.engine.rulesFor(next));await this.engine.store(next);}catch(error){await this.engine.replaceRules(await this.engine.rulesFor(s));await this.engine.store(s);throw error;}
        this.engine.state=next;await this.engine.badge().catch(()=>{});record.status='ended';await this.api.storage.session.set({[SESSION]:records.slice(-16)});
        return {restored:true,activeProfileId:next.active,paused:next.paused};
      }
      if(op==='rules.explain'){
        object(p,['url','type','tabId','method','initiator','topUrl']);integer(p.tabId,0,2147483647,'tabId');
        if(typeof p.url!=='string'||p.url.length>8192||!/^https?:/.test(p.url)||!C.RESOURCES.includes(p.type))fault('INVALID_ARGUMENT','Provide HTTP(S) url, tabId and resource type.');
        if(p.method!==undefined&&!C.METHODS.map(x=>x.toLowerCase()).includes(p.method))fault('INVALID_ARGUMENT','Use a lowercase HTTP method.');
        let result;try{result=await this.api.declarativeNetRequest.testMatchOutcome(p);}catch{fault('CAPABILITY_UNAVAILABLE','Chrome match simulation is only available for supported unpacked builds. No request was sent.');}
        const matches=result.matchedRules.map(m=>this.engine.appliedRules?.find(r=>r.id===m.ruleId)).filter(Boolean).map(r=>({ruleId:r.id,priority:r.priority,action:r.action.type}));
        const active=s.profiles.find(x=>x.id===s.active),scope=active.committed;
        return {simulation:true,networkVerified:false,paused:s.paused,scope:{tabOnly:scope.tabOnly,tabId:scope.tabId,selected:scope.tabScope||null},matchedRules:matches,excluded:matches.some(r=>r.action==='allow'),note:matches.length?'Chrome returned matching installed rules.':'No installed rule matched. Check pause state, tab scope and enabled filters.'};
      }
      const result=await low.call(this,command);if(!result.ok)fault(result.error.code,result.error.message,result.error.details);
      if(op==='capabilities')Object.assign(result.data,{apiRevision:2,operations:[...result.data.operations,...extra],features:{plans:true,pagination:true,sessions:true,idempotency:true,matchSimulation:'unpacked-only'},reads:'summary and bounded previews; known sensitive values masked',readPolicy:'summary then paginated rows; targeted value reads',limits:{...result.data.limits,pageRows:50,valueChunk:2048,replayMinutes:15,replayEntries:32}});
      return result.data;
    };
    Agent.prototype.handle=async function(command){
      let entry,records,id=null;
      try{
        object(command,['v','id','op','expectedRevision','params'],'request');
        if(command.v!==1)fault('UNSUPPORTED_VERSION','Use v:1 and capabilities.apiRevision >= 2.');
        if(typeof command.id!=='string'||!/^[\w.-]{1,100}$/.test(command.id))fault('INVALID_ARGUMENT','Request ID must be 1–100 letters, digits, dot, dash or underscore.');id=command.id;
        if(typeof command.op!=='string')fault('INVALID_ARGUMENT','op must be a string.');
        if(new TextEncoder().encode(JSON.stringify(command)).length>524288)fault('TOO_LARGE','Request exceeds 512 KiB. Use bounded edits.');
        if(command.params!==undefined)object(command.params,Object.keys(command.params||{}),'params');
        if(writes.has(command.op)){
          records=(await this.api.storage.session.get(KEY))[KEY]||[];records=records.filter(x=>Date.now()-x.time<TTL);
          const digest=await hash(command),old=records.find(x=>x.id===id);
          if(old){if(old.hash!==digest)fault('REQUEST_ID_REUSED','Same request ID was used for different content.');if(!old.response)fault('OUTCOME_UNKNOWN','An earlier attempt started but has no receipt. Inspect status before another write.');return {...old.response,replayed:true};}
          if(!Number.isInteger(command.expectedRevision)||command.expectedRevision!==this.engine.state.revision)fault('REVISION_CONFLICT','Read current state and reconcile before writing.');
          entry={id,hash:digest,time:Date.now()};records=records.slice(-31);records.push(entry);await this.api.storage.session.set({[KEY]:records});
        }
        const data=await this.dispatch(command),response={v:1,id,ok:true,revision:this.engine.state.revision,data};
        if(new TextEncoder().encode(JSON.stringify(response)).length>500000)fault('TOO_LARGE','Read a smaller page.');
        if(entry){entry.response=response;await this.api.storage.session.set({[KEY]:records});}return response;
      }catch(error){
        const response={v:1,id,ok:false,revision:this.engine.state?.revision,error:{code:error.code||'INTERNAL_ERROR',message:error.code?error.message:'Operation failed. Inspect status before retrying.',...(error.details?{details:error.details}:{})}};
        if(entry){entry.response=response;try{await this.api.storage.session.set({[KEY]:records});}catch{}}
        return response;
      }
    };
  }
  root.installHeaderlyAgentWorkflows=install;if(typeof module!=='undefined')module.exports=install;
})(globalThis);
