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
- Radix sharing dialog demonstrates explicit recipient confirmation. It does not modify browser headers, import extension settings, or open a destination page.
- FAQ explains scope, sensitive values, Cookie replacement, and JSON migration.
- Store calls to action link to the actual Headerly listing without asserting a particular review or release status.
- Privacy and contact links use the existing public policy and support address.
- Demo content uses `example.com` and non-sensitive sample headers only.

The stylesheet uses DM Sans and Space Mono from Google Fonts, with system fallbacks. No analytics or application backend is included.

## Verification

Build and TypeScript checks; live Chrome review at 1440 × 1000 and 390 × 844; no mobile horizontal overflow. Verified edit, pause, add/delete, response switching, reset, and English/Chinese share-preview interactions. No browser console errors observed.
