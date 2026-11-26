# Game Launcher Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A portable Windows Electron app that shows a PS5-style game library and launches games by their `.exe`.

**Architecture:** Vanilla Electron (main + preload + renderer, no bundler). File and process work lives in `main.js` and two pure-Node modules (`lib/store.js`, `lib/steam-art.js`) so they can be unit-tested without Electron. The renderer is plain HTML/CSS/JS and only talks through the preload bridge.

**Tech Stack:** Electron (only dependency), Node 24, `node --test`, HTML/CSS/JS.

**Spec:** `docs/superpowers/specs/2026-11-26-game-launcher-design.md`

## Global Constraints

- Only dependency: `electron`. No bundler, no UI framework, no image libraries.
- Renderer: `contextIsolation: true`, `nodeIntegration: false`; no remote content.
- Data lives in `data/` next to the exe when packaged, repo root in dev.
- Art comes from `https://cdn.cloudflare.steamstatic.com/steam/apps/<appid>/<file>`.
- Every write to `games.json` is atomic (temp file + rename).
- Missing art or a missing exe must degrade, never crash.

## Review Focus

- A game whose exe was moved/deleted: Play must show a toast, not crash or hide the window.
- A game with no art at all: tile shows initials, logo area shows the name.
- `games.json` missing/corrupt on first run: empty library with an Add Game prompt, file not clobbered.
- Two games with the same name: distinct ids, both launchable.
- Clicking the desktop shortcut while the launcher is running: existing window focused, no second window.

---

### Task 1: Scaffold, portable Node on Windows, first window

**Files:**
- Create: `package.json`, `main.js`, `preload.js`, `renderer/index.html`, `renderer/style.css`, `renderer/app.js`, `.gitignore`

**Interfaces:**
- Produces: `npm start` opens a fullscreen black window; `npm test` runs `node --test`.

- [ ] **Step 1:** Write `package.json` (`main: main.js`, scripts `start`/`test`/`fetch-art`/`package:win`), empty `preload.js`, and a minimal `main.js` that opens a frameless 1600×900 fullscreen `BrowserWindow` loading `renderer/index.html`.
- [ ] **Step 2:** Download the Windows Node zip to `C:\Users\user\tools\node` and verify `node -v` / `npm -v` through `cmd.exe`.
- [ ] **Step 3:** Install Electron for Windows: `npm_config_platform=win32 npm install electron@latest`; confirm `node_modules/electron/dist/electron.exe` exists.
- [ ] **Step 4:** Run from WSL: `cmd.exe /c "pushd \\wsl.localhost\Ubuntu\home\manoj\launcher && node_modules\electron\dist\electron.exe ."`. Expected: window appears on the Windows desktop.

### Task 2: `lib/store.js` (TDD)

**Files:**
- Create: `lib/store.js`, `test/store.test.js`

**Interfaces:**
- Produces: `loadGames(file) -> {games: Game[]}`, `saveGames(file, games)`, `slugify(name) -> string`, `makeId(name, taken) -> string`, `addGame(file, {name, exe, steamAppId}) -> Game`, `removeGame(file, id) -> boolean`. `Game = {id, name, exe, steamAppId?}`.

- [ ] **Step 1:** Tests: load missing file → `{games: []}`; load corrupt JSON → `{games: []}`; save then load round-trips; save leaves no temp file; `slugify("God of War Ragnarök") === "god-of-war-ragnarok"`; `makeId` on a taken slug returns `name-2`; `addGame` appends and persists; `removeGame` deletes and returns false for unknown id.
- [ ] **Step 2:** Run `npm test`; expect module-not-found failures.
- [ ] **Step 3:** Implement `lib/store.js` (atomic write via `file + '.tmp'` then `rename`).
- [ ] **Step 4:** Run `npm test`; expect all pass.

### Task 3: `lib/steam-art.js` (TDD)

**Files:**
- Create: `lib/steam-art.js`, `test/steam-art.test.js`

**Interfaces:**
- Produces: `artUrls(appid) -> {poster, logo, hero}`, `fetchArt(appid, dir, {fetchImpl?}) -> {ok, downloaded: string[], errors: string[]}`, `missingArt(dir) -> string[]`, `ART_FILES = ['poster.jpg','logo.png','hero.jpg']`.

- [ ] **Step 1:** Tests: `artUrls(2668510).poster` equals the CDN URL for `library_600x900.jpg`; `fetchArt` with a stub `fetchImpl` writes three files and returns `ok: true`; a second call downloads nothing; a stub that throws returns `ok: false` with three errors and does not throw; `missingArt` lists absent names.
- [ ] **Step 2:** Run tests; expect failures.
- [ ] **Step 3:** Implement using global `fetch`, `fs.promises`, `mkdir recursive`, skip existing files.
- [ ] **Step 4:** Run tests; expect pass.

### Task 4: Main process, preload bridge, launch

**Files:**
- Modify: `main.js`, `preload.js`

