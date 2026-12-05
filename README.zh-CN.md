<div align="center">

<img src="extension/icons/source.svg" alt="Headerly" width="64" height="64" />

# Headerly

**每一次请求，多一点掌控。**

在浏览器中编辑 Header、切换环境、分享配置。

[![官网](https://img.shields.io/badge/Website-headerly.vercel.app-222222?style=flat-square)](https://headerly.vercel.app/)
[![最新版本](https://img.shields.io/github/v/release/xnmeet/headerly?style=flat-square&color=222222&label=Release)](https://github.com/xnmeet/headerly/releases/latest)
[![Chrome 应用商店](https://img.shields.io/badge/Chrome_Web_Store-Install-222222?style=flat-square)](https://chromewebstore.google.com/detail/headerly/lpfhgnobepfmokbmeojgfgaonfohgobl)
![Chrome 120+ · Manifest V3](https://img.shields.io/badge/Chrome-120%2B_%C2%B7_MV3-777777?style=flat-square)

[English](README.md) · **简体中文**

[Chrome 应用商店](https://chromewebstore.google.com/detail/headerly/lpfhgnobepfmokbmeojgfgaonfohgobl) · [在线体验](https://headerly.vercel.app/) · [下载 ZIP](https://github.com/xnmeet/headerly/releases/latest) · [反馈问题](https://github.com/xnmeet/headerly/issues)

</div>

## 从一组名称和值开始

打开 Headerly，填写 `X-Environment` → `staging`，按 **Enter** 或离开该行即可应用。刷新页面，让新请求带上修改后的 Header。需要限制范围时添加过滤条件，也可以一键暂停全部修改。

无需账号或云端配置。默认英文、暗色主题，也可以在设置中切换中文和亮色主题。

## 核心能力

| 能力 | 使用场景 |
| --- | --- |
| **请求头与响应头** | 设置、追加或移除值；复用最近 6 个 Header 名称。同名不区分大小写，最后启用的行生效。 |
| **多份配置** | 为本地、预发、测试保存不同配置，随时切换；同一时间只有当前配置生效。 |
| **过滤条件与标签页范围** | 按 URL、RE2 正则、请求方法、资源类型和域名过滤；作用于所有标签页、当前标签页，或指定的标签页、标签组和窗口。 |
| **重定向、Query、Cookie 与 CSP** | 按完整 URL、字符替换或 RE2 正则重定向；编辑查询参数、发出的 Cookie 请求头和响应 CSP。 |
| **批量粘贴与导入** | 粘贴 Header 文本或 cURL 命令；导入 Headerly JSON，以及受支持的 Env / ModHeader 配置。 |
| **分享配置** | 将页面 URL 与受支持的规则生成分享链接；接收方预览确认后，为接收标签页启用新配置。 |

## 三种使用方式

| 模式 | 适合场景 |
| --- | --- |
| **页面浮层** | 留在当前页面快速调整；编辑器与页面 CSS 隔离。这是默认打开方式。 |
| **浏览器 Popup** | 熟悉的工具栏弹出面板；受限页面也会回退到此模式。 |
| **全屏工作台** | 管理较多规则、搜索配置、快速跳转分组。 |

在 **更多 → 打开方式** 中切换浮层与 Popup，点击展开按钮进入工作台。不同视图共用同一份配置。

## 安装

**[从 Chrome 应用商店安装](https://chromewebstore.google.com/detail/headerly/lpfhgnobepfmokbmeojgfgaonfohgobl)。** 商店与 GitHub 发布版可能不同，请以各自页面显示的版本为准。

如需手动安装最新 GitHub ZIP 发布版：

1. 从 [GitHub Releases](https://github.com/xnmeet/headerly/releases/latest) 下载 **`Headerly-1.10.0.zip`**。请选择插件 ZIP，而不是落地页 ZIP 或 GitHub 自动生成的源码压缩包。
2. 解压到一个保留使用的文件夹。
3. 打开 `chrome://extensions`，启用 **开发者模式**。
4. 点击 **加载已解压的扩展程序**，选择直接包含 **`manifest.json`** 的文件夹。
5. 固定 Headerly 图标，打开 HTTP 或 HTTPS 页面，添加第一条 Header。

更新时，用新版文件替换该目录中的文件，然后在扩展管理页点击 **重新加载**。已识别的敏感值可能需要重新填写。

## 数据留在本机

- 配置与偏好保存在浏览器中，无账号、分析上报或云同步。
- Cookie 值，以及 Authorization、名称含 Token / API Key / Secret 等已识别的敏感 Header 值，仅保留在浏览器会话中，导出时排除。
- 分享链接排除 Cookie 行和已识别的敏感 Header。链接是 **编码，不是加密**；发送前请检查 URL 与剩余参数，自定义秘密名称和 URL 查询参数中的凭证可能无法识别。
- 使用 Chrome 声明式网络规则执行修改，不对每条请求运行 JavaScript 拦截逻辑。

[隐私政策](store/privacy.md) · [第三方声明](THIRD_PARTY_NOTICES.md)

## 兼容性与行为

- **Chrome 120+**，Manifest V3；顶层页面域名过滤需要 **Chrome 145+**。自动化浏览器验证使用过 Chromium 145，尚未单独验证 Edge；不支持 Firefox / Safari。
- 规则作用于后续匹配的网络请求。浏览器受保护页面，以及完全由缓存或页面 Service Worker 返回的响应，可能不受影响。
- 请求头 **追加** 遵循 Chrome 的限制；无效修改会保留上一份有效规则。
- Cookie 规则修改发出的请求头，**不写入浏览器 Cookie 存储**。追加会保留已有 Cookie，但可能产生同名项；替换会覆盖整段请求头。
- CSP 编辑会替换 **整条策略**。同类型的包含条件满足任一即可，不同类型需同时满足，排除条件优先。
- Env / ModHeader 导入支持部分格式，导入后默认暂停。不支持 Mock、云同步或多配置同时叠加。

## Agent 控制

安装 Skill，让 Agent 通过本地命令配置 Headerly，无需操作面板：

```sh
npx skills add xnmeet/headerly --skill headerly
```

需要 Headerly 1.10.0+、Node.js 18+，支持 macOS / Linux。首次使用按 [通信桥安装指南](skills/headerly/references/setup.md) 注册实际扩展 ID，并重新加载插件。

- 临时联调：指定标签页启动会话，验证后恢复；遇到其他配置变更时停止自动恢复。
- 持久修改：先预览，再凭计划令牌提交；版本检查避免覆盖新改动。
- 大配置：按需分页读取、按行 ID 修改，敏感值默认脱敏。

[Skill 操作说明](skills/headerly/SKILL.md) · [协议](skills/headerly/references/protocol.md) · [规则能力](skills/headerly/references/rules.md)

## 本地开发

React · TypeScript · shadcn/ui · Radix · Tailwind CSS · Lucide · Vite

```sh
npm ci
npm run build          # 插件输出到 outputs/extension/
npm run check          # 类型与语法检查
npm test               # 单元测试
```

将 `outputs/extension/` 作为已解压扩展加载。执行浏览器测试：

```sh
npx playwright install chromium
npm run test:e2e
npm run test:share
npm run test:opening
```

落地页源码位于 `landing/`，运行 `npm run dev:landing` 可本地预览。内嵌编辑器使用演示数据，不修改浏览器请求。


| 路径 | 用途 |
| --- | --- |
| `src/` | 编辑器 UI、共用组件与客户端状态 |
| `extension/` | 插件运行时源码、Manifest、语言文件与静态资源 |
| `outputs/` | 构建产物与截图，不纳入 Git |
| `landing/` | 公网落地页与交互演示 |
| `tests/` | 单元测试与真实浏览器测试 |
| [开发指南](docs/DEVELOPMENT.md) | 构建、打包与仓库约定 |

## 反馈

[提交 Issue](https://github.com/xnmeet/headerly/issues) 时请附上 Chrome 版本、Headerly 版本和复现步骤。请使用示例 URL，并移除 Token、Cookie 等凭证。
