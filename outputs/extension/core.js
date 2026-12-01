/* Shared, browser-independent validation and DNR compilation. No network I/O. */
((root) => {
  'use strict';
  const clone = value => JSON.parse(JSON.stringify(value));
  const id = () => crypto.randomUUID();
  const sensitive = name => /authorization|cookie|token|api[-_]?key|secret/i.test(name);
  const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS', 'CONNECT', 'TRACE'];
  const RESOURCES = ['main_frame', 'sub_frame', 'stylesheet', 'script', 'image', 'font', 'object', 'xmlhttprequest', 'ping', 'csp_report', 'media', 'websocket', 'webtransport', 'webbundle', 'other'];
  const APPEND_REQUEST = new Set('accept accept-encoding accept-language access-control-request-headers cache-control connection content-language cookie forwarded if-match if-none-match keep-alive range te trailer transfer-encoding upgrade user-agent via want-digest x-forwarded-for'.split(' '));
  const row = (name = '', value = '') => ({id:id(), name, value, enabled:true, op:'set', comment:''});
  const emptyCompiled = () => ({request:[], response:[], filters:[], tabOnly:false, tabId:null});
  const profile = name => ({id:id(), name, request:[row()], response:[], cookie:[], filters:[], requestOn:true, responseOn:true, cookieOn:true, filtersOn:true, tabOnly:false, tabId:null, committed:emptyCompiled(), error:''});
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
      for (const section of ['request', 'response', 'cookie']) {
        const rows = section === 'cookie' && raw.cookie === undefined ? [] : raw[section];
        if (!Array.isArray(rows) || rows.length > 100) throw Error('Up to 100 rows per section.');
        p[section] = rows.map(h => {
          const r = {id:string(h.id, 'Row ID', 100), name:string(h.name, 'Header name', 256), value:string(h.value, 'Header value'), enabled:h.enabled !== false, op:h.op, comment:string(h.comment || '', 'Note', 200)};
          if (rowIds.has(r.id) || !r.id) throw Error('Duplicate or empty row ID.');
          rowIds.add(r.id);
          if (!(section === 'cookie' ? ['set'] : ['set','append','remove']).includes(r.op)) throw Error('Invalid header operation.');
          return r;
        });
        p[section+'On'] = raw[section+'On'] !== false;
      }
      if (!Array.isArray(raw.filters) || raw.filters.length > 50) throw Error('Up to 50 filters per profile.');
      p.filters = raw.filters.map(f => {
        if (!['include','exclude','method','resource'].includes(f.type)) throw Error('Invalid filter type.');
        const fid = string(f.id, 'Filter ID', 100);
        if (!fid || rowIds.has(fid)) throw Error('Duplicate or empty filter ID.');
        rowIds.add(fid);
        return {id:fid, type:f.type, value:string(f.value, 'Filters', 1024), enabled:f.enabled !== false};
      });
      p.filtersOn = raw.filtersOn !== false;
      p.tabOnly = !!raw.tabOnly;
      p.tabId = Number.isInteger(raw.tabId) && raw.tabId >= 0 ? raw.tabId : null;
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
    if (result.tabOnly && !Number.isInteger(result.tabId)) throw Error('Select Current tab to bind a page again.');
    for (const section of ['request','response']) {
      if (!p[section+'On']) continue;
      const seen = new Set();
      for (const h of p[section]) {
        if (!h.enabled || (!h.name && !h.value)) continue;
        const name = h.name.trim();
        if (!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(name)) throw Error('Enter a valid header name. Changes were not applied.');
        if (h.op !== 'remove' && /[\x00-\x08\x0a-\x1f\x7f]|[^\x00-\xff]/.test(h.value)) throw Error('Header values must not contain line breaks, control characters or unencoded non-Latin-1 text.');
        const normalized = name.toLowerCase();
        if (seen.has(normalized)) throw Error('Duplicate header in this section. Disable one of the rows.');
        if (h.op === 'append' && section === 'request' && !APPEND_REQUEST.has(normalized)) throw Error(`${name} does not support append. Use Set instead.`);
        seen.add(normalized);
        result[section].push({name, value:h.op === 'remove' ? '' : h.value, op:h.op});
      }
    }
    const cookies = compileCookies(p);
    if (cookies.length) {
      if (result.request.some(h => h.name.toLowerCase() === 'cookie')) throw Error('Use either Cookie rows or a Cookie request header, not both.');
      result.request.push({name:'Cookie', value:cookies.map(h => `${h.name}=${h.value}`).join('; '), op:'set'});
    }
    if (p.filtersOn) for (const f of p.filters) {
      if (!f.enabled || !f.value.trim()) continue;
      const value = f.value.trim();
      if (f.type === 'include' || f.type === 'exclude') glob(value);
      else if (f.type === 'method' && !METHODS.includes(value)) throw Error('Unsupported HTTP method.');
      else if (f.type === 'resource' && !RESOURCES.includes(value)) throw Error('Unsupported resource type.');
      result.filters.push({type:f.type, value});
    }
    return result;
  }
  function rules(compiled, paused = false) {
    if (paused || !compiled || !(compiled.request.length + compiled.response.length)) return [];
    if (compiled.tabOnly && !Number.isInteger(compiled.tabId)) return [];
    const values = type => [...new Set(compiled.filters.filter(f => f.type === type).map(f => f.value))];
    const union = patterns => patterns.map(pattern => `(${glob(pattern)})`).join('|');
    const condition = {resourceTypes:values('resource').length ? values('resource') : RESOURCES, isUrlFilterCaseSensitive:true};
    if (values('method').length) condition.requestMethods = values('method').map(x => x.toLowerCase());
    if (compiled.tabOnly) condition.tabIds = [compiled.tabId];
    const action = {type:'modifyHeaders'};
    for (const [key, section] of [['requestHeaders','request'], ['responseHeaders','response']]) if (compiled[section].length) {
      action[key] = compiled[section].map(h => ({header:h.name.toLowerCase(), operation:h.op, ...(h.op === 'remove' ? {} : {value:h.value})}));
    }
    // One union rule prevents Append running twice when include globs overlap.
    const result = [{id:1, priority:10, action, condition:{...condition, regexFilter:values('include').length ? union(values('include')) : '^https?://'}}];
    // An allow rule suppresses this extension's lower-priority modifications.
    if (values('exclude').length) result.push({id:2, priority:100, action:{type:'allow'}, condition:{...condition, regexFilter:union(values('exclude'))}});
    return result;
  }
  function persistent(state) {
    const result = clone(state);
    delete result.runtime;
    for (const p of result.profiles) {
      for (const section of ['request','response','cookie']) {
        for (const h of (p[section] || [])) if (section === 'cookie' || sensitive(h.name)) { h.value = ''; h.enabled = false; }
        if (p.committed && section !== 'cookie') p.committed[section] = p.committed[section].filter(h => !sensitive(h.name));
      }
      // Tab IDs and secrets never outlive the session they belong to.
      p.tabId = null;
      if (p.committed?.tabOnly) p.committed = emptyCompiled();
      if (p.tabOnly && p.id === result.active) result.paused = true;
      p.error = '';
    }
    return result;
  }
  const api = {clone, id, sensitive, row, profile, fresh, emptyCompiled, validateState, compile, compileCookies, glob, rules, persistent, METHODS, RESOURCES};
  root.HeaderlyCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
