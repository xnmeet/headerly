const {test}=require('node:test');
const assert=require('node:assert/strict');
const {remember}=require('../outputs/extension/history.js');

test('LRU keeps exactly six names and evicts the least recently used',()=>{
  let history=[];
  for(let i=1;i<=6;i++)history=remember(history,[`X-${i}`]);
  history=remember(history,['X-1']);
  history=remember(history,['X-7']);
  assert.deepEqual(history,['X-7','X-1','X-6','X-5','X-4','X-3']);
});
test('Header names are trimmed and deduplicated without regard to case',()=>{
  assert.deepEqual(remember(['X-Debug','Accept'],[' accept ','x-debug']),['x-debug','accept']);
});
test('Invalid and blank names never enter history; malformed persisted data is tolerated',()=>{
  assert.deepEqual(remember(null,['','  ','bad name','X-Test\r\nInjected',null,'X-Valid']),['X-Valid']);
  assert.deepEqual(remember(['X-A','x-a',false,'bad name','X-B'],[]),['X-A','X-B']);
});
