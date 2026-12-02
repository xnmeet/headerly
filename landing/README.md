# Headerly landing page

Standalone React + Vite landing page. It does not import or modify the extension runtime.

## Local development

```sh
npm run dev:landing
```

## Build for static hosting

```sh
npm run build:landing
cd outputs/landing
zip -r ../Headerly-landing-preview.zip .
```

Publish the contents of `outputs/landing/` to any static host, with `index.html` as the entry page. All built asset paths are relative, so the build also supports subdirectory hosting. The generated output and ZIP archive are excluded from version control and can be reproduced using the commands above.

No internal network, company service, authentication, or backend is required to run the landing page.

## Content and interaction

- English by default; a Chinese language toggle is included.
- Interactive request/response editor, profile presets, row/global enablement, add/delete/reset, and copy of the resulting header text.
- SVG traffic scene animates packets and payloads along curved browser → Headerly → server paths, with a separate response route. Six scenarios demonstrate Set, Append, Remove, Cookie replacement, response editing, and URL filter bypass. Packets change color and payload after processing; controls select the scenario, pause animation, or disable rules. Animation stops offscreen and honors reduced-motion preferences.
- Radix sharing dialog demonstrates explicit recipient confirmation. It does not modify browser headers, import extension settings, or open a destination page.
- FAQ explains scope, sensitive values, Cookie replacement, and JSON migration.
- ZIP download links use a public TOS-backed file URL. The archive contains the extension manifest at its root for unpacked installation.
- The Chrome Web Store entry is disabled and labeled Coming soon. Only enable `release.storeAvailable` in `release.tsx` after the listing is publicly available.
- An English/Chinese installation guide explains how to load the extracted extension in desktop Chrome.
- Privacy and contact links use the existing public policy and support address.
- Demo content uses `example.com` and non-sensitive sample headers only.

The stylesheet uses DM Sans and Space Mono from Google Fonts, with system fallbacks. No analytics or application backend is included.

## Extension download

Version 1.8.1, 204314 bytes. Page overlay is the default for users without a saved opening-mode preference. SHA-256:

```text
4e6d320fbf8eba77e895fb3151b1dd0f20684ce86153d7df1bc8cf4e23e7286d
```

Release metadata and the download URL live in `release.tsx`. The file was retrieved without authentication and verified byte-for-byte against the release ZIP. Upload credentials and service configuration are not included in this repository.

## Verification

Build and TypeScript checks; live Chrome review at 1440 × 1000 and 390 × 844; no mobile horizontal overflow. Verified edit, pause, add/delete, response switching, reset, and English/Chinese share-preview interactions. No browser console errors observed.

Traffic scene verification covers all six transformations, disabled-rule bypass, excluded/matching URL behavior, response routing, pause/resume, English/Chinese layout, mobile overflow, and reduced-motion handling.
