# Headerly 实现与验证记录

[返回中文介绍](../README.zh-CN.md) · [English](../README.md)

本文保留开发期间的实现细节与验证记录。版本相关记录不代表当前商店状态，也不代表每次构建都重新执行了全部测试。安装与发布入口以 README 和 GitHub Releases 为准；以下路径均相对于仓库根目录。

Nothing 风格的浏览器 Header 编辑器，用 KV 直接修改请求头与响应头，支持原生 Popup 和页面浮层。

`outputs/extension/` 是已构建、可直接加载的 Manifest V3 扩展。当前开发版本 1.9.1 使用 React + shadcn/ui + Radix + Tailwind，全部代码随扩展打包，不依赖远程脚本。`outputs/index.html` 是隔离的网页预览，不修改网络。

## 1.9.1 工作台与规则能力

- 右上角展开图标打开独立标签页工作台；直接进入编辑器。编辑器提供可搜索的配置列表和分组跳转，保留原组件尺寸，小窗口自动重排。打开工作台会保存当前编辑；当前页范围、Query 初始范围和分享继续引用来源标签页，不会误绑定扩展页面。
- 批量粘贴支持 `Name: Value` 多行和 cURL `-H` / `--header`，只解析数据，不执行命令；紧凑标题与横排操作按钮。Header 同名不区分大小写，最后启用的行生效。
- Query 支持设置/移除参数、备注、复制、排序。首次添加且没有标签页/站点范围时，自动加入来源页面 origin 的 Include URL；这是整份配置的范围，也会限制该配置的其他规则。
- Redirect 行内选择字符替换、RE2 正则或完整 URL 精确匹配。字符模式替换首个匹配段并保留其余内容；正则替换值用 `\1`–`\9` 引用捕获组。旧配置保持精确匹配。URL、方法、资源、域名、标签页范围仍然生效；复杂范围或 Chrome 拒绝的正则保留之前规则，不扩大范围。精确规则环路和明显的字符自重复会被拒绝；任意正则组合的环路不保证能提前判断。
- Cookie 新建默认追加，保留浏览器发送的其他 Cookie；可以切换为整段替换。追加可能产生同名 Cookie，服务器如何取值取决于其解析方式，不承诺按名字覆盖；已有配置保持整段替换。
- CSP 独立按指令和值编辑，按行合成一条 `Content-Security-Policy` 响应头，**替换整条策略**；同名指令最后启用的行生效。不能与原始 CSP 响应头规则同时使用。分享时按合成后的响应头传递。
- 过滤条件新增页面域名、请求域名、排除请求域名。页面域名基于顶层页面，需要 Chrome 145+；其他规则继续兼容既有最低版本。同类包含条件取并集，不同类型同时满足，排除优先。
- 原生 JSON 导入/导出保留新增规则；支持 ModHeader 常见请求头、响应头及 URL 通配符配置。无法识别的作用范围明确拒绝，不静默丢弃。含字符/正则重定向的分享使用 v3，旧版本会拒绝，不会误用为精确重定向。

### Env 公共能力补齐

- **保持单配置执行**：只有当前配置生效，不支持多配置叠加。Env 的 `alwaysEnabled` 导入后成为普通独立配置。
- Filters 增加包含正则、排除正则和请求发起方域名。正则使用 RE2，输入框给出示例；同类取并集，URL 通配符与正则包含条件同时满足，排除条件优先。请求发起方域名与顶层页面域名是两个不同条件。
- Applies to 保留所有标签页、当前标签页，新增自选标签页／标签组／窗口。三类选择取并集，再与 Filters 相交。空选择不修改任何请求；标签组成员和窗口成员变动时重编译会话规则，无逐请求 JavaScript。
- 标签组名称访问仅在点击授权按钮时申请可选 `tabGroups` 权限；标签页／窗口选择无需此权限。浏览器重启、导入或导出后重新选择范围，不复用失效的浏览器 ID。动态成员调整是异步的，新增或移动标签页的首个请求可能早于规则更新；更新完成后重新请求或刷新页面。
- 支持 Env 3.4.12 的 `{version:1,name:'env',value:[...]}` JSON / JSON5 导出：请求头、响应头、Cookie、CSP、Query、精确／正则重定向及公共过滤条件。导入后整体暂停，原配置保留。启用的未知规则明确拒绝；内部环境接入和 Mock 不支持。
- 含新增过滤条件的分享使用 v4；接收方仍需预览确认，并只绑定接收标签页，不传播原标签组／窗口 ID。
- Env 默认不区分 URL 大小写，导入时用 `(?i)` 保留该语义；Env 精确重定向转成带首尾锚点的正则。Headerly 手动创建的规则仍按原有大小写规则匹配。
- 正则由 Chrome 校验；正则范围与重定向组合时使用有状态数上限的自动机求交，编译结果最多缓存 8 项。编译器在后台注册但按需初始化，不进入 Popup 主包；过于复杂或不能可靠组合的表达式会保留此前规则并提示简化。

