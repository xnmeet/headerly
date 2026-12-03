# Development / 开发指南

[English README](../README.md) · [中文 README](../README.zh-CN.md)

## Source and generated files / 源码与产物

| Directory | Contents / 内容 |
| --- | --- |
| `src/` | React editor source / 编辑器源码 |
| `extension/` | Runtime JavaScript, manifest, locales, icons, and distribution notices / 运行时源码与静态资源 |
| `landing/` | Website source / 落地页源码 |
| `outputs/` | Generated extension, website, screenshots, and ZIP files; never committed / 生成文件，不提交 |

Vite cleans `outputs/extension/`, copies the static files from `extension/`, and builds the editor. Edit the source directories, never the generated files. PNG icons are checked-in runtime assets; their editable SVG source is beside them.

Vite 会清理 `outputs/extension/`，复制 `extension/` 的静态资源，再构建编辑器。修改源码目录，不直接修改生成文件。PNG 图标是运行时静态资源，其可编辑 SVG 源文件位于同一目录。

## Build / 构建

```sh
npm ci
npm run check
npm test
npm run build
npm run test:agent     # Protocol + isolated Chrome Native Messaging E2E
```

Load `outputs/extension/` in Chrome's **Load unpacked** dialog. Unit tests import runtime source directly; the pretest hook builds the generated scope compiler. Browser tests require the build and Playwright Chromium:

在 Chrome 中选择 **加载已解压的扩展程序**，加载 `outputs/extension/`。单元测试直接读取运行时源码，不依赖构建产物；浏览器测试需要先构建并安装 Playwright Chromium：

```sh
npx playwright install chromium
npm run test:e2e
npm run test:share
npm run test:opening
```

## Distribution / 分发

```sh
npm run package        # outputs/Headerly-<manifest version>.zip
npm run build:landing  # outputs/landing/
```

The extension ZIP has `manifest.json` at its root. Upload release ZIPs as GitHub Release assets; deploy website output to static hosting. Do not commit ZIPs, screenshots, or old mockups. The version built from source is the version in `extension/manifest.json`; the published release may be newer while source synchronization is pending.

插件 ZIP 根目录直接包含 `manifest.json`。ZIP 作为 GitHub Release 附件发布，网页产物部署到静态托管；压缩包、截图和旧设计稿不提交到 Git。源码构建版本以 `extension/manifest.json` 为准；源码尚未同步时，已发布产物可能更新。

For screenshots, build first, then run `node scripts/screenshots.cjs` or `node scripts/store-assets.cjs`. Review generated images before publishing. Store review status and release notes belong to the corresponding release, not a permanent development checklist.

需要截图时，先构建，再运行 `node scripts/screenshots.cjs` 或 `node scripts/store-assets.cjs`，发布前人工检查生成图片。商店审核状态和版本说明放在对应发布记录中，不作为长期开发说明。
