const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../extension/core.js'),I=require('../extension/importers.js'),S=require('../extension/share.js');
const filter=(type,value)=>({id:C.id(),type,value,enabled:true});
test('CSP directives compose a complete policy; last duplicate wins and conflicts fail closed',()=>{
  const s=C.fresh(),p=s.profiles[0];delete p.csp;delete p.cspOn;
  assert.deepEqual(C.validateState(s).profiles[0].csp,[]);
  p.csp=[C.row('default-src',"'self'"),C.row('img-src','https:'),C.row('IMG-SRC','https: data:'),C.row('upgrade-insecure-requests','')];
  let compiled=C.compile(p);assert.equal(compiled.response[0].value,"default-src 'self'; img-src https: data:; upgrade-insecure-requests");
  assert.equal(S.decode(S.encode(p,'https://a.com/').link).profile.response[0].value,compiled.response[0].value);
  assert.equal(C.compile(I.profiles({schemaVersion:4,profiles:[p]})[0]).response[0].value,compiled.response[0].value);
  p.response=[C.row('Content-Security-Policy',"default-src 'none'")];assert.throws(()=>C.compile(p),/not both/);
  p.response=[];p.csp[0].value="'self'; script-src *";assert.throws(()=>C.compile(p),/semicolons/);
  p.cspOn=false;assert.equal(C.compile(p).response.length,0);
});
test('URL scope guard complements include unions without weakening domain, path or query boundaries',()=>{
  const G=require('../extension/url-guard.js');
  const sets=[['https://a.com/api/*'],['*://*.a.com/*'],['https://a.com/*/v1*'],['https://a.com/api/*','http://b.com/*'],['*']];
  const urls=[];for(const scheme of ['http','https'])for(const host of ['a.com','x.a.com','b.com','not-a.com'])for(const tail of ['/','/api/x','/x/v1','/api/x?x=1','/apiX/y','/private'])urls.push(scheme+'://'+host+tail);
  for(const patterns of sets){const expression=G.outside(patterns);for(const url of urls)assert.equal(expression?new RegExp(expression).test(url):false,!patterns.some(p=>new RegExp(C.glob(p)).test(url)),JSON.stringify({patterns,url}))}
});
test('text/regex redirect semantics round trip; captures and scopes retain their meaning',()=>{
  const p=C.profile('Regex');p.redirects=[{id:C.id(),mode:'regex',from:'^https://a\\.com/(.*)',to:'https://b.com/\\1',enabled:true}];p.filters=[filter('include','https://a.com/api/*')];
  const compiled=C.compile(p),rules=C.rules(compiled),redirect=rules.find(r=>r.action.type==='redirect');
  assert.equal(redirect.action.redirect.regexSubstitution,'https://b.com/\\1');
  assert(rules.some(r=>r.id>=1000&&r.priority>redirect.priority));
  const decoded=S.decode(S.encode(p,'https://a.com/').link);assert.equal(decoded.profile.redirects[0].mode,'regex');assert.equal(decoded.profile.redirects[0].to,'https://b.com/\\1');
  p.redirects[0].to='https://b.com/\\2';assert.throws(()=>C.compile(p),/missing capture/);
  p.redirects[0]={...p.redirects[0],mode:'text',from:'a.com',to:'b.com'};assert.equal(C.rules(C.compile(p)).find(r=>r.action.type==='redirect').condition.regexFilter,'a\\.com');
  p.redirects[0].to='a.com/path';assert.throws(()=>C.compile(p),/repeatedly/);
});
test('legacy cookie mode stays replace; append explicitly preserves browser cookies',()=>{
  const s=C.fresh(),p=s.profiles[0];p.cookie=[C.row('test','1')];assert.equal(C.compile(C.validateState(s).profiles[0]).request[0].op,'set');
  p.cookieMode='append';assert.equal(C.compile(C.validateState(s).profiles[0]).request[0].op,'append');
});
test('legacy schema restores new optional groups; new groups round trip with validation',()=>{
  const s=C.fresh(),p=s.profiles[0];delete p.query;delete p.redirects;
  let clean=C.validateState(s).profiles[0];assert.deepEqual(clean.query,[]);assert.deepEqual(clean.redirects,[]);
  p.query=[C.row('debug','1')];p.redirects=[{id:C.id(),from:'https://a.com/a',to:'https://a.com/b',enabled:true}];
  clean=C.validateState(s).profiles[0];assert.equal(C.compile(clean).query[0].value,'1');
  p.redirects[0].id=p.query[0].id;assert.throws(()=>C.validateState(s),/Duplicate/);
});
test('domain conditions preserve top-level vs request distinction and combine with method and tab',()=>{
  const p=C.profile('Scopes');p.request=[C.row('X-Env','test')];p.tabOnly=true;p.tabId=4;
  p.filters=[filter('pageDomain','APP.EXAMPLE.COM'),filter('requestDomain','api.example.com'),filter('excludeDomain','auth.example.com'),filter('method','POST')];
  const condition=C.rules(C.compile(p))[0].condition;
  assert.deepEqual(condition.topDomains,['app.example.com']);assert.deepEqual(condition.requestDomains,['api.example.com']);assert.deepEqual(condition.excludedRequestDomains,['auth.example.com']);assert.deepEqual(condition.tabIds,[4]);assert.deepEqual(condition.requestMethods,['post']);
  p.filters=[filter('pageDomain','https://example.com')];assert.throws(()=>C.compile(p),/domain only/);
});
test('query alone compiles with last-name-wins and remove semantics',()=>{
  const p=C.profile('Query');p.query=[C.row('mode','a'),C.row('mode','b'),{...C.row('secret',''),op:'remove'},C.row('unicode','测试')];
  const rules=C.rules(C.compile(p));assert.equal(rules.length,1);
  assert.deepEqual(rules[0].action.redirect.transform.queryTransform,{addOrReplaceParams:[{key:'mode',value:'b'},{key:'unicode',value:'测试'}],removeParams:['secret']});
  p.queryOn=false;assert.deepEqual(C.rules(C.compile(p)),[]);
});
test('redirect is exact, respects include/exclude and cannot cycle',()=>{
  const p=C.profile('Redirect');p.redirects=[{id:C.id(),from:'https://a.com/a?x=1',to:'https://a.com/b',enabled:true}];
  let rules=C.rules(C.compile(p));assert.equal(rules[0].action.redirect.url,'https://a.com/b');
  const match=new RegExp(rules[0].condition.regexFilter);assert(match.test('https://a.com/a?x=1'));assert(!match.test('https://a.com/a?x=12'));
  p.filters=[filter('include','https://other.com/*')];assert.deepEqual(C.rules(C.compile(p)),[]);
  p.filters=[filter('exclude','https://a.com/a*')];rules=C.rules(C.compile(p));assert(rules.find(r=>r.action.type==='allow').priority>rules.find(r=>r.action.type==='redirect').priority);
  p.redirects.push({id:C.id(),from:'https://a.com/b',to:'https://a.com/a?x=1',enabled:true});assert.throws(()=>C.compile(p),/cycle/);
});
test('bulk parsing never executes shell, preserves colons and empty values, rejects partial invalid input',()=>{
  const rows=I.headers('Authorization: Bearer a:b\nX-Empty:\nX-Env: test');assert.equal(rows.length,3);assert.equal(rows[0].value,'Bearer a:b');assert.equal(rows[1].value,'');
  assert.equal(I.headers("curl 'https://a.com' -H 'X-Env: $(touch /tmp/no-exec)' --header \"Accept: application/json\"").length,2);
  assert.equal(I.headers("curl https://a.com --header='X-Env: test lane'")[0].value,'test lane');
  assert.throws(()=>I.headers("curl https://a.com -H 'broken"),/Unclosed quote/);
  assert.throws(()=>I.headers('Good: x\nbad line'),/Name: Value/);assert.throws(()=>I.headers('curl https://a.com'),/Paste/);
});
test('query transforms cannot feed a redirect back into itself',()=>{
  const p=C.profile('Cycle');p.query=[C.row('env','test')];p.redirects=[{id:C.id(),from:'https://a.com/path?env=test',to:'https://a.com/path',enabled:true}];
  assert.throws(()=>C.compile(p),/cycle/);
});
test('ModHeader import supports common headers and globs but rejects unsupported scope instead of widening it',()=>{
  const [p]=I.profiles([{title:'Migrated',headers:[{name:'X-Env',value:'test'},{name:'X-Off',value:'off',disabled:true}],respHeaders:[],urlFilters:[{urlPattern:'https://a.com/*'}]}]);
  assert.equal(p.name,'Migrated');assert.equal(C.compile(p).request.length,1);assert.equal(p.filters.length,1);
  assert.throws(()=>I.profiles([{headers:[],tabFilters:[{id:1}]}]),/Unsupported/);
  assert.throws(()=>I.profiles([{headers:[],urlFilters:[{urlPattern:'.*',isRegex:true}]}]),/Regular expression/);
});
test('v2 sharing preserves all new semantics; secret query values stay excluded and session-only',()=>{
  const p=C.profile('Share');p.query=[C.row('mode','test'),C.row('access_token','SECRET')];p.filters=[filter('pageDomain','a.com')];p.redirects=[{id:C.id(),from:'https://a.com/a',to:'https://a.com/b',enabled:true}];
  const decoded=S.decode(S.encode(p,'https://a.com/').link);assert.equal(decoded.profile.query.length,1);assert.equal(decoded.profile.redirects.length,1);assert.equal(decoded.profile.filters[0].type,'pageDomain');
  const s=C.fresh();s.profiles=[p];s.active=p.id;p.committed=C.compile(p);assert(!JSON.stringify(C.persistent(s)).includes('SECRET'));
});
