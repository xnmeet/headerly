# Headerly landing page / 落地页

[Public website / 公网官网](https://headerly.vercel.app/) · [Downloads / 下载](https://github.com/xnmeet/headerly/releases/latest)

Standalone React + Vite website. Its demo does not modify browser requests. English and Chinese are supported.

独立 React + Vite 落地页，演示不修改浏览器请求，支持中英文。

## Local development / 本地开发

```sh
npm ci
npm run dev:landing
npm run build:landing
```

Deploy the generated `outputs/landing/` directory to a static host. Asset URLs are relative. Generated output is ignored by Git; do not upload source directories or credentials as website assets.

将生成的 `outputs/landing/` 部署到静态托管。资源路径是相对地址，构建产物不纳入 Git；不要将源码目录或凭证作为网页资源上传。

## Release metadata / 发布信息

The extension download URL, version, file size, SHA-256, and store availability are defined in `release.tsx`. Downloads point to the public GitHub Release. Keep the store entry disabled until the listing is publicly available.

插件下载地址、版本、文件大小、SHA-256 和商店可用状态统一配置在 `release.tsx`。下载指向公开 GitHub Release，商店公开前不开放安装入口。

The deployed website can be newer than this source checkout. Deployment and source synchronization are separate actions; this document does not claim that a local build matches the live site.

已部署官网可能比当前源码更新。部署与源码同步分别管理，本文不将本地构建等同于线上版本。
