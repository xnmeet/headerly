# Rule behavior and limitations

One profile runs at a time. The profile has editable draft rows and a separate committed snapshot. A global pause stops rule execution without deleting either. Default agent writes save drafts only.

## Actions

| Section | Operations | Behavior |
|---|---|---|
| `request` | `set`, `append`, `remove` | Modify outgoing HTTP headers |
| `response` | `set`, `append`, `remove` | Modify returned response headers |
| `cookie` | `set` | Build outgoing Cookie header from name/value rows; does not edit the cookie jar or Set-Cookie |
| `query` | `set`, `remove` | Change URL query parameters via browser redirect transform |
| `redirects` | modes `exact`, `text`, `regex` | Redirect matching URLs to a destination/replacement |
| `csp` | `set` | Combine directive rows into a Content-Security-Policy response header |

Headers use case-insensitive names. The **last enabled row** with the same name wins, regardless of Set/Append/Remove; it is not a sequential chain of duplicate actions. Query names are case-sensitive and last enabled row wins. Duplicate cookie names are rejected. CSP directive names normalize to lowercase and last enabled row wins.

Header names use HTTP token syntax. Values cannot contain CR/LF, control characters, or unencoded non-Latin-1 text. Remove ignores the value. Request Append is limited to: `accept`, `accept-encoding`, `accept-language`, `access-control-request-headers`, `cache-control`, `connection`, `content-language`, `cookie`, `forwarded`, `if-match`, `if-none-match`, `keep-alive`, `range`, `te`, `trailer`, `transfer-encoding`, `upgrade`, `user-agent`, `via`, `want-digest`, `x-forwarded-for`. Use Set for custom headers such as X-Environment. Chrome's DNR restrictions still apply.

Cookie `cookieMode:"replace"` (default) replaces the outgoing Cookie header; `append` appends configured pairs to it. URL-encode spaces, quotes, commas, semicolons, backslashes and non-ASCII cookie values. Cookie rows cannot coexist with an enabled raw Cookie request-header action. No persistent browser cookie-store modification is exposed.

CSP row name is the directive (e.g. `connect-src`), value is the space-separated source list. Values are ASCII, no semicolons/newlines. This replaces the CSP response header as a complete policy; it does not merge an existing server policy. Do not combine CSP rows with a raw Content-Security-Policy response action. Removing/bypassing security policy is not a generic prerequisite for ordinary debugging.

Redirects:
- `exact`: complete HTTP(S) source and destination URLs, no fragment/credentials. Source and target must differ.
- `text`: literal source substring and replacement; no backslash in target (encode `%5C`). Target cannot contain source, to avoid immediate loops.
- `regex`: RE2 source with replacement captures `\1`…`\9` (JSON requires `"\\1"`); no lookaround or regex backreferences. Browser validates capture-aware patterns.
- Unsafe schemes and detected exact-URL cycles are rejected. Later overlapping redirect rules have higher priority. Redirects precede query transforms; URL conditions are re-evaluated after each redirect. Avoid broad overlapping redirects and verify both origin/destination behavior.

## Filters and scope

Only enabled, nonempty filters participate. The combination is:

**tab scope AND each configured positive filter type AND NOT any applicable exclusion**.

Multiple entries of the same type are OR. Different positive types are AND. Exclusions veto an inclusion regardless of order or pattern specificity. Excluded requests proceed normally; they are not blocked.

| Type | Value / matches |
|---|---|
| `include`, `exclude` | Full request URL glob: `https://api.example.com/*`, `*://*.example.com/*`, or `*` |
| `regex`, `excludeRegex` | Request URL RE2 pattern; ASCII, up to 1024 characters |
| `method` | One uppercase HTTP method; multiple rows OR |
| `resource` | One Chrome resource type, e.g. `xmlhttprequest`, `main_frame`, `script` |
| `requestDomain`, `excludeDomain` | Request destination domain |
| `pageDomain` | Top-level page domain; Chrome 145+ required |
| `initiatorDomain` | Request initiator domain; can differ from the page's domain |

Glob `*` matches any sequence. No `?` wildcard, no shell character classes; no fragments or `|`. The pattern is anchored to the whole request URL, including query string. A bare host implies `/`; add `/*` to cover paths. Scheme `*://` matches HTTP and HTTPS. International domains must use Punycode. URL matching is case-sensitive for native Headerly filters; an imported pattern may encode case-insensitivity explicitly.

Domains are hostnames, not full URLs; domain conditions include subdomains. Include URL and Include regex intersect when both are present. With no Include, other enabled filters/scope still constrain requests. With no filters, the tab scope alone applies.

`scope.mode:"tab"` stays bound to the chosen tab ID even when focus moves. Selected tabs/groups/windows form a union, then intersect filters. Empty/expired selected scope matches nothing. Closing a bound tab disables its effect; IDs expire across browser restarts. Group/window membership updates as tabs move. Optional tabGroups permission is used by the UI for group metadata; the command API lists tab group IDs without requesting new permissions.

## Limits, persistence and verification

20 profiles; 100 rows per header/cookie/query/CSP section; 50 filters and 50 redirects per profile; names 256 chars, values 8192, profile names 50, notes 200; aggregate configuration 1.5 million JSON characters. Browser regex/rule quotas also apply; requests may fail compilation before nominal limits. `capabilities` supplies methods/resource types from the running extension.

Known sensitive names (authorization, cookie, token, API key, secret) and Cookie row values are retained only in browser session storage; they are stripped/disabled from persistent state. Arbitrary unknown credential names, comments and URL query secrets are not automatically detected by persistence. Do not use notes or names to store credentials. Tab bindings must be re-established after browser restart.

Chrome-internal pages, other extensions, cached/service-worker responses, browser permissions and other installed extensions can affect observed results. Rule installation alone is not a network assertion. Use a controlled HTTP(S) request from the selected browser tab. The CLI never claims to observe request hits and does not collect browsing history.
