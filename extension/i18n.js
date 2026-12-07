/* Canonical English messages stay in state; translate only at presentation boundaries. */
((root)=>{
  const KEY='headerly.locale';
  const zh={
    'Selected scope':'自选范围','JSON / JSON5':'JSON / JSON5',
    'Only the active profile runs. Choose all tabs, the current tab, or selected tabs/groups/windows. Selections are combined and Filters still apply. Empty selection changes no requests.':'仅当前配置生效。可选所有标签页、当前标签页或自选标签页／标签组／窗口。各选中范围取并集，仍受过滤条件限制；空选择不修改请求。',
    'Cookie Append keeps existing cookies and may produce duplicate names. Replace all sends only configured cookies. Browser cookie storage is unchanged.':'Cookie 追加保留原有 Cookie，同名项可能并存；整段替换仅发送配置的 Cookie。不会修改浏览器 Cookie 存储。',
    'Include regex':'包含正则','Exclude regex':'排除正则','Initiator domain':'请求发起方域名',
    'RE2 · ^https?://example[.]com/api/':'RE2 正则 · ^https?://example[.]com/api/',
    'Selected tabs':'自选标签页','Selected tabs…':'自选标签页…','Selection expired':'选择已失效','Select scope':'选择应用范围',
    'Scope type':'范围类型','Tabs':'标签页','Tab groups':'标签组','Windows':'窗口','Window':'窗口',
    'Search scope':'搜索范围','Search':'搜索','Allow tab groups':'允许读取标签组','Unavailable':'已不可用','No open pages':'没有打开的网页','Apply':'应用',
    'Choose tabs, tab groups or windows. Filters still apply.':'选择标签页、标签组或窗口，仍受过滤条件限制。',
    'Selections are combined. No selection means no requests are changed.':'任一选中范围均可生效；未选择时不修改请求。',
    'Tab group access was not granted.':'尚未授权读取标签组。',
    'Allow Headerly to read tab groups so you can choose where these rules apply.':'授权读取浏览器标签组，即可选择让规则在哪些标签组生效。',
    'Waiting for permission…':'等待授权…','No tab groups':'暂无标签组','No matching results':'没有匹配的结果',
    'Paste Headerly, Env or ModHeader JSON. Imported profiles stay paused; tab selections must be rebound.':'粘贴 Headerly、Env 或 ModHeader JSON。导入后保持暂停，标签页范围需要重新选择。',
    'Invalid tab selection.':'标签页选择无效。',
    'Use an ASCII RE2 pattern up to 1024 characters.':'请使用不超过 1024 个 ASCII 字符的 RE2 正则。',
    'URL regex is invalid or too complex. Use RE2 without lookarounds or backreferences.':'URL 正则无效或过于复杂，请使用 RE2，不支持前后查找或反向引用。',
    'Combined URL scope is too complex. Simplify the filters.':'组合后的 URL 范围过于复杂，请简化过滤条件。',
    'Combined URL scope is too complex. Use simple RE2 patterns with anchors only at the ends.':'组合后的 URL 范围过于复杂，请使用简单 RE2，锚点仅放在各分支首尾。',
    'Too many compiled rules. Reduce profiles or filters.':'生成的规则过多，请减少过滤条件。',
    'Could not refresh tab selection. Changes are paused.':'无法更新标签页范围，已暂停修改请求。',
    'Invalid Env profile.':'Env 配置格式无效。',
    'Env profile contains unsupported rules. Remove those rules before importing.':'Env 配置包含不支持的规则，请移除这些规则后再导入。',
    'Unsupported Env redirect type.':'不支持此 Env 重定向类型。',
    'CSP':'CSP','Directive · default-src':'指令，如 default-src',"Sources · 'self' https:":"来源，如 'self' https:",
    'Replaces the complete response CSP policy.':'按这些指令替换完整响应 CSP 策略。',
    'Enter a valid CSP directive name.':'请填写有效的 CSP 指令名。',
    'CSP values must be ASCII, without semicolons or line breaks.':'CSP 值只能包含 ASCII 字符，不能包含分号或换行。',
    'Use either CSP directives or a Content-Security-Policy response header, not both.':'CSP 指令和 Content-Security-Policy 响应头不能同时使用。',
    'Text replacement contains its source and would redirect repeatedly.':'替换内容包含来源字符，会导致重复重定向。',
    'Text':'字符','Regex':'正则','Exact':'精确','Replace literal text':'替换匹配的字符','RE2 with capture groups':'RE2 正则，可引用捕获组',
    'Match the complete URL':'完整 URL 精确匹配','From · RE2 pattern':'来源 · RE2 正则','From · literal text':'来源 · 匹配字符',
    'To · use \\1 for group 1':'目标 · 用 \\1 引用捕获组','To · replacement':'目标 · 替换字符','Remove this parameter':'移除此参数',
    'Cookie mode':'Cookie 模式','Replace all':'整段替换','Keep existing cookies; duplicate names may coexist':'保留原 Cookie；同名项可能并存','Only these cookies are sent':'仅发送下列 Cookie',
    'Invalid redirect match mode.':'重定向匹配方式无效。','Invalid Cookie mode.':'Cookie 模式无效。',
    'Enter an ASCII source and replacement. URL-encode other characters.':'请填写来源和替换内容，非 ASCII 字符请先 URL 编码。',
    'Encode backslashes in text replacements as %5C.':'字符替换中的反斜杠请编码为 %5C。','Redirect targets must use HTTP or HTTPS.':'重定向目标必须使用 HTTP 或 HTTPS。',
    'Invalid capture replacement. Use a backslash and a group number.':'捕获组替换语法无效，请使用反斜杠加组编号。','Replacement refers to a missing capture group.':'替换内容引用了不存在的捕获组。',
    'Redirect regex is invalid or too complex. Use RE2 syntax without lookarounds or backreferences.':'重定向正则无效或过于复杂。请使用 RE2 语法，匹配式不支持前后查找或反向引用。',
    'Invalid URL scope.':'URL 作用范围无效。','URL scope is too complex for redirect rules. Simplify Include URL filters.':'重定向的 URL 作用范围过于复杂，请简化包含 URL 过滤条件。',
    'Open fullscreen workspace':'打开全屏工作台','Workspace':'工作台','Return to page':'返回页面',
    'Source page closed. Reopen the workspace from a web page.':'来源页面已关闭，请从网页重新打开工作台。',
    'Search profiles':'搜索配置','No matching profiles':'没有匹配的配置','Overview':'概览',
    'Configuration overview':'配置概览','Applied changes':'生效变更','Applied filters':'生效过滤条件',
    'Rule distribution':'规则分布','Enabled / configured':'启用 / 已配置','Configuration checks':'配置检查',
    'Disabled rows':'未启用行','Overridden rows':'被覆盖行','Pending edits':'待应用编辑',
    'Previous rules active':'沿用此前规则','Previous valid rules remain active.':'此前有效规则仍在生效。',
    'Configuration counts, not request traffic.':'统计配置数量，不代表请求流量。','Yes':'是','No':'否',
    'Name: Value lines or cURL (-H).':'支持多行 Name: Value 或 cURL（-H）。','Rule sections':'规则分组',
    'Query':'查询参数','Redirect':'重定向','Page domain':'页面域名','Request domain':'请求域名','Exclude domain':'排除请求域名',
    'Use current page domain':'使用当前页面域名','Domain only · example.com':'仅域名，如 example.com',
    'Paste headers':'批量粘贴 Header','Header direction':'Header 类型','Headers to import':'待导入 Header',
    'Overridden by a later row':'已被后面的同名配置覆盖','Duplicate row':'复制此行','Move up':'上移','Move down':'下移',
    'Replaces the entire request Cookie header.':'替换整个请求 Cookie 头，不保留未填写的 Cookie。',
    'Exact source URL (including query)':'源 URL（完整精确地址，含查询参数）','Target URL':'目标 URL',
    'Invalid redirect rules.':'重定向规则无效。','Up to 50 redirect rules.':'最多支持 50 条重定向规则。',
    'Enter a valid query name and value.':'请输入有效的查询参数名称和值。','Query rows support Set or Remove only.':'查询参数仅支持设置或移除。',
    'Redirect source and target must differ.':'重定向源地址和目标地址不能相同。','Redirect cycle detected.':'重定向存在循环，请修改目标地址。',
    'Enter a domain only, without protocol, path or wildcard.':'仅填写域名，不包含协议、路径或通配符。',
    'Enter a complete HTTP or HTTPS URL.':'请输入完整的 HTTP 或 HTTPS 地址。',
    'Use an exact HTTP or HTTPS URL without wildcards, credentials or fragments.':'请使用精确的 HTTP 或 HTTPS 地址，不包含通配符、账号密码或片段。',
    'Page domain filters require Chrome 145 or later.':'页面域名筛选需要 Chrome 145 或更高版本。',
    'Expected Headerly or ModHeader JSON.':'请使用 Headerly 或 ModHeader JSON。',
    'Paste Name: Value lines or a cURL command with -H headers.':'粘贴多行 Name: Value，或包含 -H 的 cURL 命令。',
    'Each header must use Name: Value.':'每条 Header 应为 Name: Value 格式。','Missing header after -H.':'-H 后缺少 Header。',
    'Unsupported imported rules. Export headers only or use Headerly JSON.':'导入数据含不支持的规则，请仅导出 Header 或使用 Headerly JSON。',
    'Regular expression imports are not supported.':'暂不支持导入正则表达式筛选。',
    'Unclosed quote in cURL command.':'cURL 命令中的引号未闭合。',
    'Reload Headerly in chrome://extensions to enable the new rules.':'请在 chrome://extensions 重新加载 Headerly，以启用新规则。',
    'Tab bindings are not exported. Basic ModHeader JSON is supported; unsupported rules are rejected.':'不导出标签页绑定。支持基础 ModHeader JSON；含不支持规则的数据会拒绝导入。',
    'Source URL':'源 URL','Target URL':'目标 URL',
    'Share page & headers':'分享页面与配置','Share link':'分享链接','Copy link':'复制链接','Copied':'已复制',
    'Shared configuration':'分享的配置','Enable & open':'启用并打开',
    'Sensitive headers and cookies are excluded. Check the URL and remaining values before sharing.':'已排除敏感 Header 与 Cookie，请确认 URL 和剩余参数后再分享。',
    'Recipients need a version of Headerly that supports sharing. Links are not encrypted.':'接收方需安装支持分享的 Headerly 版本。链接未经加密。',
    'Switches to a new profile, enabled only for this tab. Your existing profiles are kept.':'切换到新配置，仅在此标签页生效；已有配置会保留。',
    'Invalid share URL.':'分享的目标 URL 无效。','Invalid share link.':'分享链接无效或已损坏。',
    'Unsupported share link version.':'暂不支持此分享链接版本，请更新 Headerly。',
    'No shareable headers.':'没有可分享的 Header。请启用至少一条非敏感 Header。',
    'Sensitive headers cannot be shared.':'分享链接不支持敏感 Header。',
    'Share link exceeds 8 KB. Reduce headers or use JSON export.':'分享链接超过 8 KB，请减少 Header 或使用 JSON 导出。',
    'Share URL does not match its destination.':'分享链接与目标地址不匹配。',
    'Open the share preview again.':'请重新打开分享预览。','Share preview expired. Open the link again.':'分享预览已过期，请重新打开链接。',
    'Open the Headerly popup to share.':'请从 Headerly 弹窗发起分享。','Install Headerly to share this page.':'请安装 Headerly 后分享当前页面。',
    'Could not copy. Select the link and copy it manually.':'复制失败，请选中链接后手动复制。',
    'Could not open shared page. Previous configuration restored.':'无法打开分享的页面，已恢复原有配置。',
    'Request':'请求','Response':'响应','Cookie':'Cookie','Filters':'过滤器','Expand':'展开','Collapse':'收起',
    'Request header':'请求头','Response header':'响应头','Filter':'过滤器',
    'Name':'名称','Value':'值','Not required':'无需填写','Note':'备注','Note (optional)':'备注（选填）',
    'Set':'设置','Append':'追加','Remove':'移除','append':'追加','remove':'移除',
    'Add or replace':'添加或覆盖原值','Append where supported':'在原值后追加，部分 Header 支持','Remove this header':'移除这个 Header',
    'Add':'添加','Add items':'添加项目','Add request':'添加请求','Add response':'添加响应','Add cookie':'添加 Cookie',
    'Add request header':'添加请求头','Add response header':'添加响应头','Add filter':'添加过滤器',
    'Include URL':'包含 URL','Exclude URL':'排除 URL','Method':'请求方法','Resource':'资源类型',
    '* matches any characters · *://example.com/*':'* 匹配任意字符，如 *://example.com/*',
    'All sites':'所有网站','All tabs':'所有标签页','Tab scope':'标签页范围','Add rule':'添加规则','Current tab only':'仅当前标签页','Remove tab restriction':'取消标签页限制','Limit to current tab':'限制到当前标签页',
    'Applies to':'应用范围',
    'Apply to requests matching Filters in every tab.':'应用于所有标签页中符合 Filters 筛选条件的请求。',
    'Apply to matching requests in this tab. Stays bound when you switch tabs.':'仅应用于此标签页中符合筛选的请求，切换标签页不会跟随。',
    'Page':'页面','Subframe':'子框架','Image':'图片','Script':'脚本','Stylesheet':'样式表','Font':'字体','Media':'媒体','Other':'其他',
    'Object':'对象','Ping':'跟踪请求','CSP report':'CSP 报告','Web bundle':'网页资源包',
    'Hide value':'隐藏值','Show value':'显示值','Edit note':'编辑备注','Edit operation & note':'编辑操作与备注','Delete row':'删除此行',
    'Close row actions':'关闭行操作','Delete filter':'删除过滤器','Recent':'最近使用','Recent header names':'最近使用的请求头名称',
    'Profiles':'配置列表','New profile':'新建配置','Profile settings':'配置设置','Profile actions':'配置操作','Profile name':'配置名称',
    'Default':'默认配置','Profile':'配置',' copy':' 副本','Rename…':'重命名…','Duplicate profile':'复制配置','Delete profile…':'删除配置…',
    'Rename profile':'重命名配置','Delete profile?':'删除配置？','Reset all profiles?':'重置所有配置？',
    'Used to identify this profile. Header rules stay unchanged.':'用于识别当前配置，不影响已设置的规则。',
    'Switches to another profile. Deleting the last profile creates an empty default.':'删除后切换到其他配置；删除最后一份配置后将创建空白默认配置。',
    'Removes all profiles and rules, then creates an empty default.':'移除所有配置和规则，并创建空白默认配置。',
    'Cancel':'取消','Save name':'保存名称','Reset':'重置','Delete':'删除','Close':'关闭','Close notification':'关闭通知','Notifications':'通知',
    'More actions':'更多操作','Import, export & help':'导入、导出与帮助','Export profile…':'导出配置…','Import profiles…':'导入配置…',
    'Help':'帮助','Reset all profiles':'重置所有配置','Back to editor':'返回编辑器','Back':'返回','Import profiles':'导入配置','Export profile':'导出配置',
    'Paste Headerly JSON. Imported profiles stay paused until you enable them.':'粘贴 Headerly JSON。导入的配置默认暂停，启用后才会生效。',
    'Sensitive values are removed and their rows disabled. Select the JSON to copy a backup.':'敏感值已移除，对应行已停用。选择 JSON 后可复制备份。',
    'JSON · Headerly schema 4':'JSON · Headerly 格式 4','Profile JSON':'配置 JSON',
    'Tab bindings are not exported. ModHeader JSON is not supported.':'不导出标签页绑定，暂不支持 ModHeader JSON。',
    'Select JSON':'选择 JSON','Import and pause':'导入并暂停','Selected. Press Ctrl / Cmd + C to copy.':'已选中，按 Ctrl / Cmd + C 复制。','Imported. All changes are paused.':'已导入，所有修改已暂停。',
    'Loading…':'正在加载…','Updating':'正在更新','Enabled':'已启用','Paused':'已暂停','Resume all changes':'恢复所有修改','Pause all changes':'暂停所有修改',
    'Applying…':'正在应用…','Editing · press Enter to apply':'正在编辑，按 Enter 应用','Not applied · previous rules retained':'未应用，已保留之前的规则','Paused · edits are still saved':'已暂停，编辑仍会保存',
    'Language':'语言','Follow browser':'跟随浏览器',
    'Theme':'主题','Light':'亮色','Dark':'深色','Could not save theme preference.':'无法保存主题偏好。',
    'Opening mode':'打开方式','Browser popup':'原生 Popup','Page overlay':'页面浮层','Close panel':'关闭面板',
    'Invalid opening mode.':'无效的打开方式。','Could not save opening mode.':'无法保存打开方式。',
    'This panel has expired. Reopen Headerly.':'此面板已失效，请重新打开 Headerly。',
    'Editing':'编辑','Selection and scope':'选择与范围','Row actions':'行操作','Storage and privacy':'存储与隐私','Web preview':'网页预览','Network scope':'网络范围',
    'Enter a name and value, then press Enter or leave the row. Changes affect new requests; refresh existing pages manually.':'填写名称和值，按 Enter 或离开该行后应用。修改仅影响后续请求，已有页面请手动刷新。',
    'Section checkboxes select all rows and show mixed selection. Current tab binds to the active page and pauses when it closes. Include rules match any; exclusions take priority.':'分区勾选框支持全选和半选。当前标签页关闭后自动暂停。包含条件满足任一项即可，排除条件优先。',
    'Enabled Cookie rows replace the entire Cookie request header for matching requests. They do not change the browser cookie store. To retain an existing cookie in those requests, include it as a row.':'已启用的 Cookie 行会替换命中请求的整条 Cookie 请求头，不修改浏览器 Cookie 存储。需要保留的 Cookie 请一并填写。',
    'Set, append or remove a header. Empty values are valid. Unsupported append operations keep the last valid configuration.':'支持设置、追加或移除请求头。允许空值；不支持的追加操作会保留最后有效配置。',
    'Profiles stay on this device. Authorization, Cookie, and values with Token / API Key / Secret in their names last only for this browser session. Restarting clears those values and disables their rows. No configuration or request data is uploaded.':'配置仅保存在本机。Authorization、Cookie，以及名称包含 Token / API Key / Secret 的值仅保留在当前浏览器会话，重启后清空并停用。不上传配置或请求数据。',
    'This preview simulates interactions. Install the extension to modify real requests.':'此预览仅模拟交互。安装扩展后才能修改真实请求。',
    'Supports HTTP and HTTPS, except protected pages. Cached and service-worker responses may bypass the network. Filters match request URLs, not the address bar.':'支持 HTTP 和 HTTPS，受保护页面除外。缓存和 Service Worker 响应可能不经过网络层。过滤器匹配请求 URL，而非地址栏。',
    'Up to 20 profiles are supported.':'最多支持 20 份配置。','Up to 20 profiles.':'最多支持 20 份配置。','Up to 20 profiles':'最多支持 20 份配置。',
    'Profile data is too large.':'配置数据过大。','Duplicate or empty profile ID.':'配置 ID 重复或为空。','Up to 100 rows per section.':'每个分区最多支持 100 行。',
    'Duplicate or empty row ID.':'行 ID 重复或为空。','Invalid header operation.':'无效的请求头操作。','Up to 50 filters per profile.':'每份配置最多支持 50 条过滤条件。',
    'Invalid filter type.':'无效的过滤类型。','Duplicate or empty filter ID.':'过滤器 ID 重复或为空。','Active profile does not exist.':'当前配置不存在。',
    'Use a full URL starting with http://, https:// or *://. Wildcards are supported; encode international domains as Punycode.':'请填写以 http://、https:// 或 *:// 开头的完整 URL。支持通配符；国际化域名请使用 Punycode。',
    'Enter a valid cookie name. Changes were not applied.':'请输入有效的 Cookie 名称，修改尚未应用。',
    'Cookie values must be URL-encoded when they contain spaces, quotes, commas, semicolons, backslashes or non-ASCII text.':'Cookie 值包含空格、引号、逗号、分号、反斜杠或非 ASCII 文本时，请先进行 URL 编码。',
    'Cookie rows support Set only.':'Cookie 行仅支持设置操作。','Duplicate cookie name. Disable one of the rows.':'Cookie 名称重复，请停用其中一行。',
    'Select Current tab to bind a page again.':'请选择“仅当前标签页”重新绑定页面。',
    'Enter a valid header name. Changes were not applied.':'请输入有效的请求头名称，修改尚未应用。',
    'Header values must not contain line breaks, control characters or unencoded non-Latin-1 text.':'Header 值不能包含换行、控制字符或未经编码的非 Latin-1 文本（如中文），请先编码。',
    'Duplicate header in this section. Disable one of the rows.':'此分区的请求头名称重复，请停用其中一行。',
    'Use either Cookie rows or a Cookie request header, not both.':'Cookie 分区与请求区的 Cookie 头不能同时启用，请保留一种方式。',
    'Unsupported HTTP method.':'不支持此 HTTP 方法。','Unsupported resource type.':'不支持此资源类型。',
    'URL filter is too complex. Use fewer wildcards or filters.':'URL 过滤条件过于复杂，请减少通配符或过滤条件。',
    'Tab binding expired. Select a tab again.':'标签页绑定已失效，请重新选择标签页。',
    'Profile changed in another window. Reopen the popup.':'配置已在其他窗口更新，请重新打开弹窗。',
    'Bound tab closed. Rebind a tab and resume.':'绑定的标签页已关闭，请重新绑定后恢复。',
    'Unknown action.':'未知操作。','Could not load profiles.':'无法加载配置。','Profile changed. Reopen the popup before editing.':'配置已更新，请重新打开弹窗后编辑。',
    'Could not save header history.':'无法保存请求头历史。','Could not save changes. Try again.':'无法保存修改，请重试。',
    'Reload Headerly in chrome://extensions to enable Cookie editing.':'请在 chrome://extensions 重新加载 Headerly，以启用 Cookie 编辑。',
    'Open an HTTP or HTTPS page first.':'请先打开 HTTP 或 HTTPS 页面。','Import exceeds 150 KB.':'导入内容超过 150 KB。','Expected Headerly schemaVersion 4.':'请使用 Headerly schemaVersion 4 格式。',
    'Import would exceed 20 profiles.':'导入后将超过 20 份配置。','Incomplete profile structure.':'配置结构不完整。','Enter a profile name.':'请输入配置名称。',
    'Invalid JSON. Check the syntax and try again.':'JSON 格式错误，请检查语法后重试。','Could not save language preference.':'无法保存语言偏好。',
    'Profile ID':'配置 ID','Row ID':'行 ID','Header name':'请求头名称','Header value':'请求头值','Filter ID':'过滤器 ID','Filter value':'过滤条件值',
  };
  const detect=value=>/^zh(?:-|$)/i.test(value||'')?'zh':'en';
  function translate(text,locale){
    if(locale!=='zh')return text.replace(/^(\d+) filters$/,(_,n)=>`${n} ${n==='1'?'filter':'filters'}`);
    if(Object.prototype.hasOwnProperty.call(zh,text))return zh[text];
    let m;
    if((m=text.match(/^(\d+) (filters?|changes applied|changes)$/)))return m[2].startsWith('filter')?`${m[1]} 条过滤条件`:`${m[1]} 项修改${m[2]==='changes applied'?'已应用':''}`;
    if((m=text.match(/^Current tab only · (\d+) filters?$/)))return `仅当前标签页 · ${m[1]} 条过滤条件`;
    if((m=text.match(/^(Request header|Response header|Cookie|Filter|Query|Redirect|CSP) (\d+)(?: (name|value|actions|operation|note|content|from|to|match mode))?$/)))return `${translate(m[1],locale)} ${m[2]}${m[3]?' '+({name:'名称',value:'值',actions:'操作',operation:'操作类型',note:'备注',content:'内容',from:'源地址',to:'目标地址','match mode':'匹配方式'}[m[3]]):''}`;
    if((m=text.match(/^(Enable|Delete|Show|Hide|Select all) (.+)$/)))return ({Enable:'启用',Delete:'删除',Show:'显示',Hide:'隐藏','Select all':'全选'}[m[1]])+' '+translate(m[2],locale);
    if((m=text.match(/^Switch profile: (.*)$/)))return `切换配置：${m[1]}`;
    if((m=text.match(/^Profile (\d+)$/)))return `配置 ${m[1]}`;
    return text;
  }
  const prefixes={
    'Could not restore profiles. Paused: ':'无法恢复配置，已暂停：',
    'Could not apply changes. Previous rules retained: ':'无法应用修改，已保留之前的规则：',
    'Could not save header history: ':'无法保存请求头历史：',
    'Could not save changes: ':'无法保存修改：',
  };
  // Older workers and persisted profiles can still supply localized errors.
  const legacyErrors={
    '配置内容过大。':'Profile data is too large.',
    '每个分区最多 100 行。':'Up to 100 rows per section.',
    'Header 操作不正确。':'Invalid header operation.',
    '每份配置最多 50 条过滤条件。':'Up to 50 filters per profile.',
    '过滤条件类型不正确。':'Invalid filter type.',
    'URL 请使用 http://、https:// 或 *:// 开头的完整地址，支持 *；中文域名请使用 Punycode。':'Use a full URL starting with http://, https:// or *://. Wildcards are supported; encode international domains as Punycode.',
    '请点击“当前标签页”重新绑定一个网页。':'Select Current tab to bind a page again.',
    '请输入合法 Header 名称；当前更改未应用。':'Enter a valid header name. Changes were not applied.',
    'Header 值不能包含换行、控制字符或未编码的中文；请先编码。':'Header values must not contain line breaks, control characters or unencoded non-Latin-1 text.',
    '同一分区存在重复 Header，请取消其中一行。':'Duplicate header in this section. Disable one of the rows.',
    '请求方法不支持。':'Unsupported HTTP method.',
    '资源类型不支持。':'Unsupported resource type.',
  };
  const canonicalChinese=Object.fromEntries(Object.entries(zh).map(([en,cn])=>[cn,en]));
  function errorMessage(text,locale){
    if(!text)return '';
    for(const [en,cn] of Object.entries(prefixes))for(const prefix of [en,cn])if(text.startsWith(prefix))return (locale==='zh'?cn:en)+errorMessage(text.slice(prefix.length),locale);
    text=legacyErrors[text]||canonicalChinese[text]||text;
    let legacy;
    if((legacy=text.match(/^(.*) 不支持追加，请使用(?:“设置\s*\/\s*覆盖”|设置操作)。$/)))text=`${legacy[1]} does not support append. Use Set instead.`;
    if((legacy=text.match(/^(.*?)(?:格式不正确或过长|无效或过长)。$/)))text=`${canonicalChinese[legacy[1]]||legacy[1]} is invalid or too long.`;
    if(locale!=='zh')return text;
    if(zh[text])return zh[text];
    let m;
    if((m=text.match(/^(.*) does not support append\. Use Set instead\.$/)))return `${m[1]} 不支持追加，请使用设置操作。`;
    if((m=text.match(/^(.*) is invalid or too long\.$/)))return `${translate(m[1],locale)}无效或过长。`;
    if(/JSON|Unexpected token|Unexpected end/.test(text))return zh['Invalid JSON. Check the syntax and try again.'];
    if(/No tab with id|Invalid tab ID|tab was closed/i.test(text))return '标签页已关闭或失效，请重新绑定。';
    if(/Extension context invalidated|Receiving end does not exist|message port closed/i.test(text))return '扩展连接已失效，请重新加载扩展并打开弹窗。';
    if(/quota|QUOTA|MAX_.*RULE/i.test(text))return '浏览器存储或规则数量已达上限，请减少配置后重试。';
    if(/[\u3400-\u9fff]/.test(text))return text;
    return '操作失败，请重试；若仍失败，请重新加载扩展。';
  }
  root.HeaderlyI18n={KEY,detect,translate,errorMessage,zh};
  if(typeof module!=='undefined')module.exports=root.HeaderlyI18n;
})(globalThis);
