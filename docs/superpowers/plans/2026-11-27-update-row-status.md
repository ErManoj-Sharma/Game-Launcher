# Update Row Status Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Make the launcher menu's Update app row show the installed version and say when the app is already up to date.

**Architecture:** The main process adds `currentVersion` from `app.getVersion()` to the existing update state before storing and publishing it. React derives the row label from that state; no new IPC channel or menu action is introduced.

**Tech Stack:** Electron 38, React 19, TypeScript, Vitest 5, electron-updater 6.

**Spec:** `docs/superpowers/specs/2026-11-27-update-row-status-design.md`

## Global Constraints

- **Do not commit. The user must explicitly ask first.** Leave all changes in the working tree.
- Build in WSL only; Windows runtime checks stay with the user.
- Keep `app.setName('GameLauncher')` before `app.getPath('userData')`.
- Keep dev builds (`!app.isPackaged`) out of the update network path.
- Keep `autoDownload = true`, `autoInstallOnAppQuit = false`, and install only on an explicit click when status is `ready`.
- Do not change toast wording or the release workflow.
- Omit the version suffix until `currentVersion` arrives from IPC; never show a placeholder.

## Review Focus

- A manual check finds no update: the row reads `Up to date · 1.0.0`, shows no bell, and remains clickable — pinned by the up-to-date test in Task 2 and the unchanged `choose(onCheckUpdate)` wiring.
- A download finishes: the row keeps its bell and `Update available — 1.0.1`, and now adds `installed 1.0.0` — pinned by the ready test in Task 2.
- Checking, downloading, or error states: the row keeps its existing wording and adds the installed version without claiming an update is ready — pinned by the status-label test in Task 2.
- First render before IPC responds: `currentVersion` is absent, so the row renders `Update app` with no placeholder or crash — pinned by the missing-version test in Task 2.
- Dev build: version still appears but no feed is contacted — pinned by `withCurrentVersion` running before the dev early return in Task 1, typecheck, and the Windows/dev check in Task 3.

---

### Task 1: Carry the installed version in update state

**Files:**
- Modify: `src/update-state.ts`, `electron/updates.ts`
- Test: `test/update-state.test.ts`

**Interfaces:**
- Consumes: existing `UpdateState`, `initialUpdateState`, and `updateStateForEvent` from `src/update-state.ts`; `app.getVersion()` in the Electron main process.
- Produces: optional `UpdateState.currentVersion: string`; pure `withCurrentVersion(state: UpdateState, version: string): UpdateState`.

- [x] **Step 1: Write the failing test**

Add to `test/update-state.test.ts`:

```ts
it('carries the installed version alongside update status', () => {
  expect(withCurrentVersion({ status: 'up-to-date' }, '1.0.0')).toEqual({
    status: 'up-to-date',
    currentVersion: '1.0.0',
  })
})
```

- [x] **Step 2: Run the test to see it fail**

Run: `npx vitest run test/update-state.test.ts`
Expected: FAIL — `withCurrentVersion` is not exported.

- [x] **Step 3: Add the field and pure helper**

In `src/update-state.ts`, add `currentVersion?: string` to `UpdateState` and export `withCurrentVersion(state, version)` returning the state spread with `currentVersion: version`. Keep `initialUpdateState` and `updateStateForEvent` unchanged.

- [x] **Step 4: Merge the version in the main process**

In `electron/updates.ts`, import `withCurrentVersion`. In `initUpdates`, set `state = withCurrentVersion(state, app.getVersion())` before the `!app.isPackaged` early return. In `publish(next)`, store `withCurrentVersion(next, app.getVersion())` instead of `next`.

- [x] **Step 5: Run tests and typecheck**

Run: `npx vitest run test/update-state.test.ts && npm run typecheck`
Expected: 5 tests PASS and clean typecheck.

- [x] **Step 6: Record status; do not commit**

Run: `git status --short`. Leave changes uncommitted.

---

### Task 2: Render status and version in the Update app row

**Files:**
- Modify: `src/components/TopBar.tsx`
- Test: `test/update-menu.test.tsx`

**Interfaces:**
- Consumes: `UpdateState.currentVersion` from Task 1.
- Produces: unchanged `TopBarProps`; row labels `Update app · <version>`, `Checking… · <version>`, `Downloading <new version> · <version>`, `Up to date · <version>`, and bell plus `Update available — <new version>` with `installed <version>` when ready.

- [x] **Step 1: Write the failing tests**

Add to `test/update-menu.test.tsx`:

```tsx
it('says Up to date and shows the installed version', () => {
  const html = render(true, { status: 'up-to-date', currentVersion: '1.0.0' })
  expect(html).toContain('Up to date · 1.0.0')
  expect(html).not.toContain('aria-label="Update available"')
})

it('shows both versions and the bell when an update is ready', () => {
  const html = render(true, {
    status: 'ready',
    version: '1.0.1',
    currentVersion: '1.0.0',
  })
  expect(html).toContain('Update available — 1.0.1')
  expect(html).toContain('installed 1.0.0')
  expect(html).toContain('aria-label="Update available"')
})

it('adds the installed version to checking, downloading and error labels', () => {
  expect(render(true, { status: 'checking', currentVersion: '1.0.0' })).toContain(
    'Checking… · 1.0.0'
  )
  expect(
    render(true, { status: 'downloading', version: '1.0.1', currentVersion: '1.0.0' })
  ).toContain('Downloading 1.0.1 · 1.0.0')
  expect(render(true, { status: 'error', error: 'offline', currentVersion: '1.0.0' })).toContain(
    'Update app · 1.0.0'
  )
})

it('omits the version suffix before IPC responds', () => {
  expect(render(true)).toContain('Update app')
  expect(render(true)).not.toContain('undefined')
})
```

- [x] **Step 2: Run the tests to see them fail**

Run: `npx vitest run test/update-menu.test.tsx`
Expected: FAIL — new labels are not present.

- [x] **Step 3: Derive the row label**

In `src/components/TopBar.tsx`, derive `const version = update.currentVersion` and render a suffix only when it is a non-empty string. Map statuses to the labels in the Interfaces block; keep the bell SVG and `role="menuitem"` click wiring unchanged. Use a single text node for each label so SSR does not split it with comments.

- [x] **Step 4: Run tests and typecheck**

Run: `npx vitest run test/update-menu.test.tsx && npm run typecheck`
Expected: 7 tests PASS and clean typecheck.

- [x] **Step 5: Record status; do not commit**

Run: `git status --short`. Leave changes uncommitted.

---

### Task 3: Full verification and handoff

**Files:** none (verification only)

- [x] **Step 1: Verify the whole project**

Run: `npx vitest run && npm run typecheck && npm run build && npm run package:win`
Expected: 42 tests PASS, clean typecheck and build, and `release/win-unpacked/Game launcher.exe` rebuilt.

- [x] **Step 2: Hand off for Windows verification**

Ask the user to open the launcher menu and check: `Up to date · <version>` after a manual check with no update; the installed version in other states; bell plus both versions when an update is ready; clicking the up-to-date row still re-checks.

- [x] **Step 3: Final status**

Run: `git status --short`. Report what changed and that nothing was committed.
