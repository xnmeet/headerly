const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../extension/core.js');
const S=require('../extension/share.js');
const I=require('../extension/i18n.js');
test('sharing includes only the effective last enabled duplicate header',()=>{
  const p=C.profile('Duplicates');p.request=[C.row('X-Env','first'),C.row('x-env','last')];
  const result=S.decode(S.encode(p,'https://example.com/').link);
  assert.equal(result.profile.request.length,1);
  assert.equal(result.profile.request[0].value,'last');
  assert.equal(p.request.length,2);
});
test('share round trips unicode names, original query/hash, operations and enabled filters',()=>{
  const p=C.profile('测试环境');p.request=[C.row('X-Env','canary'),{...C.row('X-Off','hidden'),enabled:false},{...C.row('X-Remove','ignored'),op:'remove'}];
  p.response=[C.row('X-Response','true')];p.filters=[{id:C.id(),type:'include',value:'https://example.com/*',enabled:true}];
  const url='https://example.com/path?q=%E4%B8%AD#/route?x=1';
  const {link}=S.encode(p,url),result=S.decode(link);
  assert.equal(result.url,url);assert.equal(result.profile.name,p.name);assert.equal(result.profile.request.length,2);
  assert.equal(result.profile.request[1].value,'');assert.equal(result.profile.response[0].value,'true');assert.equal(result.profile.filters.length,1);
  assert(!link.includes('canary'));assert.equal(new URL(link).search,new URL(url).search);
});
test('sensitive names, cookie pairs, disabled sections and notes do not enter a link',()=>{
  const p=C.profile('Demo');p.request=[C.row('Authorization','TOP-SECRET'),C.row('X-Api-Key','API-SECRET'),C.row('X-Env','staging')];p.request[2].comment='PRIVATE-NOTE';
  p.cookie=[C.row('session','COOKIE-SECRET')];p.response=[C.row('X-Response','off')];p.responseOn=false;
  const {link,omitted}=S.encode(p,'https://example.com/'),data=S.decode(link);
  assert.equal(omitted,3);assert.equal(data.profile.request.length,1);assert.equal(data.profile.response.length,0);
  assert(!JSON.stringify(data).includes('SECRET'));assert(!JSON.stringify(data).includes('PRIVATE-NOTE'));
});
test('invalid, oversized, mismatched, unsafe and credential-bearing links fail closed',()=>{
  const p=C.profile('Demo');p.request=[C.row('X-Test','1')];
  for(const url of ['javascript:alert(1)','file:///tmp/a','https://user:pass@example.com/'])assert.throws(()=>S.encode(p,url),/Invalid share URL/);
  assert.throws(()=>S.decode('https://example.com/#__headerly_share=broken'),/Invalid share link/);
  const good=S.encode(p,'https://example.com/').link;
  assert.throws(()=>S.decode(good.replace('example.com','evil.example')),/does not match/);
  const forge=data=>'https://example.com/#__headerly_share='+Buffer.from(JSON.stringify(data)).toString('base64url');
  assert.throws(()=>S.decode(forge({version:99})),/Unsupported/);
  assert.throws(()=>S.decode(forge({version:1,url:'https://example.com/',name:'x',request:[{name:'Authorization',value:'evil',op:'set'}],response:[],filters:[]})),/Sensitive/);
  p.request[0].value='x'.repeat(8192);assert.throws(()=>S.encode(p,'https://example.com/'),/8 KB/);
  p.request=[];assert.throws(()=>S.encode(p,'https://example.com/'),/No shareable/);
});
test('share errors have Chinese and canonical English presentation',()=>{
  for(const message of ['Invalid share link.','No shareable headers.','Share preview expired. Open the link again.','Share URL does not match its destination.']){
    const translated=I.errorMessage(message,'zh');assert.notEqual(translated,message);assert.equal(I.errorMessage(translated,'en'),message);
  }
});
