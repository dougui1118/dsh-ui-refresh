# dsh-ui-refresh

An interface refresh bundle for the [DeepSeek Harness](https://github.com/deepseek-ai) Web GUI.
It keeps the host's own components and replaces only the chrome around them: the app
content card, the workspace toolbar, the sidebar footer navigation, and the session rows
(giving every row a delete action).

## What changes

- The surrounding layout is re-drawn: content card, workspace toolbar, sidebar footer
  navigation groups (Plugins / Automations / Workbench / Enter AI / More).
- Every session row in the sidebar gets a **Delete** action, in both Chinese and English
  locales.
- Nothing of the host's own views is reimplemented — only the chrome is wrapped around them.

## Halves

DSH bundles are split into a host half and a browser half; this repository keeps the
conventional layout:

| File | Role |
| --- | --- |
| `index.js` | Host half. Registers the authenticated `POST /api/ui-refresh/session-delete` route and owns the one operation the browser cannot do itself: removing a stored session. |
| `client.js` | Browser half. Replaces the surrounding chrome and renders the delete affordance; loaded through `window.__ModuleLoader__`. |
| `cordis.patch.yml` | Bundle patch that inserts this plugin into the profile's loader tree. |
| `locale/*.json` | UI strings. |
| `icon.svg` | Plugin icon shown by the DSH plugin manager. |

## How session deletion works

A live session cannot be unlinked safely while its writer still owns the log file, so the
host half distinguishes the two cases:

- **Live session** — archived through the workspace registry (which stops its running work),
  remembered in a tombstone set, then purged when its agent is disposed or on the next launch.
- **Cold session** — its directory is removed immediately.

The tombstone set is persisted to `$DSH_HOME/.dsh-ui-refresh-deletions.json`, so a deletion
that could not finish in the previous run is retried on the next start. Any path that is not
exactly `<sessions>/<sessionId>/` is refused: the host never deletes on a path fragment.

## Notes

- Windows may keep a handle on a session log for a moment after disposal, so the purge is
  retried for up to 20 seconds before it gives up and leaves the tombstone for the next launch.
- Deleting a session is destructive and has no undo. Completed work in a deleted session's
  transcript is not recoverable.
- The bundle is installed into a DSH profile like any other bundle (it appears in
  `dsh.profile.bundles`). Its package name is `@local/dsh-ui-refresh` because it is developed
  as a local link rather than published to a registry.