**Interfaces:**
- Produces: IPC `games:list` → `Array<Game & {art: {poster,logo,hero}|null}>` with `file://` URLs; `dialog:pickExe` → `string|null`; `games:add` → `{ok, game?|error}`; `games:remove` → `boolean`; `game:launch` → `{ok, error?}`; `app:quit`. Preload exposes `window.launcher = {list, pickExe, add, remove, launch, quit}`.

- [ ] **Step 1:** Data dir helper: packaged → `dirname(app.getPath('exe'))/data`, dev → `__dirname/data`.
- [ ] **Step 2:** `games:list` joins stored games with existing art as `pathToFileURL` hrefs.
- [ ] **Step 3:** `game:launch`: `existsSync` check → error string; else `spawn(exe, [], {cwd: dirname(exe), detached: true, stdio: 'ignore'}).unref()` and hide the window after 800 ms.
- [ ] **Step 4:** Single-instance lock; `second-instance` shows and focuses the window.
- [ ] **Step 5:** On ready, backfill art for games with `steamAppId` and missing files (fire and forget).
- [ ] **Step 6:** Preload exposes the six methods with `contextBridge`; CSP meta allows `img-src 'self' file: data:`.

### Task 5: Renderer — PS5 screen

**Files:**
- Modify: `renderer/index.html`, `renderer/style.css`, `renderer/app.js`

**Interfaces:**
- Consumes: `window.launcher.list()`, `.launch(id)`, `.quit()`.

- [ ] **Step 1:** Markup: two stacked `.bg` layers, `.hero` (logo + name + Play), `.row` of tiles, `.topbar` (GAMES / clock), `.toast`.
- [ ] **Step 2:** CSS: full-bleed cover background with bottom gradient; logo max-height 160px; tile 96px, focused `scale(1.35)` + white ring + neighbours dimmed; Play pill with hover; 400 ms background crossfade; `.empty` state.
- [ ] **Step 3:** JS: fetch list, build tiles, `select(i)` updates classes and crossfades background, `←/→` wrap, `Enter/Space` launch, hover selects after 80 ms, `Esc` quits, clock every 30 s, fallback initials when `art.poster` is null and name text when `art.logo` is null.
- [ ] **Step 4:** Launch flow: show "Launching…", call launch, on `{ok:false}` restore the Play label and toast the error.
- [ ] **Step 5:** Verify visually on Windows with the seeded library.

### Task 6: Add Game / Remove overlay

**Files:**
- Modify: `renderer/index.html`, `renderer/style.css`, `renderer/app.js`, `main.js` (remove confirmation dialog not needed)

**Interfaces:**
- Consumes: `pickExe`, `add`, `remove`.

- [ ] **Step 1:** `+` tile at the end of the row and `A` key open the overlay; Esc/Cancel close it.
- [ ] **Step 2:** Fields: exe (Browse… + readonly text), name (prefilled from exe basename), Steam App ID (optional), Find ID link (`https://store.steampowered.com/search/?term=` + `encodeURIComponent(name)`).
- [ ] **Step 3:** Save → `add`; show inline error for missing exe or empty name; on success close, reload list, select the new game.
- [ ] **Step 4:** Remove: Shift+Delete on a tile opens the same overlay in remove mode; confirm calls `remove`, reload, keep selection in range.

### Task 7: Seed library and art

**Files:**
- Create: `data/games.json`, `data/art/<id>/*`, `scripts/fetch-art.mjs`

**Interfaces:**
- Produces: `node scripts/fetch-art.mjs <appid> <id>` downloads into `data/art/<id>/`.

- [ ] **Step 1:** Write `scripts/fetch-art.mjs` using `lib/steam-art.js`.
- [ ] **Step 2:** Seed the four games from the spec's table.
- [ ] **Step 3:** Fetch art for all four; verify 12 files exist and each is a valid image (non-zero size).

### Task 8: Portable Windows build

**Files:**
- Create: `scripts/package-win.mjs`

**Interfaces:**
- Produces: `release/GameLauncher/GameLauncher.exe` with `resources/app/` and an empty `data/`.

- [ ] **Step 1:** Read Electron version from `node_modules/electron/package.json`; download `electron-v<ver>-win32-x64.zip` to `.cache/` if absent.
- [ ] **Step 2:** Unzip into `release/GameLauncher/`, rename `electron.exe` → `GameLauncher.exe`.
- [ ] **Step 3:** Copy `main.js`, `preload.js`, `renderer/`, `lib/`, `package.json` into `resources/app/`; copy `data/` to `release/GameLauncher/data/`.
- [ ] **Step 4:** Run the packaged exe from WSL and confirm it launches a game and writes `data/games.json` next to the exe.

### Task 9: Verification pass

- [ ] **Step 1:** `npm test` green.
- [ ] **Step 2:** Manual checklist from Review Focus, each with a screenshot or observed result.
- [ ] **Step 3:** Record the run commands and any gotchas in `README.md`.
