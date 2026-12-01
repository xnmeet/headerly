/* One serialized writer owns configuration and browser rules. */
((root) => {
  'use strict';
  const C = root.HeaderlyCore;
  const KEY = 'headerly.state.v1';
  class HeaderlyEngine {
    constructor(api) { this.api = api; this.state = null; this.tail = Promise.resolve(); }
    enqueue(fn) { const result = this.tail.then(fn); this.tail = result.catch(() => {}); return result; }
    async language() {
      const I=root.HeaderlyI18n;
      if(!I)return 'en';
      const saved=(await this.api.storage.local.get(I.KEY))[I.KEY];
      return saved==='auto'?I.detect(this.api.i18n?.getUILanguage()||root.navigator?.language||'en'):saved==='zh'?'zh':'en';
    }
    async badge() {
      const p = this.state.profiles.find(p => p.id === this.state.active);
      const count = this.state.paused ? 0 : (p.committed?.request.length || 0) + (p.committed?.response.length || 0);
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
      for (const rule of rules) {
        const supported = await this.api.declarativeNetRequest.isRegexSupported({regex:rule.condition.regexFilter, isCaseSensitive:true, requireCapturing:false});
        if (!supported.isSupported) throw Error('URL filter is too complex. Use fewer wildcards or filters.');
      }
      const old = await this.api.declarativeNetRequest.getSessionRules();
      await this.api.declarativeNetRequest.updateSessionRules({removeRuleIds:old.map(r => r.id), addRules:rules});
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
        const p = this.state.profiles.find(p => p.id === this.state.active);
        await this.replaceRules(C.rules(p.committed, this.state.paused));
      } catch (error) {
        this.state = C.fresh(); this.state.paused = true;
        this.state.profiles[0].error = 'Could not restore profiles. Paused: ' + error.message;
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
        if (apply) {await this.replaceRules(C.rules(active.committed, next.paused)); rulesChanged = true;}
        await this.store(next);
        this.state = next;
        await this.badge().catch(console.error);
        return {ok:true, state:C.clone(next)};
      } catch (error) {
        if (rulesChanged) {
          const p = previous.profiles.find(p => p.id === previous.active);
          await this.replaceRules(C.rules(p.committed, previous.paused));
          await this.store(previous);
        }
        const message='Could not apply changes. Previous rules retained: ' + error.message;
        // Keep the rejected edit as a draft, but never claim that it is running.
        for(const p of next.profiles){const old=previous.profiles.find(x=>x.id===p.id);p.committed=old?.committed||C.emptyCompiled()}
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
      if (!changed) return;
      const p = next.profiles.find(p => p.id === next.active);
      await this.replaceRules(C.rules(p.committed, next.paused));
      next.revision++;
      await this.store(next); this.state = next; await this.badge();
    }
  }
  root.HeaderlyEngine = HeaderlyEngine;
  if (typeof module !== 'undefined') module.exports = HeaderlyEngine;
})(globalThis);
