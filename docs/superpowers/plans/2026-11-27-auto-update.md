# Auto-update from GitHub Releases Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Installed copies of Game launcher find new GitHub releases, download quietly, and let the user install with one click from a new launcher menu.

**Architecture:** `electron-updater` reads `latest.yml` published by electron-builder to GitHub Releases. The main process owns update state and exposes it to React over the existing IPC/preload bridge. The top bar swaps its power button for a ⋮ menu with Power off and Update app; a bell appears only when a downloaded update is ready.

**Tech Stack:** Electron 38, React 19, TypeScript, Vite, electron-builder 26, electron-updater 6, Vitest 5, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-11-27-auto-update-design.md`

## Global Constraints

- **Do not commit. The user must explicitly ask for a commit first.** Leave all changes in the working tree; each task ends with `git status --short`, not a commit.
- Build in WSL only; no Node install on the Windows side.
- Windows-only app. Keep `build.productName = 'Game launcher'`, guided NSIS settings, and `app.setName('GameLauncher')` before `app.getPath('userData')` unchanged.
- Never install an update automatically: `autoDownload = true`, `autoInstallOnAppQuit = false`, and `quitAndInstall()` only on an explicit click when state is `ready`.
- Packaged builds only: `!app.isPackaged` must never contact the update feed.
- GitHub repo owner `ErManoj-Sharma`, repo `Game-Launcher`; feed is `latest.yml` on the release.
- No version bump in this change; a release tag drives the published version.
- Escape closes an open launcher menu instead of quitting, matching the existing ⋮ game menu.

## Review Focus

- A new version is published while the user plays: no restart or dialog; after download the Update app row shows a bell and the version — pinned by `updateStateForEvent` and ready-bell tests in Tasks 2 and 3.
- The user clicks Update app when nothing is available: visible "You're up to date." feedback and no bell — pinned by `updateToast` test in Task 2.
- The check fails (offline, 404, bad `latest.yml`): visible error text, no crash, no bell — pinned by error mapping and `updateToast` tests in Task 2.
- Escape with the launcher menu open: menu closes, app does not quit, keyboard nav is disabled — pinned by trigger/menu SSR test in Task 3, `enabled: modal === null && !launcherMenuOpen` in Task 4, typecheck, and the Windows check in Task 5 (no jsdom here, so clicks/keys cannot be unit-tested).
- A stale installed copy (`1.0.0`) has no feed: one manual install of the first update-enabled release is required — documented in Task 1 and verified in the Task 5 handoff.

---

### Task 1: Release plumbing

**Files:**
- Modify: `package.json`, `package-lock.json`
- Create: `.github/workflows/release.yml`
- Modify: `README.md`
- Test: none — configuration only; verified against the real packaged artifact below, not by grepping config text.

**Interfaces:**
- Consumes: existing `build` config in `package.json`, existing `build:electron` script.
- Produces: `build.publish = { provider: 'github', owner: 'ErManoj-Sharma', repo: 'Game-Launcher' }`; `electron-updater` in `dependencies`; `build:electron` bundling it with esbuild; tag-triggered workflow publishing the NSIS installer and `latest.yml`.

- [ ] **Step 1: Confirm the dependency is missing**

Run: `node -e "require.resolve('electron-updater')"`
Expected: FAIL with `Cannot find module 'electron-updater'`. This is the RED observation for the config-only task.

- [ ] **Step 2: Install the updater and configure publishing**

Run `npm install electron-updater@^6` (adds it to `dependencies` and updates `package-lock.json`). Add `publish` under `build` in `package.json` with the exact owner/repo above. Keep `build:electron` bundling `electron-updater` with esbuild (no external flag): the existing `files` filter excludes all `node_modules` from `app.asar`, so an external runtime import would fail in the packaged app.

- [ ] **Step 3: Create the release workflow**

Create `.github/workflows/release.yml` with: `on: push: tags: ['*.*.*', 'v*.*.*']`; `permissions: contents: write`; steps `actions/checkout@v4`, `actions/setup-node@v4` (Node 22, npm cache), a guard comparing `${GITHUB_REF_NAME#v}` with `node -p "require('./package.json').version"` that fails on mismatch, `npm ci`, `npm run build:app`, and `npx electron-builder --win --publish always` with `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`. No Mac/Linux jobs.

- [ ] **Step 4: Document the release path**

Append a README section: bump `package.json`, commit, push tag `1.0.1` (or `v1.0.1`); CI publishes the installer and `latest.yml`; note that installs from `1.0.0` need **one manual install** of the first update-enabled release, and that later releases update in-app.

- [ ] **Step 5: Verify the real packaged output**

Run an NSIS packaging build (on WSL, via the Docker `electronuserland/builder:wine` command in README) and inspect `release/win-unpacked/resources/app-update.yml`.
Expected: the file exists and names provider `github`, owner `ErManoj-Sharma`, repo `Game-Launcher`. A `--dir`-only build does not write it; the NSIS target does. This proves electron-builder generated a usable update feed config from the real build rather than from source text.

- [ ] **Step 6: Record status; do not commit**

Run: `git status --short`. Leave changes unstaged/uncommitted unless the user explicitly asks.

---

### Task 2: Update state and IPC

**Files:**
- Create: `src/update-state.ts`, `electron/updates.ts`
- Modify: `src/types.ts`, `electron/main.ts`, `electron/preload.ts`
- Test: `test/update-state.test.ts`

**Interfaces:**
- Consumes: Task 1's `electron-updater` dependency.
- Produces: `UpdateStatus = 'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date' | 'error'`; `UpdateState { status: UpdateStatus; version?: string; error?: string }`; `UpdateEvent` with types `checking`, `available { version }`, `downloaded { version }`, `not-available`, `error { message }`; `initialUpdateState`; `updateStateForEvent(event: UpdateEvent): UpdateState`; `updateToast(state: UpdateState): string | null`; from `electron/updates.ts`: `getUpdateState(): UpdateState`, `initUpdates(getWindow: () => BrowserWindow | null): void`, `checkForUpdates(): Promise<UpdateState>`, `installUpdate(): void`; API methods `getUpdateState`, `checkForUpdates`, `installUpdate`, `onUpdateState`; IPC channels `updates:getState`, `updates:check`, `updates:install`, `updates:state`.

- [ ] **Step 1: Write the failing tests**

Create `test/update-state.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { initialUpdateState, updateStateForEvent, updateToast } from '../src/update-state'

describe('update state', () => {
  it('starts idle with no bell and no message', () => {
    expect(initialUpdateState).toEqual({ status: 'idle' })
    expect(updateToast(initialUpdateState)).toBeNull()
  })

  it('reports checking, downloading and ready with the new version', () => {
    expect(updateStateForEvent({ type: 'checking' })).toEqual({ status: 'checking' })
    expect(updateStateForEvent({ type: 'available', version: '1.0.1' })).toEqual({
      status: 'downloading',
      version: '1.0.1',
    })
    expect(updateStateForEvent({ type: 'downloaded', version: '1.0.1' })).toEqual({
      status: 'ready',
      version: '1.0.1',
    })
  })

  it('reports no update and failures without a bell', () => {
    expect(updateStateForEvent({ type: 'not-available' })).toEqual({ status: 'up-to-date' })
    expect(updateStateForEvent({ type: 'error', message: 'offline' })).toEqual({
      status: 'error',
      error: 'offline',
    })
    expect(updateToast({ status: 'error', error: 'offline' })).toBe('offline')
  })

  it('gives manual check results a visible message', () => {
    expect(updateToast({ status: 'ready', version: '1.0.1' })).toBe(
      'Update 1.0.1 is ready — click Update app to install.'
    )
    expect(updateToast({ status: 'up-to-date' })).toBe("You're up to date.")
  })
})
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run test/update-state.test.ts`
Expected: FAIL — cannot resolve `../src/update-state`.

- [ ] **Step 3: Implement the pure state module**

Create `src/update-state.ts` with the exact types and three exports from the Interfaces block. `updateStateForEvent` maps each event to the asserted state; `updateToast` returns the asserted strings for `ready`, `up-to-date`, and `error`, and `null` for `idle` / `checking` / `downloading`.

- [ ] **Step 4: Implement the main-process updater**

Create `electron/updates.ts`: hold one module-level `state` initialized to `initialUpdateState`; `publish(next)` stores it and sends `updates:state` to `getWindow()?.webContents`. `initUpdates` registers listeners once: `checking-for-update` → `checking`; `update-available` → `available` with `info.version`; `update-downloaded` → `downloaded` with `info.version`; `update-not-available` → `not-available`; `error` → `error` with the error message. When `!app.isPackaged`, set no autoUpdater options and make `checkForUpdates` return the current state without network access. Otherwise set `autoUpdater.autoDownload = true` and `autoUpdater.autoInstallOnAppQuit = false`. `checkForUpdates` awaits `autoUpdater.checkForUpdates()`, catches failures into an `error` state, and returns the resulting state. `installUpdate` calls `autoUpdater.quitAndInstall(false, true)` only when `state.status === 'ready'`.

- [ ] **Step 5: Wire IPC and preload**

In `electron/main.ts`, import the four functions from `./updates`; in `app.whenReady()` call `initUpdates(() => win)` after `createWindow()`. In `registerIpc()`, add handlers for `updates:getState`, `updates:check`, and `updates:install` that delegate to those functions. In `src/types.ts`, import `UpdateState` from `./update-state` and add the four API methods from the Interfaces block to `Api`. In `electron/preload.ts`, implement `getUpdateState`, `checkForUpdates`, `installUpdate` with `ipcRenderer.invoke`, and `onUpdateState(cb)` with `ipcRenderer.on('updates:state', (_e, state) => cb(state))`.

- [ ] **Step 6: Run tests and typecheck**

Run: `npx vitest run test/update-state.test.ts && npm run typecheck`
Expected: 4 tests PASS and clean typecheck.

- [ ] **Step 7: Record status; do not commit**

Run: `git status --short`. Leave changes uncommitted unless the user explicitly asks.

---

### Task 3: Launcher menu UI

**Files:**
- Modify: `src/components/TopBar.tsx`
- Test: `test/update-menu.test.tsx`

**Interfaces:**
- Consumes: `UpdateState` and `initialUpdateState` from `src/update-state.ts`.
- Produces: `TopBarProps` with `onQuit: () => void`, `menuOpen: boolean`, `onMenuOpenChange: (open: boolean) => void`, `update: UpdateState`, `onCheckUpdate: () => void`, `onInstallUpdate: () => void`.

- [ ] **Step 1: Write the failing tests**

Create `test/update-menu.test.tsx`:

```tsx
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TopBar } from '../src/components/TopBar'
import { initialUpdateState } from '../src/update-state'

const render = (menuOpen: boolean, update = initialUpdateState) =>
  renderToStaticMarkup(
    <TopBar
      onQuit={() => {}}
      menuOpen={menuOpen}
      onMenuOpenChange={() => {}}
      update={update}
      onCheckUpdate={() => {}}
      onInstallUpdate={() => {}}
    />
  )

describe('launcher menu', () => {
  it('replaces the power button with a menu trigger', () => {
    const html = render(false)
    expect(html).toContain('aria-label="Launcher menu"')
    expect(html).toContain('aria-haspopup="menu"')
    expect(html).toContain('aria-expanded="false"')
    expect(html).not.toContain('aria-label="Quit launcher"')
    expect(html).not.toContain('Power off')
  })

  it('offers Power off and Update app when open', () => {
    const html = render(true)
    expect(html).toContain('aria-expanded="true"')
    expect(html).toContain('role="menu"')
    expect(html).toContain('Power off')
    expect(html).toContain('Update app')
    expect(html).not.toContain('Update available')
  })

  it('shows a bell and version only when the update is ready', () => {
    const html = render(true, { status: 'ready', version: '1.0.1' })
    expect(html).toContain('Update available — 1.0.1')
    expect(html).toContain('aria-label="Update available"')
  })
})
```

- [ ] **Step 2: Run the test to see it fail**

Run: `npx vitest run test/update-menu.test.tsx`
Expected: FAIL — no `Launcher menu`, no `Power off`, TypeScript props missing.

- [ ] **Step 3: Build the controlled menu**

In `src/components/TopBar.tsx`, keep the clock and branding unchanged. Replace the quit button with a ⋮ trigger using `aria-label="Launcher menu"`, `aria-haspopup="menu"`, `aria-expanded={menuOpen}`, calling `onMenuOpenChange(!menuOpen)`. Render the menu only when `menuOpen`, with `role="menu"` and rows `Power off` and `Update app`; Power off closes the menu then calls `onQuit`; Update app closes the menu then calls `update.status === 'ready' ? onInstallUpdate() : onCheckUpdate()`. Mirror `PlayButton`'s outside-click (`mousedown`) and capture-phase Escape handling so Escape closes the menu without quitting; call `onMenuOpenChange(false)` in the cleanup. When `update.status === 'ready'`, show a bell SVG with `aria-label="Update available"` and the text `Update available — {update.version}` in the row, and a small dot on the trigger. Show `Checking…` / `Downloading…` as the row label while those states are active; otherwise `Update app`.

- [ ] **Step 4: Run tests and typecheck**

Run: `npx vitest run test/update-menu.test.tsx && npm run typecheck`
Expected: 3 tests PASS and clean typecheck.

- [ ] **Step 5: Record status; do not commit**

Run: `git status --short`. Leave changes uncommitted unless the user explicitly asks.

---

### Task 4: App wiring

**Files:**
- Modify: `src/App.tsx`
- Test: none new (Task 3 covers the menu; Task 2 covers state and messages)

**Interfaces:**
- Consumes: `TopBarProps` from Task 3; `initialUpdateState`, `UpdateState`, `updateToast` from Task 2; `window.api.getUpdateState`, `checkForUpdates`, `installUpdate`, `onUpdateState` from Task 2.

- [ ] **Step 1: Add update state and subscriptions**

In `src/App.tsx`, add `const [update, setUpdate] = useState<UpdateState>(initialUpdateState)` and `const [launcherMenuOpen, setLauncherMenuOpen] = useState(false)`. In a mount effect, call `window.api.getUpdateState().then(setUpdate)` and `window.api.onUpdateState(setUpdate)`; include cleanup only if the API offers an unsubscribe (it does not).

- [ ] **Step 2: Handle Update app clicks**

Add `const checkUpdate = async () => { const next = await window.api.checkForUpdates(); setUpdate(next); const message = updateToast(next); if (message) setToast(message) }`. Pass `onCheckUpdate={() => void checkUpdate()}` and `onInstallUpdate={() => window.api.installUpdate()}` to `TopBar`. Keep `onQuit={() => void window.api.quit()}`.

- [ ] **Step 3: Disable keyboard nav while the menu is open**

Change `useKeyboardNav`'s `enabled` from `modal === null` to `modal === null && !launcherMenuOpen`, and pass `menuOpen={launcherMenuOpen}` / `onMenuOpenChange={setLauncherMenuOpen}` to `TopBar`.

- [ ] **Step 4: Verify the whole suite**

Run: `npx vitest run && npm run typecheck && npm run build`
Expected: all tests pass (existing 30 + 4 + 3 = 37), clean typecheck, clean Vite build.

- [ ] **Step 5: Record status; do not commit**

Run: `git status --short`. Leave changes uncommitted unless the user explicitly asks.

---

### Task 5: Windows package verification and handoff

**Files:** none (verification only)

- [ ] **Step 1: Rebuild the Windows app**

Run: `npm run package:win`
Expected: exit 0 and `release/win-unpacked/Game launcher.exe` rebuilt.

- [ ] **Step 2: Hand off for Windows verification**

Ask the user to install/run the built app on Windows and check: top-right ⋮ opens; Power off still quits; Escape closes the menu without quitting; Update app with no update shows "You're up to date."; after a real release is published, a bell appears on Update app and one click applies the update without a second installer. Explain the one-time manual install needed for copies installed from `1.0.0`.

- [ ] **Step 3: Final status**

Run: `git status --short`. Report what changed and that nothing was committed.
