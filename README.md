<div align="center">

<img src="extension/icons/source.svg" alt="Headerly" width="64" height="64" />

# Headerly

**A little control. Every request.**

Edit headers, switch environments, and share your setup — right from your browser.

[![Website](https://img.shields.io/badge/Website-headerly.vercel.app-222222?style=flat-square)](https://headerly.vercel.app/)
[![Release](https://img.shields.io/github/v/release/xnmeet/headerly?style=flat-square&color=222222&label=Release)](https://github.com/xnmeet/headerly/releases/latest)
[![Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-Install-222222?style=flat-square)](https://chromewebstore.google.com/detail/headerly/lpfhgnobepfmokbmeojgfgaonfohgobl)
![Chrome 120+ · Manifest V3](https://img.shields.io/badge/Chrome-120%2B_%C2%B7_MV3-777777?style=flat-square)

**English** · [简体中文](README.zh-CN.md)

[Chrome Web Store](https://chromewebstore.google.com/detail/headerly/lpfhgnobepfmokbmeojgfgaonfohgobl) · [Live demo](https://headerly.vercel.app/) · [Download ZIP](https://github.com/xnmeet/headerly/releases/latest) · [Report an issue](https://github.com/xnmeet/headerly/issues)

</div>

## Start with a name and a value

Open Headerly, enter `X-Environment` → `staging`, and press **Enter** or leave the row. Refresh the page to send new requests with your changes. Add filters to narrow the scope, or pause everything with one switch.

No account or cloud setup. English and dark mode are the defaults; Chinese and a light theme are available in settings.

## What you can do

| Capability | How it helps |
| --- | --- |
| **Request & response headers** | Set, append, or remove values. Reuse your six recent header names. For duplicate names, the last enabled row wins, case-insensitively. |
| **Profiles** | Keep separate setups for local development, staging, or QA. Only the selected profile runs. |
| **Filters & tab scope** | Match URLs, RE2 patterns, methods, resource types, and domains. Apply rules to all tabs, one tab, or selected tabs, groups, and windows. |
| **Redirect, Query, Cookie & CSP** | Redirect by exact URL, text replacement, or RE2 pattern; edit query parameters, the outgoing Cookie header, and the response CSP. |
| **Bulk paste & import** | Paste header lines or a cURL command. Import Headerly JSON and supported Env / ModHeader configurations. |
| **Share a setup** | Share the page URL and supported rules. Recipients review them before enabling a new profile for the receiving tab. |

## Three ways to work

| Mode | Best for |
| --- | --- |
| **Page overlay** | Quick changes while staying on the page. The editor is isolated from page CSS. This is the default opening mode. |
| **Browser popup** | A familiar toolbar panel, also used as a fallback on restricted pages. |
| **Fullscreen workspace** | Larger configurations, searchable profiles, and jumping between rule groups. |

Choose **More → Opening mode** to switch between overlay and popup. Use the expand button to open the workspace. All views share your configuration.

## Install

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/headerly/lpfhgnobepfmokbmeojgfgaonfohgobl).** Store and GitHub release versions may differ; check each listing for its current version.

To install the latest GitHub ZIP release manually:

1. Download **`Headerly-1.10.0.zip`** from [GitHub Releases](https://github.com/xnmeet/headerly/releases/latest). Choose the extension ZIP, not the landing-page ZIP or GitHub's source archive.
2. Extract it to a folder you will keep.
3. Open `chrome://extensions` and enable **Developer mode**.
4. Click **Load unpacked** and select the folder containing **`manifest.json`**.
5. Pin Headerly, open an HTTP or HTTPS page, and add your first header.

To update, replace the files in that folder with the new release, then click **Reload** on the extension card. Recognized sensitive values may need to be entered again.

## Agent control

Configure Headerly from local commands without operating the popup:

```sh
npx skills add xnmeet/headerly --skill headerly
```

Requires Headerly 1.10.0+, Node.js 18+, and macOS / Linux. Follow the [one-time bridge setup](skills/headerly/references/setup.md) with your actual extension ID, then reload Headerly.

- Temporary testing: bind an explicit tab, verify traffic, then restore. Intervening changes stop automatic restoration.
- Persistent changes: prepare a preview, then commit that plan. Revision checks prevent overwriting newer edits.
- Large configurations: bounded reads and edits by row ID; recognized secrets are masked by default.

[Skill instructions](skills/headerly/SKILL.md) · [Protocol](skills/headerly/references/protocol.md) · [Rule reference](skills/headerly/references/rules.md)

## Local by design

- Profiles and preferences stay in your browser. No account, analytics, or cloud synchronization.
- Cookie values and recognized sensitive headers, such as Authorization and names containing Token, API Key, or Secret, are session-only and excluded from exports.
- Share links exclude Cookie rows and recognized sensitive headers. They are **encoded, not encrypted**: review the URL and remaining values before sending. Custom secret names and credentials in the URL query may not be detected.
- Changes use Chrome's declarative network rules. The extension does not run JavaScript for each request.

[Privacy policy](store/privacy.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)

## Compatibility & behavior

- **Chrome 120+**, Manifest V3. Top-level page-domain filtering requires **Chrome 145+**. Automated browser coverage has used Chromium 145; Edge has not been separately verified. Firefox and Safari are not supported.
- Rules affect subsequent matching network requests. Protected browser pages and responses served entirely by cache or a page service worker may not be affected.
- Request-header **Append** follows Chrome's restrictions. Invalid edits keep the last valid rules.
- Cookie rules modify the outgoing header, **not the browser cookie store**. Append preserves existing cookies but may produce duplicate names; replace replaces the whole header.
- CSP editing replaces the **whole policy**. Within a filter type, inclusion conditions are ORed; different types are ANDed; exclusions take precedence.
- Imports support a subset of Env / ModHeader formats. Imported configurations start paused. Mocking, cloud sync, and multiple simultaneously active profiles are not supported.

## Development

React · TypeScript · shadcn/ui · Radix · Tailwind CSS · Lucide · Vite

```sh
npm ci
npm run build          # Extension → outputs/extension/
npm run check          # Type and syntax checks
npm test               # Unit tests
```

Load `outputs/extension/` as an unpacked extension. For browser tests:

```sh
npx playwright install chromium
npm run test:e2e
npm run test:share
npm run test:opening
```

The landing page lives in `landing/`; run `npm run dev:landing` to preview it. Its embedded editor uses sample data and does not modify browser requests.


| Path | Purpose |
| --- | --- |
| `src/` | Editor UI, shared components, and client state |
| `extension/` | Extension runtime source, manifest, locales, and static assets |
| `outputs/` | Generated builds and screenshots; ignored by Git |
| `landing/` | Public website and interactive demo |
| `tests/` | Unit and real-browser tests |
| [Development guide](docs/DEVELOPMENT.md) | Build, package, and repository conventions / 构建与仓库约定 |

## Feedback

[Open an issue](https://github.com/xnmeet/headerly/issues) with your Chrome version, Headerly version, and steps to reproduce. Use example URLs and redact tokens, cookies, and other credentials.