没有宣称全量兼容 Env 配置。开发版更新后需在扩展管理页重新加载后台，再打开面板使用新规则。本地构建不等于商店发布。

## 分享当前页面与配置（1.7.0）

点击配置标题旁的分享图标，复制包含当前 URL 与已启用 Request / Response 参数、过滤条件的链接。双方都需要支持分享的 Headerly 1.7.0 或更新版本。接收方打开链接后进入插件内预览，确认 URL、参数和过滤条件，点击“启用并打开”：新建并切换到独立配置，绑定接收标签页，规则成功安装后才跳转到原始 URL（包括 query 和原始 hash）。原有配置保留，但不再是当前生效配置；关闭绑定标签页后暂停修改。

链接格式为 `https://target/path?query#__headerly_share=<base64url JSON>`，有独立版本号、8 KB 上限与目标地址一致性校验。只接受 HTTP/HTTPS，不允许 URL 内嵌用户名密码。畸形或未知版本链接不启用任何规则。识别通过已有 host 权限和 tabs.onUpdated 完成，不新增权限、内容脚本或分享服务器。

分享不含停用行、备注、Cookie 或名称匹配 Authorization / Token / API Key / Secret 的 Header；仅含敏感行时不生成链接。自定义名称中的秘密、URL query 中的凭证无法可靠识别，分享前需检查。Base64url 是编码而非加密，持有链接者可读取配置。浏览器历史、聊天工具及目标页面脚本可能读取完整链接；hash 不作为 HTTP 请求参数发送，但目标站点在插件切换到预览前可能已收到一次普通请求，不能视为导航拦截器。未安装或旧版本插件不会解析标记。

预览数据只保存在浏览器 session storage，30 分钟后失效，确认、取消或关闭标签页时清理；不上传到开发者服务。`npm run test:share` 验证真实扩展链路与 HTTP 请求。商店审核与本地构建、GitHub Release 分别管理。

Popup 固定为 560 × 480 px，采用 Nothing 点阵字标与紧凑的 shadcn/ui 组件。默认英文、暗色；暗色使用深灰、白色主色及小面积橙色配置标识，亮色使用黑白灰。更多操作菜单支持切换语言和主题，选择会在本机保存。分组标题统一使用系统无衬线字体，12px 半粗体；英文采用自然大小写。左右容器等高、圆角一致，中间间距 2px，无虚线和尖角缺口。输入框高 28px，聚焦无新增边框或外圈。分组可折叠、内容缩进；Filters 带圆角树形连接线。添加入口使用加号，底部不设固定操作栏。

## 安装

### 打开方式

在「更多操作 → Opening mode / 打开方式」选择 Browser popup / 原生 Popup 或 Page overlay / 页面浮层，偏好保存在本机。1.8.0 默认使用页面浮层，保留已有用户主动选择的打开方式。切换后下次点击工具栏图标使用所选方式，两种界面共用配置、主题、语言和历史记录。

页面浮层距网页右侧最多 220px、顶部 12px，最大 560 × 480 px；窄窗口下自动缩小右侧间距和面板尺寸，保留至少 12px 的左右边距。可通过右上角关闭、Escape、点击页面其他位置或再次点击插件图标收起。Chrome 不提供工具栏图标坐标，因此不能精确跟随任意图标位置。浏览器内置页、商店页、权限不足或 CSP 阻止嵌入时回退原生 Popup；Chrome 120–126 可能需要再点一次工具栏图标。

浮层使用独立扩展源 iframe、closed Shadow DOM 和非模态 top-layer 容器，不修改页面样式、不占页面布局、不锁页面滚动。页面 CSS 不能进入编辑器，编辑器的 CSS 和 Radix portal 留在 iframe 内；配置只通过扩展消息传递，页面没有配置读写桥接。每次打开生成随机会话标识并绑定标签页和文档，拒绝页面伪造 iframe 打开编辑器。页面拥有自身 DOM，恶意脚本仍可移除宿主节点，不能保证在主动破坏 DOM 的页面上永久显示。

这次更新增加了按需注入使用的 scripting 权限，加载已有开发版时需在扩展管理页重新加载。

