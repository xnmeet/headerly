# Headerly landing page

Standalone React + Vite landing page. Its interactive demo embeds the current built editor in HTTP web-preview mode, without extension permissions or real network modification. It does not modify the extension runtime.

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
- Current extension UI embedded in an iframe with synthetic API Staging / DEV Local data, working editing, group controls and menus. A separate link opens the full workspace web preview. Build staging copies only the editor HTML, CSS and UI bundles; no extension background worker or manifest is served as part of the demo.
- SVG traffic scene animates packets and payloads along curved browser → Headerly → server paths, with a separate response route. Six scenarios demonstrate Set, Append, Remove, Cookie append, response editing, and URL filter bypass. Packets change color and payload after processing; controls select the scenario, pause animation, or disable rules. Animation stops offscreen and honors reduced-motion preferences.
- Radix sharing dialog demonstrates explicit recipient confirmation. It does not modify browser headers, import extension settings, or open a destination page.
- Bilingual feature copy covers bulk header/cURL paste, last-enabled duplicate header precedence, redirect modes, Query, CSP, selected tabs/groups/windows, filters, and supported Env JSON/JSON5 and ModHeader imports. Only the active profile runs; no Mock or internal environment compatibility is claimed.
- Popup / overlay / workspace section links to the full editor preview. FAQ clarifies Cookie append versus replace, whole-policy CSP replacement, Chrome 145+ page-domain filtering, import limitations, and sharing privacy.
- ZIP download links use a same-origin static file under `downloads/`, deployed together with the Goofy preview. The archive contains the extension manifest at its root for unpacked installation.
- The Chrome Web Store entry links to the public Headerly listing. Store availability is independent of the latest GitHub ZIP release; the installation guide explains that their versions may differ.
- An English/Chinese installation guide explains how to load the extracted extension in desktop Chrome.
- Privacy and contact links use the existing public policy and support address.
- Demo content uses `example.com` and non-sensitive sample headers only.

The stylesheet uses DM Sans and Space Mono from Google Fonts, with system fallbacks. No analytics or application backend is included.

## Extension download

Version 1.10.0, 453833 bytes. Page overlay is the default for users without a saved opening-mode preference. SHA-256:

```text
3eb3718a7761b059fcd74e7afbbf859358cea292da139e55687356faa3fb35ac
```

Release metadata and the download URL live in `release.tsx`. The landing build verifies the local ZIP size and SHA-256, then copies it into the static deployment. Update those values after rebuilding a release ZIP. Upload credentials and service configuration are not included in this repository. Vercel hosts the public website; Goofy is a renewable preview. Both deployments include the same verified ZIP.

## Verification

This content revision passed build and TypeScript checks, Chrome desktop review and 390 × 844 English/Chinese overflow checks. Verified editing an embedded header, demo reset, Cookie append illustration, Chinese share confirmation and full-workspace entry. No browser console errors observed. Production: https://headerly.vercel.app/. The Agent section includes the public skill install command, local setup prerequisites, previewed commits and temporary test restoration.

Traffic scene verification covers all six transformations, disabled-rule bypass, excluded/matching URL behavior, response routing, pause/resume, English/Chinese layout, mobile overflow, and reduced-motion handling.
