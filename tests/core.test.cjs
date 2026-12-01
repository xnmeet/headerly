const {test} = require('node:test');
const assert = require('node:assert/strict');
const C = require('../outputs/extension/core.js');
const configured = () => {const p=C.profile('test');p.request=[C.row('X-Debug','yes')];return p;};
test('Set, empty value, Remove and direction-specific Append compile correctly',()=>{
  const p=configured();p.request.push({...C.row('Cookie','a=b'),op:'append'}, {...C.row('X-Remove','ignored'),op:'remove'}, C.row('X-Empty',''));
  p.response=[{...C.row('X-Response','one'),op:'append'}];
  const [rule]=C.rules(C.compile(p));
  assert.deepEqual(rule.action.requestHeaders[2],{header:'x-remove',operation:'remove'});
  assert.equal(rule.action.requestHeaders[3].value,'');
  assert.equal(rule.action.responseHeaders[0].operation,'append');
});
test('invalid names, duplicates, controls, non-Latin-1 and unsupported append rejected',()=>{
  for(const row of [C.row('bad name','a'),C.row('X-Test','a\rb'),C.row('X-Test','你好'),{...C.row('X-Other','a'),op:'append'}]){
    const p=configured();p.request.push(row);assert.throws(()=>C.compile(p));
  }
  const p=configured();p.request.push(C.row('x-debug','b'));assert.throws(()=>C.compile(p),/重复/);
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
  p.tabId=null;assert.throws(()=>C.compile(p),/绑定/);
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
  s.profiles.push(C.clone(s.profiles[0]));assert.throws(()=>C.validateState(s),/重复/);
});
