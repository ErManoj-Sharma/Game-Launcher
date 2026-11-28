# Recent Games Windows Jump List Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show a “Recent games” Windows Jump List category that launches a saved game directly without opening the launcher window.

**Architecture:** Two pure helpers build the jump-list category and read the `--play=<id>` command-line argument. `electron/main.ts` uses one shared play function for the normal Play button, cold-start jump-list clicks, and second-instance clicks, then refreshes the jump list after each successful play.

**Tech Stack:** Electron `app.setJumpList()`, TypeScript, Vitest, existing esbuild/Vite packaging.

**Spec:** `docs/superpowers/specs/2026-11-28-recent-games-jump-list-design.md`

## Global Constraints

- Do **not** commit or push anything without explicit user permission. Every task ends with a permission gate, not an automatic commit.
- Category name is exactly `Recent games`; items are `type: 'task'` with `program: process.execPath`, `args: --play=<game.id>`, `iconPath: <game exe>`, `iconIndex: 0`.
- Maximum 10 items. Exclude games with no `lastPlayed` and games whose exe does not exist.
- Order is `lastPlayed` descending. Description is `Play <game name>` truncated to 260 characters.
- Game ids are validated with the existing `isValidGameId()` (`^[a-z0-9-]+$`).
- `app.setName('GameLauncher')` stays before `app.getPath('userData')`.
- No new dependency, no file-type registration, no `app.addRecentDocument()`, no version bump, no renderer UI changes.
- `app.setJumpList()` is guarded by `process.platform === 'win32'`.
- A cold-start `--play=<id>` launch must not create a window, register IPC, or check for updates.
- Preserve the existing Play behavior exactly: args, working directory, detached spawn, `EACCES`/`EFTYPE` shell fallback, error toast, `lastPlayed` write, and delayed window minimize.

## Review Focus

- **Jump-list click while the launcher is closed must not flash a window or contact the update feed.** Pinned by Task 2 cold-start branch and Task 4 manual cold-start check.
- **Never-played games or missing exes must not create broken items.** Pinned by Task 1 `recentGamesCategory` filtering test.
- **More than 10 played games must not overflow the category.** Pinned by Task 1 cap test.
- **Long game names must not break Windows’ 260-character description limit.** Pinned by Task 1 truncation test.
- **A path with spaces must stay out of command-line args.** Pinned by Task 1 assertion that `args` is exactly `--play=<id>` and `iconPath` carries the exe path.
- **Second-instance clicks must not focus the launcher window.** Pinned by Task 2 handler and Task 4 manual running-app check.

---

### Task 1: Pure jump-list helpers and tests

**Files:**
- Create: `electron/jump-list.ts`
- Test: `test/jump-list.test.ts`

**Interfaces:**
- Consumes: `isValidGameId` from `electron/steam-art.ts`, `Game` from `src/types.ts`, Electron type-only `JumpListCategory` / `JumpListItem`.
- Produces:
  - `playIdFromArgs(argv: string[]): string | null`
  - `recentGamesCategory(games: Game[], exists: (path: string) => boolean): JumpListCategory | null`

- [ ] **Step 1: Write failing tests for `playIdFromArgs`**

Create `test/jump-list.test.ts` with a fixture helper:

```ts
function game(id: string, lastPlayed?: number, exePath = `C:\\Games\\${id}.exe`): Game {
  return { id, name: id, exePath, ...(lastPlayed === undefined ? {} : { lastPlayed }) }
}
```

Add assertions:

```ts
expect(playIdFromArgs(['C:\\Game launcher.exe', '--play=hades-ii'])).toBe('hades-ii')
expect(playIdFromArgs(['--play=hades-ii', '--original-process-start-time=123'])).toBe('hades-ii')
expect(playIdFromArgs(['--play=../evil'])).toBeNull()
expect(playIdFromArgs(['--new-project'])).toBeNull()
expect(playIdFromArgs([])).toBeNull()
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run test/jump-list.test.ts`
Expected: FAIL because `electron/jump-list.ts` does not exist.

- [ ] **Step 3: Implement `playIdFromArgs` in `electron/jump-list.ts`**

Signature and rules: find the first argument starting with `--play=`; return the suffix only when `isValidGameId(suffix)` passes; otherwise return `null`. No filesystem or Electron calls.

- [ ] **Step 4: Run the test to verify it passes**

Run: `npx vitest run test/jump-list.test.ts`
Expected: PASS for all five `playIdFromArgs` assertions.

- [ ] **Step 5: Write failing tests for `recentGamesCategory`**

Append to `test/jump-list.test.ts`:

```ts
const games = [
  game('old', 100),
  game('new', 300),
  game('never'),
  game('gone', 200, 'D:\\gone.exe'),
]
const exists = (p: string) => p !== 'D:\\gone.exe'
const category = recentGamesCategory(games, exists)

expect(category).toMatchObject({ type: 'custom', name: 'Recent games' })
expect(category?.items?.map((item) => item.title)).toEqual(['new', 'old'])
expect(category?.items?.[0]).toMatchObject({
  type: 'task',
  args: '--play=new',
  program: process.execPath,
  iconPath: 'C:\\Games\\new.exe',
  iconIndex: 0,
  description: 'Play new',
})
```

Add three more tests:

```ts
expect(
  recentGamesCategory(
    Array.from({ length: 12 }, (_, i) => game(`g${i}`, i)),
    () => true,
  )?.items,
).toHaveLength(10)

expect(recentGamesCategory([game('never')], () => true)).toBeNull()

const long = { ...game('x', 1), name: 'A'.repeat(400) }
expect(recentGamesCategory([long], () => true)?.items?.[0].description).toHaveLength(260)
```

- [ ] **Step 6: Run the test to verify it fails**

