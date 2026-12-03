const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const I=require('../extension/i18n.js');
test('language detection, counts and accessible row labels',()=>{
  for(const tag of ['zh','zh-CN','zh-TW','zh-Hans'])assert.equal(I.detect(tag),'zh');
  for(const tag of ['en-US','ja','de',''])assert.equal(I.detect(tag),'en');
  assert.equal(I.translate('1 filters','en'),'1 filter');assert.equal(I.translate('2 filters','en'),'2 filters');
  assert.equal(I.translate('Current tab only · 2 filters','zh'),'仅当前标签页 · 2 条过滤条件');
  assert.equal(I.translate('Enable Request header 2','zh'),'启用 请求头 2');
  assert.equal(I.translate('Filter 2 content','zh'),'过滤器 2 内容');
  assert.equal(I.translate('Switch profile: API Staging','zh'),'切换配置：API Staging');
});
test('all literal application errors have Chinese translations; dynamic and platform errors have fallbacks',()=>{
  for(const file of ['extension/core.js','extension/url-guard.js','extension/engine.js','extension/importers.js','src/lib/store.ts','src/App.tsx','src/lib/i18n.ts']){
    const source=fs.readFileSync(file,'utf8');
    for(const match of source.matchAll(/throw Error\('([^']+)'\)/g))assert(I.zh[match[1]],`${file}: ${match[1]}`);
  }
  assert.equal(I.errorMessage('X-Debug does not support append. Use Set instead.','zh'),'X-Debug 不支持追加，请使用设置操作。');
  assert.equal(I.errorMessage('Profile ID is invalid or too long.','zh'),'配置 ID无效或过长。');
  assert.equal(I.errorMessage('Could not save header history: 未知操作。','en'),'Could not save header history: Unknown action.');
  assert.equal(I.errorMessage('Could not apply changes. Previous rules retained: No tab with id: 999','zh'),'无法应用修改，已保留之前的规则：标签页已关闭或失效，请重新绑定。');
  assert(!/[a-z]/i.test(I.errorMessage('Could not save changes: Unexpected platform failure','zh')));
});
test('legacy Chinese worker and persisted errors follow the selected language',()=>{
  const old='x-tt-env 不支持追加，请使用“设置 / 覆盖”。';
  assert.equal(I.errorMessage(old,'en'),'x-tt-env does not support append. Use Set instead.');
  assert.equal(I.errorMessage(old,'zh'),'x-tt-env 不支持追加，请使用设置操作。');
  assert.equal(I.errorMessage('X-Debug 不支持追加，请使用设置操作。','en'),'X-Debug does not support append. Use Set instead.');
  assert.equal(I.errorMessage('无法应用修改，已保留之前的规则：'+old,'en'),'Could not apply changes. Previous rules retained: x-tt-env does not support append. Use Set instead.');
  assert.equal(I.errorMessage('Header 值不能包含换行、控制字符或未编码的中文；请先编码。','en'),'Header values must not contain line breaks, control characters or unencoded non-Latin-1 text.');
  assert.equal(I.errorMessage('请输入有效的请求头名称，修改尚未应用。','en'),'Enter a valid header name. Changes were not applied.');
  assert.equal(I.errorMessage('配置 ID格式不正确或过长。','en'),'Profile ID is invalid or too long.');
});
