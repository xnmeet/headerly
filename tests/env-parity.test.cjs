const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../extension/core.js'),I=require('../extension/importers.js'),S=require('../extension/share.js'),Engine=require('../extension/engine.js');
require('../outputs/extension/scope-compiler.js');
initializeHeaderlyScope();
const filter=(type,value)=>({id:C.id(),type,value,enabled:true});
const matches=(rules,url,type)=>rules.filter(r=>new RegExp(r.condition.regexFilter.replace(/\\x\{([0-9a-f]{4})\}/gi,'\\u$1')).test(url)&&r.action.type===type);
test('combined regex and glob scope preserves branch anchors and excludes; native redirects keep captures',()=>{
  const p=C.profile('Scope');p.request=[C.row('X-Test','1')];
  p.filters=[filter('regex','^https://a[.]com|/api$'),filter('include','https://*.com/*'),filter('excludeRegex','/private')];
  p.redirects=[{id:C.id(),mode:'regex',from:'^https://([^/]+)/(.*)',to:'https://target.test/\\2',enabled:true}];
  const rules=HeaderlyScope.rules(C.compile(p));
  for(const url of ['https://a.com/path','https://b.com/api','https://a.com/private','https://b.com/api/','https://x.net/api']){
    const expected=/^https:\/\/a[.]com|\/api$/.test(url)&&/^https:\/\/.*[.]com\//.test(url)&&!url.includes('/private');
    assert.equal(!!matches(rules,url,'modifyHeaders').length&&!matches(rules,url,'allow').length,expected,url);
    assert.equal(matches(rules,url,'redirect').length>0&&!matches(rules,url,'allow').length,expected,url);
  }
  assert.equal(rules.find(r=>r.action.type==='redirect').action.redirect.regexSubstitution,'https://target.test/\\2');
  p.filters=[filter('regex','\\Ahttps://a')];assert.throws(()=>HeaderlyScope.rules(C.compile(p)),/Combined URL/);
});
test('native regex filters retain RE2, AND with glob and retain exclusion priority',()=>{
  const p=C.profile('Native');p.request=[C.row('X-Test','1')];p.filters=[filter('regex','^https://a[.]com/api/'),filter('include','https://a.com/api/v1/*'),filter('excludeRegex','private'),filter('initiatorDomain','app.example.com')];
  const rules=C.rules(C.compile(p));
  for(const url of ['https://a.com/api/v1/x','https://a.com/api/v1/private','https://a.com/api/v2/x'])assert.equal(!!matches(rules,url,'modifyHeaders').length&&!matches(rules,url,'allow').length,url.endsWith('/v1/x'),url);
  assert.deepEqual(rules[0].condition.initiatorDomains,['app.example.com']);
});
test('Env import maps public capabilities, expires ephemeral scopes and ignores always-on stacking',()=>{
  const raw={name:'Imported',alwaysEnabled:true,headers:[{name:'X-Test',value:'1',enabled:true}],respHeaders:[],cookieReqHeader:[{name:'cookie',value:'v'}],queries:[{name:'env',value:'stage'}],cspRules:[{name:'default-src',value:"'self'"}],redirects:[{type:'regex',from:'^https://a[.]com/(.*)',to:'https://b.com/\\1'}],regexFilters:[{value:'^https://a[.]com'}],requestMethodFilters:[{method:'GET'}],initiatorDomains:[{domain:'a.com'}],resourceTypes:[{type:'xmlhttprequest'}],tabFilters:[{id:123,enabled:true}]};
  const [p]=I.profiles({version:1,name:'env',value:[raw]});
  assert.equal(p.alwaysEnabled,undefined);assert.equal(p.cookieMode,'append');assert.equal(p.query[0].name,'env');assert.equal(p.redirects[0].mode,'regex');
  assert(p.redirects[0].from.startsWith('(?i)'));assert(p.filters[0].value.startsWith('(?i)'));
  assert.deepEqual(p.tabScope,{mode:'selected',tabs:[],groups:[],windows:[],expired:true});assert.deepEqual(C.rules(C.compile(p)),[]);
  assert.throws(()=>I.profiles({version:1,name:'env',value:[{...raw,mocks:[{enabled:true}]}]}),/unsupported/);
  const [disabled]=I.profiles({version:1,name:'env',value:[{headers:[],tabFilters:[{enabled:false}],envHeaders:[{enabled:false}]}]});assert.equal(disabled.tabScope,undefined);
});
test('scope persistence never reuses browser IDs; v4 shares filters but not multi-tab bindings',()=>{
  const s=C.fresh(),p=s.profiles[0];p.request=[C.row('X-Test','1')];p.tabScope={mode:'selected',tabs:[1],groups:[2],windows:[3]};p.filters=[filter('regex','api'),filter('excludeRegex','private'),filter('initiatorDomain','a.com')];p.committed=C.compile(p);
  const saved=C.persistent(s);assert(saved.profiles[0].tabScope.expired);assert.deepEqual(saved.profiles[0].tabScope.tabs,[]);assert.deepEqual(C.rules(saved.profiles[0].committed),[]);
  const decoded=S.decode(S.encode(p,'https://a.com/').link);assert.deepEqual(decoded.profile.filters.map(f=>f.type),['regex','excludeRegex','initiatorDomain']);assert.equal(decoded.profile.tabScope,undefined);
  p.tabScope.tabs=[-1];assert.throws(()=>C.validateState(s),/Invalid tab selection/);
});
test('engine runs only active profile; selected tabs union groups/windows and refresh does no redundant writes',async()=>{
  const data={local:{},session:{},rules:[],writes:0,checks:0,tabs:[{id:1,groupId:-1,windowId:1},{id:2,groupId:20,windowId:1},{id:3,groupId:-1,windowId:2},{id:4,groupId:-1,windowId:3}]};
  const storage=kind=>({get:async key=>({[key]:C.clone(data[kind][key]??null)}),set:async obj=>Object.assign(data[kind],C.clone(obj)),setAccessLevel:async()=>{}});
  const api={storage:{local:storage('local'),session:storage('session')},tabs:{query:async()=>data.tabs,get:async id=>({id})},action:{setBadgeText:async()=>{},setBadgeBackgroundColor:async()=>{},setTitle:async()=>{}},declarativeNetRequest:{getSessionRules:async()=>data.rules,updateSessionRules:async({addRules})=>{data.writes++;data.rules=C.clone(addRules)},isRegexSupported:async()=>{data.checks++;return {isSupported:true}}}};
  const e=new Engine(api);await e.init();const s=C.clone(e.state),p=s.profiles[0];p.request=[C.row('X-One','1')];p.tabScope={mode:'selected',tabs:[1],groups:[20],windows:[2]};const other=C.profile('Other');other.request=[C.row('X-Two','2')];other.alwaysEnabled=true;s.profiles.push(other);
  assert((await e.update(s,true,e.state.revision)).ok);assert.deepEqual(data.rules[0].condition.tabIds,[1,2,3]);assert.deepEqual(data.rules[0].action.requestHeaders.map(h=>h.header),['x-one']);
  const writes=data.writes,checks=data.checks;await e.refreshScopes();assert.equal(data.writes,writes);assert.equal(data.checks,checks);
  data.tabs[1].groupId=-1;await e.refreshScopes();assert.deepEqual(data.rules[0].condition.tabIds,[1,3]);
  data.tabs=data.tabs.filter(t=>t.id!==1);await e.tabRemoved(1);assert.deepEqual(data.rules[0].condition.tabIds,[3]);
  data.session={};const restart=new Engine(api);await restart.init();assert.deepEqual(data.rules,[]);
  const switched=C.clone(restart.state);switched.active=other.id;assert((await restart.update(switched,true,restart.state.revision)).ok);assert.deepEqual(data.rules[0].action.requestHeaders.map(h=>h.header),['x-two']);
});
