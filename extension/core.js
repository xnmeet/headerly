/* Shared, browser-independent validation and DNR compilation. No network I/O. */
((root) => {
  'use strict';
  const URLGuard=root.HeaderlyURLGuard||(typeof require==='function'?require('./url-guard.js'):null);
  const clone = value => JSON.parse(JSON.stringify(value));
  const id = () => crypto.randomUUID();
  const sensitive = name => /authorization|cookie|token|api[-_]?key|secret/i.test(name);
  const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS', 'CONNECT', 'TRACE'];
  const RESOURCES = ['main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font', 'object', 'xmlhttprequest', 'ping', 'csp_report', 'media', 'websocket', 'webtransport', 'webbundle', 'other'];
  const APPEND_REQUEST = new Set('accept accept-encoding accept-language access-control-request-headers cache-control connection content-language cookie forwarded if-match if-none-match keep-alive range te trailer transfer-encoding upgrade user-agent via want-digest x-forwarded-for'.split(' '));
  const row = (name = '', value = '') => ({id:id(), name, value, enabled:true, op:'set', comment:''});
  const emptyCompiled = () => ({request:[], response:[], filters:[], redirects:[], query:[], tabOnly:false, tabId:null});
  const profile = name => ({id:id(), name, request:[row()], response:[], cookie:[], query:[], csp:[], redirects:[], filters:[], requestOn:true, responseOn:true, cookieOn:true, queryOn:true, cspOn:true, redirectsOn:true, filtersOn:true, tabOnly:false, tabId:null, committed:emptyCompiled(), error:''});
  function fresh() {
    const p = profile('Default');
    return {version:4, revision:0, active:p.id, profiles:[p], paused:false};
  }
  function string(value, label, max = 8192) {
    if (typeof value !== 'string' || value.length > max) throw Error(`${label} is invalid or too long.`);
    return value;
  }
  function validateState(input) {
    if (!input || input.version !== 4 || !Array.isArray(input.profiles) || !input.profiles.length || input.profiles.length > 20) throw Error('Up to 20 profiles are supported.');
    if (JSON.stringify(input).length > 1500000) throw Error('Profile data is too large.');
    const ids = new Set();
    const profiles = input.profiles.map(raw => {
      const p = profile(string(raw.name, 'Profile name', 50));
      p.id = string(raw.id, 'Profile ID', 100);
      if (!p.id || ids.has(p.id)) throw Error('Duplicate or empty profile ID.');
      ids.add(p.id);
      const rowIds = new Set();
      for (const section of ['request', 'response', 'cookie', 'query', 'csp']) {
        const rows = ['cookie','query','csp'].includes(section) && raw[section] === undefined ? [] : raw[section];
        if (!Array.isArray(rows) || rows.length > 100) throw Error('Up to 100 rows per section.');
        p[section] = rows.map(h => {
          const r = {id:string(h.id, 'Row ID', 100), name:string(h.name, 'Header name', 256), value:string(h.value, 'Header value'), enabled:h.enabled !== false, op:h.op, comment:string(h.comment || '', 'Note', 200)};
          if (rowIds.has(r.id) || !r.id) throw Error('Duplicate or empty row ID.');
          rowIds.add(r.id);
          if (!(['cookie','csp'].includes(section) ? ['set'] : section==='query'?['set','remove']:['set','append','remove']).includes(r.op)) throw Error('Invalid header operation.');
          return r;
        });
        p[section+'On'] = raw[section+'On'] !== false;
      }
      if (!Array.isArray(raw.filters) || raw.filters.length > 50) throw Error('Up to 50 filters per profile.');
      p.filters = raw.filters.map(f => {
        if (!['include','exclude','regex','excludeRegex','method','resource','pageDomain','initiatorDomain','requestDomain','excludeDomain'].includes(f.type)) throw Error('Invalid filter type.');
        const fid = string(f.id, 'Filter ID', 100);
        if (!fid || rowIds.has(fid)) throw Error('Duplicate or empty filter ID.');
        rowIds.add(fid);
        return {id:fid, type:f.type, value:string(f.value, 'Filters', 1024), enabled:f.enabled !== false};
      });
      p.filtersOn = raw.filtersOn !== false;
      if(raw.redirects!==undefined&&!Array.isArray(raw.redirects))throw Error('Invalid redirect rules.');
      if((raw.redirects||[]).length>50)throw Error('Up to 50 redirect rules.');
      p.redirects=(raw.redirects||[]).map(r=>{
        const rid=string(r.id,'Row ID',100);if(!rid||rowIds.has(rid))throw Error('Duplicate or empty row ID.');rowIds.add(rid);
        if(r.mode!==undefined&&!['exact','text','regex'].includes(r.mode))throw Error('Invalid redirect match mode.');
        return {id:rid,from:string(r.from,'Source URL',2048),to:string(r.to,'Target URL',2048),mode:r.mode||'exact',comment:string(r.comment||'','Note',200),enabled:r.enabled!==false};
      });
      p.redirectsOn=raw.redirectsOn!==false;
      if(raw.cookieMode!==undefined&&!['replace','append'].includes(raw.cookieMode))throw Error('Invalid Cookie mode.');
      p.cookieMode=raw.cookieMode||'replace';
      p.tabOnly = !!raw.tabOnly;
      p.tabId = Number.isInteger(raw.tabId) && raw.tabId >= 0 ? raw.tabId : null;
      if(raw.tabScope!==undefined){
        const scope=raw.tabScope;
        if(!scope||scope.mode!=='selected')throw Error('Invalid tab selection.');
        p.tabScope={mode:'selected',expired:scope.expired===true};
        for(const key of ['tabs','groups','windows']){
          if(!Array.isArray(scope[key])||scope[key].length>100||scope[key].some(id=>!Number.isInteger(id)||id<0))throw Error('Invalid tab selection.');
          p.tabScope[key]=[...new Set(scope[key])];
        }
        p.tabOnly=false;p.tabId=null;
      }
      return p;
    });
    if (!ids.has(input.active)) throw Error('Active profile does not exist.');
    return {version:4, revision:Number.isInteger(input.revision) ? input.revision : 0, active:input.active, profiles, paused:!!input.paused};
  }
  function glob(pattern) {
    if (pattern === '*') return '^https?://.*$';
    if (!/^(https?:\/\/|\*:\/\/)[^/\s]+(?:\/.*)?$/.test(pattern) || /[^\x21-\x7e]/.test(pattern) || pattern.length > 1024 || /[#|]/.test(pattern)) {
      throw Error('Use a full URL starting with http://, https:// or *://. Wildcards are supported; encode international domains as Punycode.');
    }
    const parts = pattern.match(/^(https?|\*):\/\/([^/]+)(.*)$/);
    const escape = text => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return '^' + (parts[1] === '*' ? 'https?' : parts[1]) + '://' + escape(parts[2].toLowerCase()) + escape(parts[3] || '/') + '$';
  }
  function compileCookies(p) {
    const rows = [], seen = new Set();
    if (p.cookieOn === false) return rows;
    for (const h of p.cookie || []) {
      if (!h.enabled || (!h.name && !h.value)) continue;
      const name = h.name.trim();
      if (!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(name)) throw Error('Enter a valid cookie name. Changes were not applied.');
      if (!/^[\x21\x23-\x2b\x2d-\x3a\x3c-\x5b\x5d-\x7e]*$/.test(h.value)) throw Error('Cookie values must be URL-encoded when they contain spaces, quotes, commas, semicolons, backslashes or non-ASCII text.');
      if (h.op !== 'set') throw Error('Cookie rows support Set only.');
      if (seen.has(name)) throw Error('Duplicate cookie name. Disable one of the rows.');
      seen.add(name);
      rows.push({name, value:h.value, op:'set'});
    }
    return rows;
  }
  function compile(p) {
    const result = emptyCompiled();
    result.tabOnly = !!p.tabOnly;
    result.tabId = p.tabId ?? null;
    if(p.tabScope){result.tabScope=clone(p.tabScope);result.tabOnly=false;result.tabId=null;result.tabIds=[];}
    if (result.tabOnly && !Number.isInteger(result.tabId)) throw Error('Select Current tab to bind a page again.');
    for (const section of ['request','response']) {
      if (!p[section+'On']) continue;
      // Header names are case-insensitive. Only the last enabled row is applied.
      const effective = new Map();
      for (const h of p[section]) {
        if (!h.enabled || (!h.name && !h.value)) continue;
        const key = h.name.trim().toLowerCase();
        effective.delete(key);
        effective.set(key, h);
      }
      for (const h of effective.values()) {
        const name = h.name.trim();
        if (!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(name)) throw Error('Enter a valid header name. Changes were not applied.');
        if (h.op !== 'remove' && /[\x00-\x08\x0a-\x1f\x7f]|[^\x00-\xff]/.test(h.value)) throw Error('Header values must not contain line breaks, control characters or unencoded non-Latin-1 text.');
        const normalized = name.toLowerCase();
        if (h.op === 'append' && section === 'request' && !APPEND_REQUEST.has(normalized)) throw Error(`${name} does not support append. Use Set instead.`);
        result[section].push({name, value:h.op === 'remove' ? '' : h.value, op:h.op});
      }
    }
    if(p.cspOn!==false){
      const directives=new Map();
      for(const h of p.csp||[]){
        if(!h.enabled||(!h.name&&!h.value))continue;
        const name=h.name.trim().toLowerCase();
        if(!/^[a-z][a-z0-9-]*$/.test(name))throw Error('Enter a valid CSP directive name.');
        if(h.op!=='set'||/[;\x00-\x1f\x7f-\uffff]/.test(h.value))throw Error('CSP values must be ASCII, without semicolons or line breaks.');
        directives.delete(name);directives.set(name,h.value.trim());
      }
      if(directives.size){
        if(result.response.some(h=>h.name.toLowerCase()==='content-security-policy'))throw Error('Use either CSP directives or a Content-Security-Policy response header, not both.');
        result.response.push({name:'Content-Security-Policy',value:[...directives].map(([name,value])=>name+(value?' '+value:'')).join('; '),op:'set'});
      }
    }
    const cookies = compileCookies(p);
    if (cookies.length) {
      if (result.request.some(h => h.name.toLowerCase() === 'cookie')) throw Error('Use either Cookie rows or a Cookie request header, not both.');
      result.request.push({name:'Cookie', value:cookies.map(h => `${h.name}=${h.value}`).join('; '), op:p.cookieMode==='append'?'append':'set'});
    }
    if (p.filtersOn) for (const f of p.filters) {
      if (!f.enabled || !f.value.trim()) continue;
      const value = f.value.trim();
      if (f.type === 'include' || f.type === 'exclude') glob(value);
      else if (['regex','excludeRegex'].includes(f.type)&&(/[^\x20-\x7e]/.test(value)||value.length>1024))throw Error('Use an ASCII RE2 pattern up to 1024 characters.');
      else if (['pageDomain','initiatorDomain','requestDomain','excludeDomain'].includes(f.type)) domain(value);
      else if (f.type === 'method' && !METHODS.includes(value)) throw Error('Unsupported HTTP method.');
      else if (f.type === 'resource' && !RESOURCES.includes(value)) throw Error('Unsupported resource type.');
      result.filters.push({type:f.type, value});
    }
    if(p.queryOn!==false){
      const effective=new Map();
      for(const h of p.query||[]){
        if(!h.enabled||(!h.name&&!h.value))continue;
        const name=h.name.trim();if(!name||/[\x00-\x1f\x7f]/.test(name+h.value))throw Error('Enter a valid query name and value.');
        if(!['set','remove'].includes(h.op))throw Error('Query rows support Set or Remove only.');
        effective.delete(name);effective.set(name,{name,value:h.value,op:h.op});
      }
      result.query=[...effective.values()];
    }
    if(p.redirectsOn!==false){
      const effective=new Map();
      for(const r of p.redirects||[]){
        if(!r.enabled||(!r.from&&!r.to))continue;
        const mode=r.mode||'exact',from=mode==='exact'?exactUrl(r.from):r.from,to=mode==='exact'?exactUrl(r.to):r.to;
        if(!['exact','text','regex'].includes(mode))throw Error('Invalid redirect match mode.');
        if(!from||!to||/[^\x20-\x7e]/.test(from+to))throw Error('Enter an ASCII source and replacement. URL-encode other characters.');
        if(mode==='regex')validateRedirectRegex(from,to);
        if(mode==='text'&&/[\\]/.test(to))throw Error('Encode backslashes in text replacements as %5C.');
        if(/^[a-z][a-z0-9+.-]*:/i.test(to)&&!/^https?:\/\//.test(to))throw Error('Redirect targets must use HTTP or HTTPS.');
        if(from===to)throw Error('Redirect source and target must differ.');
        if(mode==='text'&&to.includes(from))throw Error('Text replacement contains its source and would redirect repeatedly.');
        const key=mode+'\n'+from;effective.delete(key);effective.set(key,{from,to,mode});
      }
      const exact=new Map([...effective.values()].filter(r=>r.mode==='exact').map(r=>[r.from,r]));
      for(const start of exact.keys()){
        const seen=new Set();let url=start;
        while(exact.has(url)){
          if(seen.has(url))throw Error('Redirect cycle detected.');seen.add(url);url=exact.get(url).to;
          // Redirects run before query transforms. Include/exclude URL conditions
          // are re-evaluated after each redirect by the browser.
          if(!exact.has(url)&&result.query.length){
            const includes=result.filters.filter(f=>f.type==='include'),excludes=result.filters.filter(f=>f.type==='exclude');
            if((!includes.length||includes.some(f=>new RegExp(glob(f.value)).test(url)))&&!excludes.some(f=>new RegExp(glob(f.value)).test(url))){
              const next=new URL(url);for(const h of result.query){if(h.op==='remove')next.searchParams.delete(h.name);else next.searchParams.set(h.name,h.value)}url=next.href;
            }
          }
        }
      }
      result.redirects=[...effective.values()];
    }
    return result;
  }
  function validateRedirectRegex(from,to){
    // Never execute user regexes in JS (which can backtrack). Chrome validates
    // the RE2 program and capturing requirements before installing rules.
    let groups=0,escaped=false,inClass=false;
    for(let i=0;i<from.length;i++){const c=from[i];if(escaped){escaped=false;continue}if(c==='\\'){escaped=true;continue}if(c==='[')inClass=true;else if(c===']')inClass=false;else if(c==='('&&!inClass&&from[i+1]!=='?')groups++}
    for(let i=0;i<to.length;i++)if(to[i]==='\\'){
      const c=to[++i];if(c!=='\\'&&!/^[0-9]$/.test(c||''))throw Error('Invalid capture replacement. Use a backslash and a group number.');
      if(c!=='\\'&&Number(c)>groups)throw Error('Replacement refers to a missing capture group.');
    }
  }
  function domain(value){
    if(!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(value)||value.length>253)throw Error('Enter a domain only, without protocol, path or wildcard.');
    return value.toLowerCase();
  }
  function exactUrl(value){
    let url;try{url=new URL(value)}catch{throw Error('Enter a complete HTTP or HTTPS URL.');}
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.hash||value.includes('*'))throw Error('Use an exact HTTP or HTTPS URL without wildcards, credentials or fragments.');
    return url.href;
  }
  function rules(compiled, paused = false) {
    if (paused || !compiled || !(compiled.request.length + compiled.response.length+(compiled.query?.length||0)+(compiled.redirects?.length||0))) return [];
    if (compiled.tabOnly && !Number.isInteger(compiled.tabId)) return [];
    if(compiled.tabScope&&(!compiled.tabIds?.length||compiled.tabScope.expired))return [];
    const values = type => [...new Set(compiled.filters.filter(f => f.type === type).map(f => f.value))];
    const union = patterns => patterns.map(pattern => `(${glob(pattern)})`).join('|');
    const condition = {resourceTypes:values('resource').length ? values('resource') : RESOURCES, isUrlFilterCaseSensitive:true};
    if (values('method').length) condition.requestMethods = values('method').map(x => x.toLowerCase());
    if (compiled.tabOnly) condition.tabIds = [compiled.tabId];
    if(compiled.tabScope)condition.tabIds=compiled.tabIds;
    for(const [type,key] of [['pageDomain','topDomains'],['initiatorDomain','initiatorDomains'],['requestDomain','requestDomains'],['excludeDomain','excludedRequestDomains']])if(values(type).length)condition[key]=values(type).map(domain);
    const action = {type:'modifyHeaders'};
    for (const [key, section] of [['requestHeaders','request'], ['responseHeaders','response']]) if (compiled[section].length) {
      action[key] = compiled[section].map(h => ({header:h.name.toLowerCase(), operation:h.op, ...(h.op === 'remove' ? {} : {value:h.value})}));
    }
    // One union rule prevents Append running twice when include globs overlap.
    const scope={...condition, regexFilter:values('regex').length?values('regex').map(v=>'('+v+')').join('|'):values('include').length ? union(values('include')) : '^https?://'};
    const result = compiled.request.length+compiled.response.length?[{id:1, priority:10, action, condition:scope}]:[];
    if(compiled.query?.length){
      const queryTransform={addOrReplaceParams:compiled.query.filter(h=>h.op==='set').map(h=>({key:h.name,value:h.value})),removeParams:compiled.query.filter(h=>h.op==='remove').map(h=>h.name)};
      result.push({id:3,priority:20,action:{type:'redirect',redirect:{transform:{queryTransform}}},condition:scope});
    }
    for(const [i,r] of (compiled.redirects||[]).entries()){
      const mode=r.mode||'exact',literal=r.from.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
      if(mode==='exact'&&values('include').length&&!values('include').some(v=>new RegExp(glob(v)).test(r.from)))continue;
      result.push({id:100+i,priority:200+i,action:{type:'redirect',redirect:mode==='exact'?{url:r.to}:{regexSubstitution:r.to}},condition:{...condition,regexFilter:mode==='exact'?'^'+literal+'$':mode==='text'?literal:r.from}});
    }
    if((values('regex').length||compiled.redirects?.some(r=>r.mode&&r.mode!=='exact'))&&values('include').length){
      for(const [index,regexFilter] of URLGuard.outsideParts(values('include')).entries())result.push({id:1000+index,priority:10001,action:{type:'allow'},condition:{...condition,regexFilter}});
    }
    // An allow rule suppresses this extension's lower-priority modifications.
    const exclusions=[...values('exclude').map(glob),...values('excludeRegex')];
    if (exclusions.length) result.push({id:2, priority:10000, action:{type:'allow'}, condition:{...condition, regexFilter:exclusions.map(v=>'('+v+')').join('|')}});
    return result;
  }
  function persistent(state) {
    const result = clone(state);
    delete result.runtime;
    for (const p of result.profiles) {
      for (const section of ['request','response','cookie','query']) {
        for (const h of (p[section] || [])) if (section === 'cookie' || sensitive(h.name)) { h.value = ''; h.enabled = false; }
        if (p.committed && section !== 'cookie') p.committed[section] = (p.committed[section]||[]).filter(h => !sensitive(h.name));
      }
      // Tab IDs and secrets never outlive the session they belong to.
      p.tabId = null;
      if(p.tabScope){p.tabScope={mode:'selected',tabs:[],groups:[],windows:[],expired:true};p.committed=emptyCompiled();}
      if (p.committed?.tabOnly) p.committed = emptyCompiled();
      if (p.tabOnly && p.id === result.active) result.paused = true;
      p.error = '';
    }
    return result;
  }
  const api = {clone, id, sensitive, row, profile, fresh, emptyCompiled, validateState, compile, compileCookies, glob, domain, exactUrl, rules, persistent, METHODS, RESOURCES};
  root.HeaderlyCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
