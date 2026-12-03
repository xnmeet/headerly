Headerly 1.9.1 · React + shadcn/ui

Install
1. Extract Headerly-1.9.1.zip.
2. Open chrome://extensions (or edge://extensions).
3. Enable Developer mode and choose Load unpacked.
4. Select this extension folder and pin Headerly to the toolbar.

Start
Open an HTTP or HTTPS page. Enter a header name and value, then press Enter
or leave the row. Changes apply to subsequent requests; refresh the page
manually. The top switch pauses or resumes all changes.

Controls
Page overlay is the default opening mode. More actions > Opening mode switches
between Page overlay and Browser popup; existing preferences are preserved.
The overlay closes on outside click, Escape, tab switch or window focus loss,
and saves edits before closing. Protected pages use the native popup.
The popup is 560 × 480px with Chinese / English labels and a compact rounded theme.
The expand icon opens the fullscreen editor with profile search and section navigation.
Use the left profile rail to switch profiles. Use + inside Request or
Response / Cookie to add a row. The top + menu also offers Query, Redirect, CSP
and Paste headers. Use + beside Filters to add filtering conditions.
Section checkboxes select all rows; a dash indicates mixed selection.
The Applies to menu chooses all tabs, the source tab, or selected tabs/groups/windows.
Selections are combined; an empty selection changes no requests. Group titles need
the optional tabGroups permission. Browser restart and import require rebinding.
Group/window membership updates are asynchronous; refresh after rules update.
Only the active profile runs. Profiles are never stacked.
Row actions offer Set, Append, Remove and a note. Delete directly from the row.
Deletion is silent. Icon controls use compact tooltips without arrows.
Profile actions offer rename, duplicate and delete. The main menu offers
JSON import, export and help.

Cookie
+ > Cookie creates name/value rows. New Cookie groups default to Append, preserving
browser cookies; Replace all replaces the complete Cookie header. Older profiles
keep their original replacement mode. Appending may produce duplicate names.
Cookie storage is not changed. Pause or delete the rows to restore normal requests.
Cookie names are case-sensitive; empty values are valid. Do not enable a raw
Cookie request header and Cookie rows together. Values are masked, session-only
and removed from exports. Reload the extension after upgrading to enable this feature.

Language
More actions > Language offers Follow browser, 中文 and English. The selection
is remembered locally and synchronized across popups. Labels, tooltips, errors,
notifications and toolbar status follow the selection. User-authored names and
values are never translated. Section titles use the system sans-serif font.
The popup retains the Headerly wordmark and the toolbar retains the H icon.

Header history
Name blur, Enter and history selection record valid header names locally.
Request and Response share six recent names, with case-insensitive LRU
eviction. Values are never stored in history. Empty lists stay hidden.

Storage
Ordinary profiles stay on this device. Authorization, Cookie and values
whose names contain Token, API Key or Secret are session-only. Restarting
the browser clears these values and disables the affected rows.
JSON export removes sensitive values. Imported profiles start paused.
Closing a bound tab pauses its profile. No analytics or cloud sync.

Compatibility
Chrome / Edge Manifest V3. Protected pages are excluded. Cached and
service-worker responses may bypass network rules. Basic ModHeader JSON is supported;
unsupported rules and scopes are rejected. Env version-1 JSON/JSON5 public rules
are supported, with imports paused and ephemeral scopes expired. Enabled unsupported
rules are rejected; internal environment integrations and Mock are not supported.
Include/Exclude regex use RE2. Same-type includes are OR; different types are AND.
Complex regex/redirect combinations keep previous rules instead of widening scope.
Firefox and Safari are not supported.
Page-domain filters require Chrome 145 or newer.
