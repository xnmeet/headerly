# Headerly

Nothing 风格的浏览器 Header 编辑器，用 KV 直接修改请求头与响应头，支持原生 Popup 和页面浮层。

`outputs/extension/` 是已构建、可直接加载的 Manifest V3 扩展。当前版本 1.8.1 使用 React + shadcn/ui + Radix + Tailwind，全部代码随扩展打包，不依赖远程脚本。`outputs/index.html` 是隔离的网页预览，不修改网络。

## 分享当前页面与配置（1.7.0）

点击配置标题旁的分享图标，复制包含当前 URL 与已启用 Request / Response 参数、过滤条件的链接。双方都需要支持分享的 Headerly 1.7.0 或更新版本。接收方打开链接后进入插件内预览，确认 URL、参数和过滤条件，点击“启用并打开”：新建并切换到独立配置，绑定接收标签页，规则成功安装后才跳转到原始 URL（包括 query 和原始 hash）。原有配置保留，但不再是当前生效配置；关闭绑定标签页后暂停修改。

链接格式为 `https://target/path?query#__headerly_share=<base64url JSON>`，有独立版本号、8 KB 上限与目标地址一致性校验。只接受 HTTP/HTTPS，不允许 URL 内嵌用户名密码。畸形或未知版本链接不启用任何规则。识别通过已有 host 权限和 tabs.onUpdated 完成，不新增权限、内容脚本或分享服务器。

分享不含停用行、备注、Cookie 或名称匹配 Authorization / Token / API Key / Secret 的 Header；仅含敏感行时不生成链接。自定义名称中的秘密、URL query 中的凭证无法可靠识别，分享前需检查。Base64url 是编码而非加密，持有链接者可读取配置。浏览器历史、聊天工具及目标页面脚本可能读取完整链接；hash 不作为 HTTP 请求参数发送，但目标站点在插件切换到预览前可能已收到一次普通请求，不能视为导航拦截器。未安装或旧版本插件不会解析标记。

预览数据只保存在浏览器 session storage，30 分钟后失效，确认、取消或关闭标签页时清理；不上传到开发者服务。`npm run test:share` 验证真实扩展链路与 HTTP 请求。1.6.0 的商店待审包独立保留，本功能尚未上传商店。

Popup 固定为 500 × 480 px，采用 Nothing 点阵字标与紧凑的 shadcn/ui 组件。默认英文、暗色；暗色使用深灰、橙色与奶油白，亮色使用黑白灰。更多操作菜单支持切换语言和主题，选择会在本机保存。英文分区标题使用点阵，中文使用系统字体。左右容器等高、圆角一致，中间间距 2px，无虚线和尖角缺口。输入框高 28px，聚焦无新增边框或外圈；选中值使用适合背景的文字颜色。请求头添加按钮位于分区标题右侧，Add 菜单位于配置标题右侧，底部不设操作栏。

## 安装

### 打开方式

在「更多操作 → Opening mode / 打开方式」选择 Browser popup / 原生 Popup 或 Page overlay / 页面浮层，偏好保存在本机。1.8.0 默认使用页面浮层，保留已有用户主动选择的打开方式。切换后下次点击工具栏图标使用所选方式，两种界面共用配置、主题、语言和历史记录。

页面浮层距网页右侧 220px、顶部 12px，最大 500 × 480 px；窄窗口下自动缩小右侧间距和面板尺寸，保留至少 12px 的左右边距。可通过右上角关闭、Escape、点击页面其他位置或再次点击插件图标收起。Chrome 不提供工具栏图标坐标，因此不能精确跟随任意图标位置。浏览器内置页、商店页、权限不足或 CSP 阻止嵌入时回退原生 Popup；Chrome 120–126 可能需要再点一次工具栏图标。

浮层使用独立扩展源 iframe、closed Shadow DOM 和非模态 top-layer 容器，不修改页面样式、不占页面布局、不锁页面滚动。页面 CSS 不能进入编辑器，编辑器的 CSS 和 Radix portal 留在 iframe 内；配置只通过扩展消息传递，页面没有配置读写桥接。每次打开生成随机会话标识并绑定标签页和文档，拒绝页面伪造 iframe 打开编辑器。页面拥有自身 DOM，恶意脚本仍可移除宿主节点，不能保证在主动破坏 DOM 的页面上永久显示。

这次更新增加了按需注入使用的 scripting 权限，加载已有开发版时需在扩展管理页重新加载。

浮层进入使用 180ms 的淡入、轻微下移和缩放，退出使用 120ms 的淡出收起；尊重系统“减少动态效果”。切换标签页、页面隐藏或浏览器窗口失焦时自动收起，切回后不自动重开，关闭前等待编辑保存。二级菜单使用 11px 字号、24px 行高。

### 加载开发版

1. Chrome 打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 打开开发者模式，点击“加载已解压的扩展程序”。
3. 选择 `outputs/extension` 文件夹。
4. 固定 Headerly 图标。打开任意 HTTP / HTTPS 网页，点击图标，填写名称和值后按 Enter。

安装包解压后选择其中的 `extension` 文件夹。更新时在扩展管理页点击重新加载；更新会清除当前会话中的敏感值。

## 已实现

- 中英文界面、工具提示、通知、校验错误和后台错误；保留用户填写内容。语言偏好独立存储、跨弹窗同步，浏览器重启后保留。英文 Request / Response / Cookie / Filters 保留点阵标题，中文使用清晰的系统字体。Popup 使用 Headerly 点阵字标，工具栏保留原有 H 图标。

- Add → Cookie：按名称 / 值填写多行，合并为一条 Cookie 请求头并 Set；替换命中请求的整条 Cookie，不写入浏览器 Cookie 存储。同名 Cookie 区分大小写，空值有效；不能与请求区的 Cookie Header 同时启用。Cookie 值全部按敏感值处理；名称不混入 Header 历史。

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

`storage` 保存本机配置；`declarativeNetRequestWithHostAccess` 执行修改；HTTP / HTTPS 主机权限支持默认全站修改和跨域请求。`scripting` 仅在选择页面浮层并点击图标时注入容器脚本，运行于隔离世界，没有常驻全站内容脚本。没有远程脚本、分析上报或云同步。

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
npm run package
```

23 项单元测试覆盖编译、持久化和失败恢复。18 项真实浏览器检查使用 Chromium 145.0.7632.6，加载真实 MV3 扩展，并通过本地 HTTP 服务核对收到的请求头和浏览器读取的响应头。测试使用独立临时浏览器资料，结束后删除，不访问个人浏览器资料。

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
- 未上架扩展商店，交付解压加载包；暂不支持 ModHeader JSON 导入、云同步或变量模板。

平台依据：[Chrome DNR](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)、[Chrome storage](https://developer.chrome.com/docs/extensions/reference/api/storage)、[Playwright extensions](https://playwright.dev/docs/chrome-extensions)。
