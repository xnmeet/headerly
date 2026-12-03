const {test} = require('node:test');
const assert = require('node:assert/strict');
const C = require('../extension/core.js');
const configured = () => {const p=C.profile('test');p.request=[C.row('X-Debug','yes')];return p;};
test('cookie rows accept empty values, preserve name case, and reject ambiguous or unsafe pairs',()=>{
  const p=configured();p.cookie=[C.row('theme','dark'),C.row('Theme',''),C.row()];
  assert.deepEqual(C.compileCookies(p).map(r=>[r.name,r.value]),[['theme','dark'],['Theme','']]);
  for(const row of [C.row('bad name','x'),C.row('a','b;c=d'),C.row('a','a\r\nb'),C.row('a','你好'),C.row('a','a b'),{...C.row('a','b'),op:'append'}]){
    p.cookie=[row];assert.throws(()=>C.compileCookies(p));
  }
  p.cookie=[C.row('theme','a'),C.row('theme','b')];assert.throws(()=>C.compileCookies(p),/Duplicate cookie/);
  p.cookie[1].enabled=false;assert.equal(C.compileCookies(p).length,1);
  p.cookieOn=false;assert.deepEqual(C.compileCookies(p),[]);
});
test('existing schema 4 profiles migrate without cookie rows; new cookie rows are session-only',()=>{
  const s=C.fresh(),p=s.profiles[0];delete p.cookie;delete p.cookieOn;
  const restored=C.validateState(s);assert.deepEqual(restored.profiles[0].cookie,[]);assert.equal(restored.profiles[0].cookieOn,true);
  p.cookie=[C.row('theme','COOKIE-PRIVATE')];p.cookieOn=true;
  const stored=C.persistent(s);assert(!JSON.stringify(stored).includes('COOKIE-PRIVATE'));assert.equal(stored.profiles[0].cookie[0].enabled,false);
  assert.equal(p.cookie[0].value,'COOKIE-PRIVATE');
});
test('cookie pairs compile to one scoped Set header and reject conflicting raw Cookie rows',()=>{
  const s=C.fresh(),p=s.profiles[0];p.cookie=[C.row('theme','dark'),C.row('token','a=b'),C.row('empty','')];
  p.filters=[{type:'include',value:'https://api.example.com/*',enabled:true}];
  p.committed=C.compile(p);
  const [rule]=C.rules(p.committed);
  assert.deepEqual(rule.action.requestHeaders,[{header:'cookie',operation:'set',value:'theme=dark; token=a=b; empty='}]);
  assert(new RegExp(rule.condition.regexFilter).test('https://api.example.com/path'));
  assert.equal(C.persistent(s).profiles[0].committed.request.length,0);
  p.request=[C.row('COOKIE','raw=1')];assert.throws(()=>C.compile(p),/either Cookie/);
});
test('Set, empty value, Remove and direction-specific Append compile correctly',()=>{
  const p=configured();p.request.push({...C.row('Cookie','a=b'),op:'append'}, {...C.row('X-Remove','ignored'),op:'remove'}, C.row('X-Empty',''));
  p.response=[{...C.row('X-Response','one'),op:'append'}];
  const [rule]=C.rules(C.compile(p));
  assert.deepEqual(rule.action.requestHeaders[2],{header:'x-remove',operation:'remove'});
  assert.equal(rule.action.requestHeaders[3].value,'');
  assert.equal(rule.action.responseHeaders[0].operation,'append');
});
test('invalid names, controls, non-Latin-1 and unsupported append rejected',()=>{
  for(const row of [C.row('bad name','a'),C.row('X-Test','a\rb'),C.row('X-Test','你好'),{...C.row('X-Other','a'),op:'append'}]){
    const p=configured();p.request.push(row);assert.throws(()=>C.compile(p));
  }
});
test('last enabled header wins by case-insensitive name in each direction',()=>{
  const p=configured();p.request.push(C.row('X-Other','keep'),C.row(' x-debug ','later'),{...C.row('X-DEBUG','disabled'),enabled:false},C.row());
  p.response=[C.row('X-Debug','response-first'),C.row('x-debug','response-last')];
  const [rule]=C.rules(C.compile(p));
  assert.deepEqual(rule.action.requestHeaders,[{header:'x-other',operation:'set',value:'keep'},{header:'x-debug',operation:'set',value:'later'}]);
  assert.deepEqual(rule.action.responseHeaders,[{header:'x-debug',operation:'set',value:'response-last'}]);
  assert.equal(p.request.length,5);
  p.request[2].enabled=false;
  assert.equal(C.compile(p).request.find(h=>h.name.toLowerCase()==='x-debug').value,'yes');
});
test('winning header replaces the whole operation and is validated',()=>{
  const p=configured();p.request=[{...C.row('X-Test','unsupported'),op:'append'},C.row('x-test','')];
  assert.deepEqual(C.rules(C.compile(p))[0].action.requestHeaders,[{header:'x-test',operation:'set',value:''}]);
  p.request.push({...C.row('X-TEST','ignored'),op:'remove'});
  assert.deepEqual(C.rules(C.compile(p))[0].action.requestHeaders,[{header:'x-test',operation:'remove'}]);
  p.request.push(C.row('x-test','bad\nvalue'));assert.throws(()=>C.compile(p),/line breaks/);
  p.request=[C.row('Accept','first'),{...C.row('accept','last'),op:'append'}];
  assert.deepEqual(C.rules(C.compile(p))[0].action.requestHeaders,[{header:'accept',operation:'append',value:'last'}]);
});
test('draft blank rows and disabled groups do not emit modifications',()=>{
  const p=configured();p.request.push(C.row());p.response=[C.row('Invalid Name','a')];p.responseOn=false;
  assert.equal(C.compile(p).request.length,1);p.requestOn=false;assert.deepEqual(C.rules(C.compile(p)),[]);
});
test('URL glob anchors and escapes regex metacharacters',()=>{
  const r=new RegExp(C.glob('https://api.example.com/a?x=*'));
  assert(r.test('https://api.example.com/a?x=1'));
  for(const url of ['https://apiXexample.com/a?x=1','https://evil.com/https://api.example.com/a?x=1','https://api.example.com/ax=1'])assert(!r.test(url));
  assert(new RegExp(C.glob('*://*.example.com/*')).test('http://sub.example.com/a'));
  assert.throws(()=>C.glob('example.com'));assert.throws(()=>C.glob('https://例子.com/*'));
});
test('overlapping includes produce one modification and exclusions take priority',()=>{
  const p=configured();p.filters=[{type:'include',value:'https://a.com/*',enabled:true},{type:'include',value:'https://a.com/api/*',enabled:true},{type:'exclude',value:'https://a.com/api/private/*',enabled:true}];
  const rules=C.rules(C.compile(p));assert.equal(rules.length,2);assert.equal(rules.filter(r=>r.action.type==='modifyHeaders').length,1);
  assert.equal(rules[1].action.type,'allow');assert(rules[1].priority>rules[0].priority);
});
test('method, resource, tab combine as AND and paused returns no rules',()=>{
  const p=configured();p.tabOnly=true;p.tabId=24;p.filters=[{type:'method',value:'POST',enabled:true},{type:'resource',value:'xmlhttprequest',enabled:true}];
  const compiled=C.compile(p),[r]=C.rules(compiled);assert.deepEqual(r.condition.requestMethods,['post']);assert.deepEqual(r.condition.tabIds,[24]);assert.deepEqual(r.condition.resourceTypes,['xmlhttprequest']);assert.deepEqual(C.rules(compiled,true),[]);
  p.tabId=null;assert.throws(()=>C.compile(p),/bind/);
});
test('persistent copy strips secrets from draft and last applied snapshot',()=>{
  const s=C.fresh(),p=s.profiles[0];p.request=[C.row('Authorization','Bearer PRIVATE'),C.row('X-Debug','ordinary')];p.response=[C.row('Set-Cookie','s=PRIVATE')];p.committed=C.compile(p);
  const stored=C.persistent(s);assert(!JSON.stringify(stored).includes('PRIVATE'));assert.equal(stored.profiles[0].request[0].enabled,false);assert.equal(stored.profiles[0].committed.request.length,1);assert.equal(s.profiles[0].request[0].value,'Bearer PRIVATE');
});
test('browser restart cannot widen a tab-scoped profile',()=>{
  const s=C.fresh(),p=s.profiles[0];p.tabOnly=true;p.tabId=22;p.request=[C.row('X-Test','yes')];p.committed=C.compile(p);const stored=C.persistent(s);
  assert.equal(stored.paused,true);assert.equal(stored.profiles[0].tabId,null);assert.deepEqual(C.rules(stored.profiles[0].committed),[]);
});
test('untrusted payload cannot inject compiled snapshots or duplicate IDs',()=>{
  const s=C.fresh();s.profiles[0].committed={request:[{name:'BAD',value:'a'}]};assert.equal(C.validateState(s).profiles[0].committed.request.length,0);
  s.profiles.push(C.clone(s.profiles[0]));assert.throws(()=>C.validateState(s),/Duplicate/);
});
