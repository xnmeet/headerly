# Setup and recovery

Requires Headerly 1.10.0+, Node.js 18+, macOS or Linux, and Chrome/Chromium. Older published builds do not support this API. Windows transport is not implemented.

One-time registration, using the **actual installed Headerly extension ID** from `chrome://extensions` or a trusted local extension inventory:

```sh
node <skill-directory>/scripts/headerly.cjs install --extension-id ACTUAL_EXTENSION_ID
```

This creates an absolute-path launcher/host under `~/.headerly` and registers `com.headerly.agent` in Chrome's per-user NativeMessagingHosts directory. No administrator access or npm install is needed. Do not use an ID guessed from another user's unpacked build. `--browser chromium` and `--browser chrome-testing` select other browsers. `--manifest-dir PATH` is for custom/test installations.

For Chrome launched with a custom `--user-data-dir`, use `--manifest-dir <user-data-dir>/NativeMessagingHosts`. Chrome for Testing before version 146 uses Chrome's default registration directory; use `--browser chrome` for those older builds.

Reload the updated extension once after installing the host. Chrome launches it, the service worker connects, and `connections` reports a random connection ID plus extension version. After setup all configuration operations are CLI-only; popup/overlay does not need to be opened. The bridge keeps Chrome's extension service worker alive while connected; when Chrome closes, the host exits. Non-agent users without a registered host get one failed connection attempt on worker startup, no polling or daemon.

The installer copies the current CLI into the host directory. Re-run installation after updating this skill's transport code or moving/removing its Node binary. Reconnect by reloading Headerly. This first version does not remotely trigger an extension reload.

`HEADERLY_HOME` overrides the local bridge directory for isolated testing. The installer embeds this directory and the current absolute Node path in its launcher. Run CLI with the same environment. Keep its path short because Unix sockets have platform path-length limits.

## Troubleshooting

- No connections: Chrome must be running, updated Headerly loaded, host registered for the right browser and extension ID. Install before reloading; installation alone cannot wake an old disconnected worker.
- Several connections: use the user's intended Chrome profile. `connections` returns opaque IDs; `--connection ID` routes deterministically. `tabs.list` can distinguish origins; don't blindly choose the first connection.
- Host exited/crashed: at most three retries for transient disconnections per worker lifetime; reload Headerly if still disconnected. No retry loop when the host is missing or disallowed.
- Old revision: re-read and reconcile. Do not reinstall to bypass revision checks.
- Timeout: replay the identical envelope with the same ID within the receipt window, or inspect status. A command already queued in Chrome may still complete. Do not let a second model retry an add with a fresh ID without checking its outcome.
- Large response: use profile.get for metadata, profile.rows for bounded pages, and profile.value for one field in chunks. Whole-profile reveal is no longer supported.
- Protocol upgrade: require capabilities.apiRevision >= 2. Reload the updated extension before using guarded commits or temporary sessions; do not bypass them on an older build.

To disable agent access, remove this host's registration manifest for the relevant browser and reload Headerly. To uninstall entirely, stop connected hosts by closing/reloading the extension after removing the manifest, then remove `~/.headerly`. Do not delete the user's Chrome profile or Headerly configuration. Other local users lack access to the 0700 directory / 0600 sockets; other processes running as the same user can call the API.

References: [Chrome Native Messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging), [service worker lifetime](https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle).