浮层进入使用 180ms 的淡入、轻微下移和缩放，退出使用 120ms 的淡出收起；尊重系统“减少动态效果”。切换标签页、页面隐藏或浏览器窗口失焦时自动收起，切回后不自动重开，关闭前等待编辑保存。二级菜单使用 11px 字号、24px 行高。

### 加载开发版

1. Chrome 打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 打开开发者模式，点击“加载已解压的扩展程序”。
3. 选择 `outputs/extension` 文件夹。
4. 固定 Headerly 图标。打开任意 HTTP / HTTPS 网页，点击图标，填写名称和值后按 Enter。

Release 安装包解压后选择直接包含 `manifest.json` 的文件夹。源码构建使用 `outputs/extension`。更新时在扩展管理页点击重新加载；更新会清除当前会话中的敏感值。

## 已实现

- 中英文界面、工具提示、通知、校验错误和后台错误；保留用户填写内容。语言偏好独立存储、跨弹窗同步，浏览器重启后保留。中英文分组标题使用清晰的系统无衬线字体（macOS 为 SF Pro，Windows 为 Segoe UI）。Popup 使用 Headerly 点阵字标，工具栏保留原有 H 图标。

- 添加 → Cookie：按名称 / 值填写多行，合并为一条 Cookie 请求头，可追加或整段替换，不写入浏览器 Cookie 存储。同名 Cookie 区分大小写，空值有效；不能与请求区的 Cookie Header 同时启用。Cookie 值全部按敏感值处理；名称不混入 Header 历史。

- 请求头和响应头 Set / Append / Remove；行开关、分区全选 / 半选、全局开关。
- 名称自定义下拉：输入筛选、鼠标与方向键选择；名称失焦、按 Enter 或选择历史项时记录，最多 6 个，LRU 淘汰，大小写不敏感去重。请求头和响应头共用本机历史，浏览器重启后保留；只存名称，不存 Header 值。
- 兼容更新后仍驻留的旧后台：缺少历史记录接口时，使用本机历史键和跨 Popup 写锁保存最近名称，不修改配置或网络规则。
- 名称输入框无下拉箭头；仅有匹配历史时显示候选列表，无历史或无匹配时不弹出空状态。
- 配置新建、切换、重命名、复制、删除；行右侧直接删除，不弹出通知。
- 配置在左侧票根栏内直接切换；当前配置管理菜单提供重命名、复制和删除。超过可视高度时配置列表独立滚动。
- 点击侧栏配置后，Delete / Backspace 可直接删除选中的配置，不确认、不通知；自动选中并聚焦相邻配置，同时暂停规则。保留最后一份配置，长按不连续触发；输入框和宿主页面快捷键不受影响。
- 包含 / 排除 URL（`*` 通配符）、请求方法、资源类型、真实标签页绑定。
- 自动保存草稿；离开整行或 Enter 后提交；错误保留最后有效配置。
- Headerly JSON 导入导出；导入后暂停；敏感值从导出中移除。
- 普通配置本地持久化，敏感值仅保存于浏览器会话；关闭绑定标签页自动暂停。
- 工具栏徽标显示当前修改数量或暂停状态。

## 权限与数据

`storage` 保存本机配置；`declarativeNetRequestWithHostAccess` 执行修改；HTTP / HTTPS 主机权限支持默认全站修改和跨域请求。`scripting` 仅在选择页面浮层并点击图标时注入容器脚本，运行于隔离世界，没有常驻全站内容脚本。可选 `tabGroups` 只用于用户主动选择标签组时读取名称。没有远程脚本、分析上报或云同步。

Authorization、Cookie、名字含 Token / API Key / Secret 的 Header 值不会写入本地持久存储；这些名称的行在浏览器重启后清空并停用。其他自定义名称不会自动识别为敏感字段。会话规则同样只驻留当前浏览器会话。

## 验证

```sh
npm ci
npx playwright install chromium
npm run check
npm run build
npm test
npm run test:e2e
npm run test:cookie
npm run test:i18n
npm run test:components
npm run test:history
npm run test:history-compat
npm run test:popup
npm run test:opening
npm run test:stages
npm run test:capabilities
npm run test:workspace
npm run test:env
npm run package
```

61 项单元测试覆盖编译、持久化、Env／ModHeader 导入、分享、国际化、作用范围和失败恢复。基础套件包含 18 项真实浏览器检查，另有阶段能力、工作台、Cookie、页面浮层专项回归。测试使用 Chromium 145.0.7632.6 加载真实 MV3 扩展，通过本地 HTTP 服务核对请求及响应；使用独立临时浏览器资料，结束后删除，不访问个人浏览器资料。