Run: `npx vitest run test/jump-list.test.ts`
Expected: FAIL because `recentGamesCategory` is not defined.

- [ ] **Step 7: Implement `recentGamesCategory` in `electron/jump-list.ts`**

Signature is in Interfaces. Filter to games with a numeric `lastPlayed` where `exists(game.exePath)` is true; sort descending by `lastPlayed`; take 10; map each to a task item using the exact values in Global Constraints. Return `null` when no item remains.

- [ ] **Step 8: Run the test to verify it passes**

Run: `npx vitest run test/jump-list.test.ts`
Expected: PASS for all helper assertions.

- [ ] **Step 9: Stop for commit permission**

Do not commit. Show the diff and ask the user whether to commit.

---

### Task 2: Shared play function and command-line handling

**Files:**
- Modify: `electron/main.ts` (`games:play` handler at lines 195-226, `second-instance` handler at lines 272-281, `app.whenReady()` at lines 282-302)

**Interfaces:**
- Consumes: `playIdFromArgs` from Task 1.
- Produces: `playGameById(id: string): PlayResult` inside `electron/main.ts`, used by the IPC handler and both launch paths.

- [ ] **Step 1: Extract `playGameById(id: string): PlayResult`**

Move the current `ipcMain.handle('games:play', ...)` body into a function immediately above `registerIpc()`. The IPC handler becomes `ipcMain.handle('games:play', (_event, id: string) => playGameById(id))`. Preserve every existing check, spawn option, error branch, `touchLastPlayed()` call, and delayed `win?.minimize()`.

- [ ] **Step 2: Verify the refactor is behavior-neutral**

Run: `npm run typecheck && npm test && npm run build:app`
Expected: no type errors, all existing tests pass, build succeeds.

- [ ] **Step 3: Add the cold-start branch**

At the start of `app.whenReady()`, call `seedIfEmpty()` first, then:

```ts
const playId = playIdFromArgs(process.argv)
if (playId) {
  playGameById(playId)
  app.quit()
  return
}
```

Place this before `protocol.handle`, `registerIpc()`, `createWindow()`, `initUpdates()`, and the background art fetch loop.

- [ ] **Step 4: Add the running-app branch**

In the existing `app.on('second-instance', ...)` handler, before the restore/focus code:

```ts
const playId = playIdFromArgs(argv)
if (playId) {
  playGameById(playId)
  return
}
```

Keep the current restore/focus behavior for all other launches.

- [ ] **Step 5: Verify launch handling**

Run: `npm run typecheck && npm test && npm run build:app`
Expected: no type errors, all tests pass, build succeeds.

- [ ] **Step 6: Stop for commit permission**

Do not commit. Show the diff and ask the user whether to commit.

---

### Task 3: Register and refresh the Jump List

**Files:**
- Modify: `electron/main.ts` (imports, `playGameById`, `app.whenReady()`)

**Interfaces:**
- Consumes: `recentGamesCategory` from Task 1, `playGameById` from Task 2, `GAMES_FILE`, `loadGames`, `fs.existsSync`.
- Produces: `refreshJumpList(): void` inside `electron/main.ts`.

- [ ] **Step 1: Add `refreshJumpList()`**

Define it near `playGameById()`:

```ts
function refreshJumpList(): void {
  if (process.platform !== 'win32') return
  const category = recentGamesCategory(loadGames(GAMES_FILE), (p) => fs.existsSync(p))
  app.setJumpList(category ? [category] : null)
}
```

Ignore the return value from `app.setJumpList()`.

- [ ] **Step 2: Refresh after a successful play**

Inside `playGameById()`, immediately after the existing `touchLastPlayed(GAMES_FILE, id)` call, add `refreshJumpList()`. Do not add it to error paths.

- [ ] **Step 3: Refresh on normal startup**

In `app.whenReady()`, after `seedIfEmpty()` and after the cold-start `playId` branch, add `refreshJumpList()`. Cold-start jump-list launches must not reach this line.

- [ ] **Step 4: Verify the full local suite**

Run: `npm test && npm run typecheck && npm run build && npm run package:win`
Expected: 46 existing tests plus the new helper tests pass, no type errors, Vite build succeeds, `release/win-unpacked` is produced.

- [ ] **Step 5: Stop for commit permission**

Do not commit. Show the diff and ask the user whether to commit.

---

### Task 4: Windows verification handoff

**Files:** none (manual verification only)

- [ ] **Step 1: Build a Windows build for the user**

Run: `npm run package:win`, then have the user copy `release/win-unpacked` to Windows and run `Game launcher.exe`.

- [ ] **Step 2: Verify normal startup**

Play at least two games normally. Right-click the taskbar/Start icon and confirm **Recent games** lists the last-played game first, then the other played game, with game icons and no never-played games.

- [ ] **Step 3: Verify a cold-start jump-list click**

Quit the launcher completely, click a game in the jump list, and confirm the game starts, no launcher window appears, and the game moves to the top of **Recent games** the next time the launcher opens.

- [ ] **Step 4: Verify a click while the launcher is open**

Open the launcher, click a different game in the jump list, and confirm that game starts without the launcher window being brought to the front.

- [ ] **Step 5: Verify a removed item does not erase the category**

Right-click an item in **Recent games** and remove it. Reopen the launcher and play any game. Confirm **Recent games** still appears and the removed game is not re-added in that next write. Windows may allow it to return on a later refresh; that is Windows' rule, not a launcher bug.

- [ ] **Step 6: Verify delete removes a recent item**

Delete a played game in the launcher. Check the Jump List and confirm that game is gone without needing a restart.

- [ ] **Step 7: Report results**

Report which checks passed and any Windows-specific failure (for example, custom categories blocked by policy). Do not commit.
