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
  const profile = name => ({id:id(), name, request:[row()], response:[], filters:[], requestOn:true, responseOn:true, filtersOn:true, tabOnly:false, tabId:null, committed:emptyCompiled(), error:''});
  function fresh() {
    const p = profile('默认配置');
    return {version:4, revision:0, active:p.id, profiles:[p], paused:false};
  }
  function string(value, label, max = 8192) {
    if (typeof value !== 'string' || value.length > max) throw Error(`${label}格式不正确或过长。`);
    return value;
  }
  function validateState(input) {
    if (!input || input.version !== 4 || !Array.isArray(input.profiles) || !input.profiles.length || input.profiles.length > 20) throw Error('最多支持 20 份配置。');
    if (JSON.stringify(input).length > 1500000) throw Error('配置内容过大。');
    const ids = new Set();
    const profiles = input.profiles.map(raw => {
      const p = profile(string(raw.name, '配置名称', 50));
      p.id = string(raw.id, '配置 ID', 100);
      if (!p.id || ids.has(p.id)) throw Error('配置 ID 重复或为空。');
      ids.add(p.id);
      const rowIds = new Set();
      for (const section of ['request', 'response']) {
        if (!Array.isArray(raw[section]) || raw[section].length > 100) throw Error('每个分区最多 100 行。');
        p[section] = raw[section].map(h => {
          const r = {id:string(h.id, '行 ID', 100), name:string(h.name, 'Header 名称', 256), value:string(h.value, 'Header 值'), enabled:h.enabled !== false, op:h.op, comment:string(h.comment || '', '备注', 200)};
          if (rowIds.has(r.id) || !r.id) throw Error('行 ID 重复或为空。');
          rowIds.add(r.id);
          if (!['set','append','remove'].includes(r.op)) throw Error('Header 操作不正确。');
          return r;
        });
        p[section+'On'] = raw[section+'On'] !== false;
      }
      if (!Array.isArray(raw.filters) || raw.filters.length > 50) throw Error('每份配置最多 50 条过滤条件。');
      p.filters = raw.filters.map(f => {
        if (!['include','exclude','method','resource'].includes(f.type)) throw Error('过滤条件类型不正确。');
        const fid = string(f.id, '过滤器 ID', 100);
        if (!fid || rowIds.has(fid)) throw Error('过滤器 ID 重复或为空。');
        rowIds.add(fid);
        return {id:fid, type:f.type, value:string(f.value, '过滤条件', 1024), enabled:f.enabled !== false};
      });
      p.filtersOn = raw.filtersOn !== false;
      p.tabOnly = !!raw.tabOnly;
      p.tabId = Number.isInteger(raw.tabId) && raw.tabId >= 0 ? raw.tabId : null;
      return p;
    });
    if (!ids.has(input.active)) throw Error('当前配置不存在。');
    return {version:4, revision:Number.isInteger(input.revision) ? input.revision : 0, active:input.active, profiles, paused:!!input.paused};
  }
  function glob(pattern) {
    if (pattern === '*') return '^https?://.*$';
    if (!/^(https?:\/\/|\*:\/\/)[^/\s]+(?:\/.*)?$/.test(pattern) || /[^\x21-\x7e]/.test(pattern) || pattern.length > 1024 || /[#|]/.test(pattern)) {
      throw Error('URL 请使用 http://、https:// 或 *:// 开头的完整地址，支持 *；中文域名请使用 Punycode。');
    }
    const parts = pattern.match(/^(https?|\*):\/\/([^/]+)(.*)$/);
    const escape = text => text.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
    return '^' + (parts[1] === '*' ? 'https?' : parts[1]) + '://' + escape(parts[2].toLowerCase()) + escape(parts[3] || '/') + '$';
  }
  function compile(p) {
    const result = emptyCompiled();
    result.tabOnly = !!p.tabOnly;
    result.tabId = p.tabId ?? null;
    if (result.tabOnly && !Number.isInteger(result.tabId)) throw Error('请点击“当前标签页”重新绑定一个网页。');
    for (const section of ['request','response']) {
      if (!p[section+'On']) continue;
      const seen = new Set();
      for (const h of p[section]) {
        if (!h.enabled || (!h.name && !h.value)) continue;
        const name = h.name.trim();
        if (!/^[!#$%&'*+.^_`|~0-9a-z-]+$/i.test(name)) throw Error('请输入合法 Header 名称；当前更改未应用。');
        if (h.op !== 'remove' && /[\x00-\x08\x0a-\x1f\x7f]|[^\x00-\xff]/.test(h.value)) throw Error('Header 值不能包含换行、控制字符或未编码的中文；请先编码。');
        const normalized = name.toLowerCase();
        if (seen.has(normalized)) throw Error('同一分区存在重复 Header，请取消其中一行。');
        if (h.op === 'append' && section === 'request' && !APPEND_REQUEST.has(normalized)) throw Error(`${name} 不支持追加，请使用“设置 / 覆盖”。`);
        seen.add(normalized);
        result[section].push({name, value:h.op === 'remove' ? '' : h.value, op:h.op});
      }
    }
    if (p.filtersOn) for (const f of p.filters) {
      if (!f.enabled || !f.value.trim()) continue;
      const value = f.value.trim();
      if (f.type === 'include' || f.type === 'exclude') glob(value);
      else if (f.type === 'method' && !METHODS.includes(value)) throw Error('请求方法不支持。');
      else if (f.type === 'resource' && !RESOURCES.includes(value)) throw Error('资源类型不支持。');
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
      for (const section of ['request','response']) {
        for (const h of p[section]) if (sensitive(h.name)) { h.value = ''; h.enabled = false; }
        if (p.committed) p.committed[section] = p.committed[section].filter(h => !sensitive(h.name));
      }
      // Tab IDs and secrets never outlive the session they belong to.
      p.tabId = null;
      if (p.committed?.tabOnly) p.committed = emptyCompiled();
      if (p.tabOnly && p.id === result.active) result.paused = true;
      p.error = '';
    }
    return result;
  }
  const api = {clone, id, sensitive, row, profile, fresh, emptyCompiled, validateState, compile, glob, rules, persistent, METHODS, RESOURCES};
  root.HeaderlyCore = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
