/* Versioned, bounded share links. The fragment is encoding, not encryption. */
((root) => {
  'use strict';
  const C = root.HeaderlyCore, MARKER = '#__headerly_share=', LIMIT = 8192;
  function target(value) {
    let url;
    try { url = new URL(value); } catch { throw Error('Invalid share URL.'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.hash.startsWith(MARKER)) throw Error('Invalid share URL.');
    return url;
  }
  function validate(data) {
    if (!data || ![1,2,3,4].includes(data.version)) throw Error('Unsupported share link version.');
    const url = target(data.url).href;
    const p = C.profile(data.name);
    p.request = data.request; p.response = data.response; p.cookie = []; p.filters = data.filters;
    p.query=data.version>=2?data.query||[]:[];p.redirects=data.version>=2?data.redirects||[]:[];
    for (const section of ['request', 'response', 'filters','query','redirects']) {
      if (!Array.isArray(p[section])) throw Error('Invalid share link.');
      p[section] = p[section].map(r => ({...r, id:C.id(), enabled:true, comment:''}));
    }
    const clean = C.validateState({version:4, revision:0, active:p.id, profiles:[p], paused:true}).profiles[0];
    const compiled = C.compile(clean);
    if (!compiled.request.length && !compiled.response.length&&!compiled.query.length&&!compiled.redirects.length) throw Error('No shareable headers.');
    if ([...compiled.request, ...compiled.response,...compiled.query].some(h => C.sensitive(h.name))) throw Error('Sensitive headers cannot be shared.');
    return {url, profile:clean, omitted:Number.isInteger(data.omitted) && data.omitted > 0 ? Math.min(data.omitted,300) : 0};
  }
  function encode(profile, url) {
    const destination = target(url);
    const compiled = C.compile(profile);
    let omitted = 0;
    const safe = rows => rows.filter(h => {if (C.sensitive(h.name)) {omitted++;return false}return true});
    const advanced=compiled.filters.some(f=>['regex','excludeRegex','initiatorDomain'].includes(f.type));
    const modern=advanced||compiled.query.length||compiled.redirects.length||compiled.filters.some(f=>['pageDomain','requestDomain','excludeDomain'].includes(f.type));
    const request=safe(compiled.request),response=safe(compiled.response),query=safe(compiled.query);
    const data = {version:advanced?4:compiled.redirects.some(r=>r.mode&&r.mode!=='exact')?3:modern?2:1, url:destination.href, name:profile.name, request,response, filters:compiled.filters, ...(modern?{query,redirects:compiled.redirects}:{}),omitted};
    validate(data);
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    const payload = btoa(Array.from(bytes, b=>String.fromCharCode(b)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
    destination.hash = MARKER + payload;
    if (destination.href.length > LIMIT) throw Error('Share link exceeds 8 KB. Reduce headers or use JSON export.');
    return {link:destination.href, omitted};
  }
  function decode(link) {
    if (typeof link !== 'string' || link.length > LIMIT) throw Error('Share link exceeds 8 KB. Reduce headers or use JSON export.');
    let outer;
    try {outer = new URL(link)} catch {throw Error('Invalid share link.')}
    if (!outer.hash.startsWith(MARKER)) throw Error('Invalid share link.');
    const payload = outer.hash.slice(MARKER.length);
    if (!/^[A-Za-z0-9_-]+$/.test(payload)) throw Error('Invalid share link.');
    let data;
    try {data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(payload.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))} catch {throw Error('Invalid share link.')}
    const result = validate(data), destination = new URL(result.url);
    outer.hash = ''; destination.hash = '';
    if (outer.href !== destination.href) throw Error('Share URL does not match its destination.');
    return result;
  }
  const api = {MARKER,LIMIT,encode,decode};
  root.HeaderlyShare = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
