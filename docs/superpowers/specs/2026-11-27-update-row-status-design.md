# Update row status and installed version design

## Intent

The launcher menu's **Update app** row should say when the app is already up to date and always show the installed app version, so the user can tell at a glance what is installed without leaving the menu.

## Goals

- Show `Up to date · <installed version>` after a check finds no update.
- Show the installed version in the row for idle, checking, downloading, error, and ready states.
- Keep the row clickable in every state: up to date re-checks, ready installs.
- Keep the existing ready-state bell and new-version text.

## Non-goals

- No toast wording change; the manual-check toast stays "You're up to date."
- No version bump, no release-flow changes, no commits.
- No new menu rows or settings.

## Constraints

- Existing update state/IPC/preload architecture stays as-is.
- `app.setName('GameLauncher')` stays before `app.getPath('userData')`.
- Dev builds keep skipping update network calls.
- `autoDownload = true`, `autoInstallOnAppQuit = false`, install only on explicit click when ready.

## Approaches

1. **Chosen:** main adds `currentVersion` to `UpdateState` using `app.getVersion()`. One authoritative source that follows the packaged app version automatically; costs one optional field and a small merge helper.
2. Renderer imports `package.json` directly. Fewer IPC changes, but the bundled value can drift from the installed app's reported version.
3. Separate `getAppVersion` IPC channel. Cleaner separation, but extra plumbing for one string.

## Design

- `src/update-state.ts` gains optional `currentVersion` on `UpdateState` and a pure `withCurrentVersion(state, version)` helper.
- `electron/updates.ts` calls `withCurrentVersion(next, app.getVersion())` before storing/publishing state, including on `initUpdates` before the dev-build early return so dev builds show the version too.
- `src/components/TopBar.tsx` derives the row label:
  - idle/error: `Update app · <version>`
  - checking: `Checking… · <version>`
  - downloading: `Downloading <new version> · <version>`
  - up to date: `Up to date · <version>`
  - ready: bell plus `Update available — <new version>` and `installed <version>`
- When `currentVersion` has not arrived from IPC yet, the suffix is omitted rather than showing a placeholder.
- Row actions are unchanged: click while ready installs; any other click checks.

## Tests

- Extend `test/update-menu.test.tsx` with up-to-date and ready states that include `currentVersion`.
- Extend `test/update-state.test.ts` with a `withCurrentVersion` test.
- Re-run the full suite, typecheck, build, and Windows package check.
