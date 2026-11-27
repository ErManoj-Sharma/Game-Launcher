# Short design: self-update from GitHub Releases + launcher menu

## Goal

When a new version is published on GitHub, installed copies find it, download it quietly, and let the user install it by choice — no manual download or installer run. Replace the top-right power-off button with a launcher menu holding **Power off** and **Update app**, with a bell indicator on Update app when a downloaded update is ready.

## Decisions (confirmed with user)

- Release source: GitHub Releases on version tags, like the existing `1.0.0` release.
- Install timing: never automatic. App downloads in the background, then waits for one click.
- Discovery: a bell on the Update app menu option when an update is ready; the menu trigger also gets a small bell dot so it is visible without opening the menu.
- User stays in control: Power off and the Escape key still work; an open launcher menu closes on Escape instead of quitting.
- Updater engine: `electron-updater` with electron-builder's `github` publisher. No hand-rolled GitHub API/download/install logic.

## Release pipeline

- `package.json`: add `electron-updater` to `dependencies`; add `build.publish = { provider: 'github', owner: 'ErManoj-Sharma', repo: 'Game-Launcher' }`.
- Electron build script: mark `electron-updater` as an esbuild external so it is loaded from packaged production `node_modules` (electron-builder copies these automatically).
- `.github/workflows/release.yml`: trigger on version tags (`*.*.*` and `v*.*.*`); verify the tag matches `package.json` version; `npm ci`, build, then `electron-builder --win --publish always` with `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}` and `contents: write` permission. That uploads the NSIS installer plus `latest.yml`, which is the update feed `electron-updater` reads.
- Release procedure: bump `package.json`, commit, push a tag (e.g. `1.0.1`). No local Mac/Linux host and no self-hosted feed.

## App-side update flow

- New `electron/updates.ts` owns the `electron-updater` singleton. Packaged builds only; dev builds skip checks.
- `autoDownload = true`, `autoInstallOnAppQuit = false`.
- On startup: check quietly. Progress is reported to the renderer as `updates:state` events:
  `checking` → `downloading` → `ready` (with version), or `up-to-date` / `error`.
- IPC/preload additions: `getUpdateState()`, `checkForUpdates()`, `installUpdate()`, `onUpdateState(cb)`.
- Clicking **Update app**:
  - when state is `ready` → `quitAndInstall()` immediately (one click, NSIS does the rest);
  - otherwise → trigger a manual check and report the result through the existing toast (`You're up to date.`, `Update found, downloading…`, or a failure message).
- `app.isPackaged` guard means `npm start` / dev tooling never contacts GitHub.

## UI changes

- `TopBar`: replace the power button with a ⋮ trigger (`aria-haspopup="menu"`, `aria-expanded`) opening a small menu with **Power off** and **Update app**, mirroring `PlayButton`'s dropdown pattern (outside click, Escape closes without quitting).
- Update app row shows a bell icon + `Update available — <version>` when ready; otherwise plain `Update app` (and a `Checking…`/`Downloading…` label while busy).
- `App` tracks update state and launcher-menu open state; global keyboard nav is disabled while that menu is open (same as modals). Power off still calls `window.api.quit()`.
- No forced restart, no modal, no blocking dialog.

## Tests

- SSR component tests: menu trigger and both rows render; bell/"Update available" appears only when the update is ready; power-off control is gone from the top bar.
- Config tests: `build.publish` points at this repo, `electron-updater` is a runtime dependency, and the workflow triggers on tags and uses `--publish always`.
- Typecheck, build, and Windows package verification. Live download/install needs a real published release and a manual Windows check.

## Known limits / non-goals

- Copies installed from `1.0.0` have no updater feed baked in: they need one manual install of the first update-enabled release (e.g. `1.0.1`). Every later release updates in-app.
- No code signing; Windows SmartScreen behavior stays the same as today's installer.
- No delta/progress UI, release notes screen, beta channels, or updates on non-Windows builds.
- No version bump in this change; the release tag drives the published version.
