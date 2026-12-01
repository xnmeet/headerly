# Headerly

Nothing 风格的浏览器工具栏 Popup，用 KV 直接修改请求头与响应头。

`outputs/extension/` 是已构建、可直接加载的 Manifest V3 扩展。1.6.0 使用 React + shadcn/ui + Radix + Tailwind，全部代码随扩展打包，不依赖远程脚本。`outputs/index.html` 是隔离的网页预览，不修改网络。

Popup 固定为 500 × 480 px；保留 Nothing 黑白灰配色、点阵字标和红色强调。按钮、Input、Checkbox、Switch、Select、菜单、Dialog 与 Toast 使用官方 shadcn/ui 组件源码。全局采用大圆角：按钮胶囊形、输入框 16px、菜单 16px、弹窗 24px。聚焦不新增边框或外圈，保留基础描边、错误状态和轻微明度反馈。界面支持中英文，首次跟随浏览器，可在更多操作 → 语言中切换并记住偏好；分区只显示 Request / Response / Cookie，添加操作为 24px 图标按钮，KV 使用两个独立输入框，更多操作按需展开。输入框高 28px，行间距为 4px，停用仅通过取消勾选与置灰表达；左右等高、同底色，通过细虚线与上下凹口衔接；28px 圆形配置标识和短名称垂直居中排列，选中项使用黑底与红色短线。添加请求头位于分区标题右侧，Add位于配置标题右侧，底部不设操作栏。

## 安装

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
- 包含 / 排除 URL（`*` 通配符）、请求方法、资源类型、真实标签页绑定。
- 自动保存草稿；离开整行或 Enter 后提交；错误保留最后有效配置。
- Headerly JSON 导入导出；导入后暂停；敏感值从导出中移除。
- 普通配置本地持久化，敏感值仅保存于浏览器会话；关闭绑定标签页自动暂停。
- 工具栏徽标显示当前修改数量或暂停状态。

## 权限与数据

`storage` 保存本机配置；`declarativeNetRequestWithHostAccess` 执行修改；HTTP / HTTPS 主机权限支持默认全站修改和跨域请求。没有内容脚本、远程脚本、分析上报或云同步。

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
npm run package
```

22 项单元测试覆盖编译、持久化和失败恢复。18 项真实浏览器检查使用 Chromium 145.0.7632.6，加载真实 MV3 扩展，并通过本地 HTTP 服务核对收到的请求头和浏览器读取的响应头。测试使用独立临时浏览器资料，结束后删除，不访问个人浏览器资料。

Cookie 端到端检查覆盖真实 HTTP 回显、多行合并、原有 Cookie 替换与恢复、浏览器 Cookie 存储不变、URL / 方法 / 资源 / 标签页过滤、停用与删除、配置切换、导出脱敏与重启清空。

组件检查额外覆盖菜单键盘焦点恢复、Select 切换及 Escape、Dialog 焦点锁定、嵌套菜单和下拉列表在 Popup 内避让、按钮尺寸与页面溢出。`node scripts/screenshots.cjs` 可重新生成真实加载扩展的截图。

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
