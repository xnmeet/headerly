# Headerly Privacy Policy

Effective date: December 8, 2026

Headerly is a browser extension published by starfishingxiao. It lets you configure HTTP request and response modifications for development and testing, including headers, Cookie headers, redirects, query parameters and CSP.

## Data handled on your device

Headerly stores the profiles, header names and values, notes, URL filters, and preferences you enter in your browser's extension storage. It also stores up to six recently used header names, without their values. These settings are not synchronized to a cloud service.

Headerly uses Chrome's declarative network rules to apply your configuration to matching HTTP and HTTPS requests. For scope selection, Headerly reads currently open HTTP/HTTPS tab IDs, URLs, titles and window membership, plus group titles and IDs if you grant the optional tabGroups permission. These are used locally to select and maintain tab, group or window scope. It does not maintain a browsing-history log, scrape website content, or record network traffic. The user-invoked page overlay mounts an extension-owned editor using a bundled isolated-world script; it handles focus, Escape and outside clicks to dismiss the editor, without recording those interactions.

## Sensitive values

Values in the Cookie section, and header values whose names match Authorization, Cookie, Token, API Key or Secret, are kept in browser-session storage and session network rules rather than persistent extension storage. These values are cleared and their rows disabled after the browser session ends. Header names, notes and filters may remain stored locally. Sensitive values under other custom names are not automatically detected and can persist locally; avoid putting secrets in notes or non-sensitive fields.

Cookie rules modify outgoing request headers, not the browser cookie database. Append retains existing cookies and may produce duplicate names; replace sends only configured cookies. Values you configure are sent to the destination websites selected by your rules as part of normal requests; response-header rules change the headers presented to the browser. Limit your rules to the sites where you intend to use them.

## No developer collection or sale

Headerly has no analytics, advertising, telemetry, developer-operated backend or remote executable code. The extension does not upload your configuration, browsing activity or header values to the developer. We do not sell or share extension data with advertisers or data brokers.

## Import, export and deletion

Starting with version 1.7.0, you can create a share link containing the current page URL, enabled supported non-sensitive rules and filters. Version 1.10 also supports sharing selected redirect, query and CSP rules. Recognized sensitive query values are excluded. Recognized sensitive headers, Cookie rows, disabled rows and notes are excluded. Review remaining values and URL parameters yourself: custom names and URLs can still contain secrets. Links use a URL fragment and Base64url encoding, not encryption. Anyone who receives the link can decode it; browser history, messaging services and destination-page scripts may see the full link. Headerly does not upload it to a sharing server. The destination may receive an ordinary request before Headerly opens its preview; confirmation installs rules before navigating again to the original URL.

Recipients review a link in an extension-owned preview and explicitly enable it. This creates and selects a separate profile bound to that tab. Pending preview data is held in session storage, expires after 30 minutes and is removed on acceptance, cancellation or tab closure. Imported share profiles otherwise follow the same local configuration and session rules described above.

Import and export are initiated by you. Export removes recognized sensitive header values and Cookie values, but can still contain profile names, notes, filters and ordinary header values. Review exported data before sharing it. Imported profiles start paused.

You can remove rows and profiles inside Headerly, or reset all profiles from its menu. Recent header names and language/theme preferences are stored separately from profiles. Uninstalling Headerly removes its extension storage. Copies you export or share are outside the extension's control.

## Permissions

- **favicon (1.10.1+):** displays website icons in the tab-scope picker and bound-tab information using Chrome's favicon cache. If a cached image cannot load, Headerly may request the favicon URL already supplied by Chrome. It does not send page URLs to a developer-operated or third-party favicon service.

- **nativeMessaging (1.10+):** connects to an optional local host installed by you for Agent commands. No host is installed automatically. The bridge uses a local Unix socket, not a public network service. Processes running as your OS user can read or modify configurations through it; known sensitive values are masked by default, with targeted reads available. The bridge can also expose current tab metadata for choosing a test target; tab-list output sanitizes URLs and omits URL credentials, query values and fragments. Agent tools may have their own data policies. Remove the host registration and reload Headerly to disable this access. Local request receipts and restoration metadata are bounded and retained only for the browser session.

- **scripting:** injects the bundled overlay host into the selected page when you open the editor in overlay mode. The editor runs in an extension-owned iframe; remote code is not loaded. Restricted pages use the browser popup.
- **tabGroups (optional):** reads group names and membership for user-selected group scope; it does not reorganize your groups.
- **storage:** saves your configuration, recent header names and preferences locally, and holds sensitive values for the current browser session.
- **declarativeNetRequestWithHostAccess:** applies your configured header, Cookie, redirect, query and CSP modifications using Chrome's built-in declarative network rules.
- **HTTP and HTTPS host access:** allows the rules you define to work on the websites and cross-origin requests you select. Browser-protected pages remain restricted.

## Contact and updates

For support or privacy questions, contact **starfishingxiao@gmail.com**. If you email us, we receive the information you choose to include and use it to respond; do not send passwords, tokens or private header values.

This policy will be updated when the extension's data handling changes. The effective date above identifies this version.
