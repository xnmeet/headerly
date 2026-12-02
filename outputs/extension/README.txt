Headerly 1.8.1 · React + shadcn/ui

Install
1. Extract Headerly-1.8.1.zip.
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
The popup is 500 × 480px with Chinese / English labels and a compact rounded theme.
Use the left profile rail to switch profiles. Use + inside Request or
Response / Cookie to add a row, and Add at the top for responses, cookies or filters.
Section checkboxes select all rows; a dash indicates mixed selection.
The tab icon limits changes to the current page. The globe menu adds filters.
Row actions offer Set, Append, Remove and a note. Delete directly from the row.
Deletion is silent. Icon controls use compact tooltips without arrows.
Profile actions offer rename, duplicate and delete. The main menu offers
JSON import, export and help.

Cookie
Add > Cookie creates name/value rows. Enabled pairs replace the entire Cookie
request header within the profile scope. Existing browser cookies are not merged
or changed in storage. Pause or delete the rows to restore normal request cookies.
Cookie names are case-sensitive; empty values are valid. Do not enable a raw
Cookie request header and Cookie rows together. Values are masked, session-only
and removed from exports. Reload the extension after upgrading to enable this feature.

Language
More actions > Language offers Follow browser, 中文 and English. The selection
is remembered locally and synchronized across popups. Labels, tooltips, errors,
notifications and toolbar status follow the selection. User-authored names and
values are never translated. English section titles use dot-matrix lettering; Chinese uses the system font.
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
service-worker responses may bypass network rules. ModHeader JSON,
Firefox and Safari are not supported in this build.
