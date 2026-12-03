/* One serialized writer owns configuration and browser rules. */
((root) => {
  'use strict';
  const C = root.HeaderlyCore;
  const KEY = 'headerly.state.v1';
  class HeaderlyEngine {
    constructor(api) { this.api = api; this.state = null; this.tail = Promise.resolve(); this.regexCache=new Set();this.appliedRules=null; }
    enqueue(fn) { const result = this.tail.then(fn); this.tail = result.catch(() => {}); return result; }
    async rulesFor(state){
      if(state.paused)return [];
      const profiles=[state.profiles.find(p=>p.id===state.active)];
      const selections=profiles.some(p=>p.committed?.tabScope);
      const tabs=selections?await this.api.tabs.query({}):[];
      const result=[];
      for(const p of profiles){
        const c=C.clone(p.committed||C.emptyCompiled());
        if(c.tabScope){
          const scope=c.tabScope;
          c.tabIds=scope.expired?[]:tabs.filter(t=>scope.tabs.includes(t.id)||scope.groups.includes(t.groupId)||scope.windows.includes(t.windowId)).map(t=>t.id).sort((a,b)=>a-b);
          if(!c.tabIds.length)continue;
        }
        const regexes=c.filters.filter(f=>['regex','excludeRegex'].includes(f.type));
        for(const f of regexes)await this.checkRegex(f.value,false);
        const compose=c.redirects?.length&&c.filters.some(f=>f.type==='regex');
        if(compose&&!root.HeaderlyScope){
          if(!root.initializeHeaderlyScope&&typeof require==='function')require('./scope-compiler.js');
          root.initializeHeaderlyScope();
        }
        const rules=compose?root.HeaderlyScope.rules(c):C.rules(c);
        result.push(...rules);
      }
      if(result.length>4000)throw Error('Too many compiled rules. Reduce profiles or filters.');
      return result;
    }
    async checkRegex(regex,capturing){
      const key=Number(capturing)+':'+regex;if(this.regexCache.has(key))return;
      const supported=await this.api.declarativeNetRequest.isRegexSupported({regex,isCaseSensitive:true,requireCapturing:capturing});
      if(!supported.isSupported)throw Error(capturing?'Redirect regex is invalid or too complex. Use RE2 syntax without lookarounds or backreferences.':'URL regex is invalid or too complex. Use RE2 without lookarounds or backreferences.');
      if(this.regexCache.size>=512)this.regexCache.clear();this.regexCache.add(key);
    }
    async language() {
      const I=root.HeaderlyI18n;
      if(!I)return 'en';
      const saved=(await this.api.storage.local.get(I.KEY))[I.KEY];
      return saved==='auto'?I.detect(this.api.i18n?.getUILanguage()||root.navigator?.language||'en'):saved==='zh'?'zh':'en';
    }
    async badge() {
      const p = this.state.profiles.find(p => p.id === this.state.active);
      const count = this.state.paused ? 0 : (p.committed?.request.length||0)+(p.committed?.response.length||0)+(p.committed?.query?.length||0)+(p.committed?.redirects?.length||0);
      await this.api.action.setBadgeText({text:this.state.paused ? 'Ⅱ' : count ? String(count) : ''});
      await this.api.action.setBadgeBackgroundColor({color:this.state.paused ? '#777777' : '#d02c35'});
      const status=this.state.paused?'Paused':count+' changes',language=await this.language();
      await this.api.action.setTitle({title:`Headerly · ${root.HeaderlyI18n?.translate(status,language)||status} · ${p.name}`});
    }
    async store(next) {
      await this.api.storage.local.set({[KEY]:C.persistent(next)});
      await this.api.storage.session.set({[KEY]:next});
    }
    async replaceRules(rules) {
      const old=this.appliedRules||await this.api.declarativeNetRequest.getSessionRules();
      if(JSON.stringify(old)===JSON.stringify(rules)){this.appliedRules=old;return;}
      for (const rule of rules) {
        const version=Number(root.navigator?.userAgent?.match(/Chrome\/(\d+)/)?.[1]);
        if(rule.condition.topDomains&&version&&version<145)throw Error('Page domain filters require Chrome 145 or later.');
        const capturing=!!rule.action.redirect?.regexSubstitution,cacheKey=Number(capturing)+':'+rule.condition.regexFilter;
        if(!rule.condition.regexFilter||this.regexCache.has(cacheKey))continue;
        await this.checkRegex(rule.condition.regexFilter,capturing);
      }
      await this.api.declarativeNetRequest.updateSessionRules({removeRuleIds:old.map(r => r.id), addRules:rules});
      this.appliedRules=C.clone(rules);
    }
    async init() {
      await this.api.storage.local.setAccessLevel({accessLevel:'TRUSTED_CONTEXTS'});
      const session = (await this.api.storage.session.get(KEY))[KEY];
      const stored = session || (await this.api.storage.local.get(KEY))[KEY];
      this.state = stored || C.fresh();
      if(!stored&&root.HeaderlyI18n)this.state.profiles[0].name=root.HeaderlyI18n.translate('Default',await this.language());
      try {
        const valid = C.validateState(this.state);
        for (const p of valid.profiles) {
          const old = this.state.profiles.find(x => x.id === p.id);
          p.committed = old.committed || C.emptyCompiled();
          p.error = old.error || '';
          if (!session && p.tabOnly) {p.tabId = null; p.error = 'Tab binding expired. Select a tab again.';}
        }
        this.state = valid;
        for (const p of this.state.profiles) if (p.tabOnly && p.tabId !== null) {
          try { await this.api.tabs.get(p.tabId); } catch { p.tabId=null; p.committed=C.emptyCompiled(); if(p.id===this.state.active)this.state.paused=true; }
        }
      } catch (error) {
        this.state = C.fresh(); this.state.paused = true;
        this.state.profiles[0].error = 'Could not restore profiles. Paused: ' + error.message;
      }
      try{
        const p=this.state.profiles.find(p=>p.id===this.state.active);
        await this.replaceRules(await this.rulesFor(this.state));
      }catch(error){
        // A browser capability change must never erase valid user profiles.
        this.state.paused=true;
        this.state.profiles.find(p=>p.id===this.state.active).error='Could not restore profiles. Paused: '+error.message;
        await this.replaceRules([]);
      }
      await this.store(this.state);
      await this.badge();
      return this.state;
    }
    async update(input, apply, revision) {
      if (revision !== this.state.revision) return {ok:false, conflict:true, error:'Profile changed in another window. Reopen the popup.', state:C.clone(this.state)};
      const next = C.validateState(input), previous = C.clone(this.state);
      for (const p of next.profiles) {
        const old = previous.profiles.find(x => x.id === p.id);
        p.committed = old?.committed || C.emptyCompiled();
        p.error = old?.error || '';
      }
      const active = next.profiles.find(p => p.id === next.active);
      if (!apply) {
        // Draft writes never change the running configuration or pause state.
        next.active = previous.active; next.paused = previous.paused;
      } else {
        try {
          if (active.tabOnly && active.tabId !== null) await this.api.tabs.get(active.tabId);
          active.committed = C.compile(active); active.error = '';
        } catch (error) { active.error = error.message; }
      }
      next.revision = previous.revision + 1;
      let rulesChanged = false;
      try {
        if (apply) {await this.replaceRules(await this.rulesFor(next)); rulesChanged = true;}
        await this.store(next);
        this.state = next;
        await this.badge().catch(console.error);
        return {ok:true, state:C.clone(next)};
      } catch (error) {
        if (rulesChanged) {
          const p = previous.profiles.find(p => p.id === previous.active);
          await this.replaceRules(await this.rulesFor(previous));
          await this.store(previous);
        }
        const message='Could not apply changes. Previous rules retained: ' + error.message;
        // Keep the rejected edit as a draft, but never claim that it is running.
        for(const p of next.profiles){const old=previous.profiles.find(x=>x.id===p.id);p.committed=old?.committed||C.emptyCompiled();}
        if(!next.profiles.some(p=>p.id===previous.active))next.profiles.push(previous.profiles.find(p=>p.id===previous.active));
        next.active=previous.active;next.paused=previous.paused;
        next.profiles.find(p=>p.id===next.active).error=message;
        try{await this.store(next);this.state=next}catch{this.state=previous}
        return {ok:false, error:message, state:C.clone(this.state)};
      }
    }
    async tabRemoved(tabId) {
      const next = C.clone(this.state);
      let changed = false;
      for (const p of next.profiles) if ((p.tabOnly && p.tabId === tabId) || (p.committed?.tabOnly && p.committed.tabId === tabId)) {
        p.tabOnly = true; p.tabId = null; p.committed = C.emptyCompiled();
        p.error = 'Bound tab closed. Rebind a tab and resume.';
        if (p.id === next.active) next.paused = true;
        changed = true;
      }
      for(const p of next.profiles)for(const target of [p,p.committed])if(target?.tabScope?.tabs.includes(tabId)){target.tabScope.tabs=target.tabScope.tabs.filter(id=>id!==tabId);changed=true;}
      if (!changed){await this.refreshScopes();return;}
      const p = next.profiles.find(p => p.id === next.active);
      await this.replaceRules(await this.rulesFor(next));
      next.revision++;
      await this.store(next); this.state = next; await this.badge();
    }
    async refreshScopes(){
      if(!this.state||this.state.paused)return;
      const scope=this.state.profiles.find(p=>p.id===this.state.active)?.committed?.tabScope;
      if(!scope||scope.expired||!scope.groups.length&&!scope.windows.length)return;
      try{await this.replaceRules(await this.rulesFor(this.state));}
      catch(error){await this.replaceRules([]);this.state.paused=true;this.state.profiles.find(p=>p.id===this.state.active).error='Could not refresh tab selection. Changes are paused.';this.state.revision++;await this.store(this.state);await this.badge();}
    }
  }
  root.HeaderlyEngine = HeaderlyEngine;
  if (typeof module !== 'undefined') module.exports = HeaderlyEngine;
})(globalThis);
