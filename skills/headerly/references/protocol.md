# Headerly Agent Protocol — API revision 2

Envelope `v:1` is unchanged; require `capabilities.data.apiRevision >= 2`. Revision 2 intentionally removes whole-profile reveal and unpreviewed application. Older clients must migrate rather than bypass these guards.

```json
{"v":1,"id":"unique-request-id","op":"change.commit","expectedRevision":8,"params":{"planToken":"token-returned-by-prepare","resume":true}}
```

Success: `{"v":1,"id":"...","ok":true,"revision":9,"data":{...}}`.
Failure: `{"v":1,"id":"...","ok":false,"revision":9,"error":{"code":"...","message":"...","details":{"path":"edits.0.row.op","allowed":["set","append","remove"]}}}`.

Write revisions are exact; requests serialize with popup edits. `schema` returns compact required/optional fields for common operations. Unknown keys, non-string values, invented enum names, contradictory scope fields and oversized messages are rejected. IDs must come from observed results.

## Operations

| Operation | Params | Result / effect |
|---|---|---|
| `capabilities`, `status`, `profiles.list` | `{}` | Compact discovery and runtime metadata |
| `schema` | `operation` | Compact template for a common operation |
| `tabs.list` | optional `origin`, `windowId`, `offset`, `limit` | Paginated `items`, `total`, `nextOffset`; title/path exclude query and fragment; active/focused-window flags |
| `profile.get` | `profileId` | Metadata, scope, section row counts; no values or committed snapshot |
| `profile.rows` | `profileId`, `section`; optional `offset`, `limit`, `atRevision` | Paginated row IDs and short previews |
| `profile.value` | `profileId`, `section`, `rowId`, `field`; optional `offset`, `limit`, `atRevision` | One exact field's `text`, `totalCharacters`, `nextOffset` |
| `change.prepare` | `profileId`, optional `fields`, `edits`; revision required | Validate candidate without persistence; return `planToken`, warnings, edit summary and prospective rule count |
| `change.commit` | `planToken`, optional `resume`; revision required | Atomically install the exact prepared candidate; preserve previous draft/runtime on rejection |
| `session.start` | `name`, `tabId`, `request`; optional `include`; revision required | Create and apply temporary request-header profile bound to one live tab; return `sessionId` |
| `session.end` | `sessionId`; revision required | Restore original committed runtime and remove temporary profile if state is unchanged |
| `session.list` | `{}` | Bounded active/pending/ended session metadata for recovery |
| `rules.explain` | `url`, `type`, `tabId`; optional lowercase `method`, `initiator`, `topUrl` | Chrome match simulation of installed rules; unpacked builds only, never network proof |
| `profile.create` | `name`; revision required | Empty draft profile with empty selected-tab scope |
| `profile.patch` | `profileId`, optional `fields`, `edits`; revision required | Advanced draft-only patch; never applies |
| `profile.validate` | `profileId`, optional `includeDraft` | Validate and preview saved draft, return token; dirty drafts require explicit `includeDraft:true` |
| `profile.apply` | `profileId`, `planToken`, optional `resume`; revision required | Apply exact validated draft; no tokenless apply |
| `profile.delete` | `profileId`; revision required | Delete inactive profile only |
| `runtime.select` | `profileId`, `paused`; revision required | Advanced manual switch/pause using committed snapshot, never draft |

`start --file PATH` and `prepare --file PATH` CLI aliases obtain current revision and execute the corresponding operation. Generic `call OP` accepts `--params JSON`, `--file PATH`, or `--stdin`; `--revision N`, `--request-id ID`, `--connection ID` select guards/routing. `send --stdin` accepts the complete envelope. No implicit write retries. CLI exits nonzero on failure.

## Precise edits

`fields`: `name`, the seven `sectionOn` booleans, `cookieMode` (`replace`/`append`), and `scope`. Scope fully replaces the old restriction; incompatible fields are rejected:

```json
{"mode":"all"}
{"mode":"tab","tabId":123}
{"mode":"selected","tabs":[123],"groups":[],"windows":[]}
```

`edits`: ordered array, max 200. Adds append and generate IDs; updates merge supplied fields only; moves use a zero-based destination index. Sections: request, response, cookie, query, csp, redirects, filters.

```json
{"section":"request","action":"add","row":{"name":"X-Test","value":"one","op":"set","enabled":true}}
{"section":"request","action":"update","id":"observed-row-id","row":{"value":"two"}}
{"section":"request","action":"move","id":"observed-row-id","index":0}
{"section":"request","action":"delete","id":"observed-row-id"}
```

Header/Cookie/Query/CSP rows: name, value, op, enabled, comment. Redirects: from, to, mode (exact/text/regex), enabled, comment. Filters: type, value, enabled. See rules.md for per-section enums and behavior. Changing filtersOn to false removes filtering constraints, not header execution.

`change.prepare` rejects a target with pending semantic draft changes. It retains up to eight in-memory plans for two minutes; worker restart invalidates them. Any global revision change invalidates a plan. The preview is an operation summary with no raw values. An invalid plan does not write any draft. For an intentional existing draft application, inspect rows first, then validate with includeDraft:true. Do not use that switch to bypass review.

## Reads and large JSON

No full configuration export/replacement exists. profile.get is a small summary. Row pages default 20/max 50; ordinary value previews cap at 160 characters with length/truncation metadata. Known credentials, Cookie, filters, redirect URLs and notes are masked. Arbitrary names can still contain sensitive data; masking is not a complete secret detector. Explicit profile.value retrieves only value/from/to/comment for one row, default 512/max 2048 characters. Subsequent pages should carry atRevision; stale reads fail rather than combine mismatched snapshots.

Transport and CLI input cap: 512 KiB. Files are size-checked before parsing; stdin is read with the same bound. Split draft edits into batches, validate the complete draft once, then apply. Never replace live rules with an incomplete batch. Input must be strict JSON, not Markdown, JSON5, cURL or shell text.

## Replays and recovery

Write request ID + content hash + receipt are stored in browser session storage, bounded to the latest 32 requests for 15 minutes. An identical retry returns the original result with replayed:true, including the original revision (which may no longer be current). Reusing an ID with different content fails. A persisted pending entry with no response returns OUTCOME_UNKNOWN and cannot execute twice. Receipts expire and do not survive browser restart; inspect current state before retrying outside this window. Read/prepare requests are not deduplicated.

Temporary session records hold original profile ID, committed fingerprint, pause state and expected revision; no credential snapshot is copied into metadata. Any intervening configuration revision stops automatic restoration, including user edits, tab closure or switching profiles. session.end restores the committed runtime without applying the original pending draft. Inspect session.list after interruption; use advanced manual recovery only after reconciling the user's current state. Up to 16 records are retained in browser session storage; nested sessions are rejected.

Errors identify code and, where possible, path or section/rowId/field. Important codes: PENDING_DRAFT, PLAN_EXPIRED, PLAN_TARGET_MISMATCH, REVISION_CONFLICT, SESSION_CONFLICT, REQUEST_ID_REUSED, OUTCOME_UNKNOWN, INVALID_HEADER_NAME, INVALID_HEADER_VALUE, UNSUPPORTED_APPEND, INVALID_REGEX, UNKNOWN_FIELD, TOO_LARGE, CAPABILITY_UNAVAILABLE. A transport timeout is an unknown outcome. No auto-retry with a fresh ID.

The socket is private to the OS user; Native Messaging allowlists the installed extension. No network listener or web-page message bridge. Chrome must be running. A running flag / installed rule count is not a count of server-verified requests.