`test:capabilities` 覆盖真实字符/正则重定向及范围、非法正则回退、Query 自动范围、CSP 响应、v3 分享和双语主题，并记录打开/应用耗时到 `work/capabilities/result.json`。`test:env` 验证真实正则过滤、重定向捕获组、标签页／标签组／窗口范围、空选择和关闭清理、单配置执行、JSON5 导入、双语主题及 100 行配置，结果写入 `work/env-parity-verification.json`。引擎缓存正则验证与 URL 范围编译；相同规则跳过 DNR 重装。无逐请求 JavaScript 拦截。耗时来自本机测试，包含浏览器启动的冷测不能当作插件独立启动时间。

Cookie 端到端检查覆盖真实 HTTP 回显、多行合并、原有 Cookie 替换与恢复、浏览器 Cookie 存储不变、URL / 方法 / 资源 / 标签页过滤、停用与删除、配置切换、导出脱敏与重启清空。

组件检查额外覆盖菜单键盘焦点恢复、Select 切换及 Escape、Dialog 焦点锁定、嵌套菜单和下拉列表在 Popup 内避让、按钮尺寸与页面溢出。`node scripts/screenshots.cjs` 可重新生成真实加载扩展的截图。

打开方式检查覆盖切换与持久化、强全局 CSS 隔离、页面布局保持、真实请求编辑、各关闭方式、伪造 iframe 拒绝、小窗口适配、导航清理和受限页面回退。

## 结构

| 文件 | 职责 |
| --- | --- |
| `src/App.tsx` | React Popup 与交互，直接使用 shadcn/ui 组件 |
| `src/components/ui/` | 官方 shadcn/ui 组件源码，来源和改动见 THIRD_PARTY_NOTICES.md |
| `src/lib/store.ts` | 状态、草稿与后台消息队列；网页预览隔离模拟 |
| `src/components/header-name-input.tsx` | 自定义名称 combobox，Radix Popover 定位与全局主题 |
| `src/components/profile-rail.tsx` | 左侧配置侧栏，直接切换、键盘导航与滚动 |
| `outputs/extension/history.js` | 最多 6 项的名称 LRU；后台串行持久化，预览使用同一逻辑 |
| `src/styles.css` | Nothing 主题变量与 Popup 布局 |
| `outputs/extension/ui.js` / `ui.css` | Vite 构建产物；修改源码后执行 npm run build |
| `outputs/extension/core.js` | 状态校验、URL 编译、DNR 规则生成、持久化脱敏 |
| `outputs/extension/engine.js` | 唯一状态写入者、原子更新规则、版本冲突检测、失败恢复 |
| `outputs/extension/background.js` | MV3 生命周期和标签页事件 |
| `tests/extension.e2e.cjs` | 真实请求 / 响应与浏览器重启检查 |
| `tests/components.e2e.cjs` | 组件交互、焦点与 Popup 边界检查 |
| `tests/history.e2e.cjs` | LRU 淘汰与提升、筛选与选择、响应头共享、浏览器重启持久化 |
| `tests/popup.e2e.cjs` | 分区全选／半选、旧分区状态兼容、配置侧栏与 20 份配置滚动 |

## 当前边界

- Chrome / Edge Manifest V3，最低声明 Chrome 120；实际自动化验证为 Chromium 145，未单独执行 Edge 测试，未做 Firefox / Safari 适配。
- 只修改到达网络层的后续 HTTP / HTTPS 请求。内部页面、商店等受保护页面以及缓存 / 页面 Service Worker 直接返回的响应可能不经过该层。
- 浏览器启动时由后台重建会话规则，初始化完成后恢复普通配置；未完成的草稿不会自动当作有效规则。
- 请求头 Append 受 Chrome 白名单限制；不支持的项会明确报错。不会承诺绕过浏览器对特定 Header 的限制。
- URL 域名转小写匹配，路径大小写敏感；中文域名使用 Punycode，中文路径需 URL 编码。URL 不带路径时匹配根路径 `/`，匹配全站请使用 `/*`。
- 20 份配置；每个请求 / 响应 / Cookie 分区 100 行；每份配置 50 条过滤条件；导入文本 150 KB。过于复杂的正则由浏览器拒绝，保持旧配置。
- 本地构建与商店审核分别管理；支持上述 Env／ModHeader 导入子集，不支持内部环境接入、Mock、多配置叠加、云同步或变量模板。

平台依据：[Chrome DNR](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)、[Chrome storage](https://developer.chrome.com/docs/extensions/reference/api/storage)、[Playwright extensions](https://playwright.dev/docs/chrome-extensions)。
