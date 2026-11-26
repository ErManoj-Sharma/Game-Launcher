# Custom Poster Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the user set or clear a custom poster for any game, falling back to the existing Steam art when none is set.

**Architecture:** Custom images live as files in Electron `userData/assets` named `<id>-custom.<ext>`; `games.json` is untouched. The main process copies picked images there and resolves art by preferring that file; the renderer gets a picker in the Add dialog and a set/clear button on the selected game's stage.

**Tech Stack:** Electron 38 IPC, React 19 + TypeScript, Tailwind v4, framer-motion, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-26-custom-poster-design.md`

## Global Constraints

- Renderer talks to main only through `window.api` exposed by `electron/preload.ts`.
- Assets are served as `gl-asset://assets/<filename>` from `%APPDATA%/GameLauncher/assets`.
- Allowed poster extensions: `png`, `jpg`, `jpeg`, `webp` (lowercase comparison).
- Copy to a temp name then rename; never write straight to the final poster file.
- No change to `data/games.json` or the seed format.
- Windows `dir` build stays the delivery target; WSL cannot render the UI.

## Review Focus

- A picked file outside the allowed extensions must be rejected, not copied — covered by Task 1 test of `isPosterPath`.
- A missing or deleted custom file must fall back to Steam art — covered by Task 1 test of `findCustomPoster` returning `null`.
- A custom poster must appear as both card and background while the Steam logo remains — covered by Task 1 test of `artFor` behavior via `findCustomPoster` plus manual check in Windows.
- Clearing a poster must remove every extension variant, not just one — covered by Task 1 test of `clearCustomPoster`.
- Adding a game with a picked poster must still succeed if the copy fails afterwards — covered by Task 2 code step: `games:add` saves the game first, then applies the poster.

---

### Task 1: Poster file helpers and main-process IPC

**Files:**
- Modify: `electron/steam-art.ts`
- Modify: `electron/main.ts`
- Test: `test/store.test.ts`

**Interfaces:**
- Consumes: `ART_KINDS`, `artFile`, `missingArt`, `fetchArt` from `electron/steam-art.ts`; `ASSETS_DIR`, `GAMES_FILE` in main.
- Produces: `CUSTOM_POSTER_EXTS`, `isPosterPath(path): boolean`, `customPosterFile(id, ext): string`, `findCustomPoster(dir, id): string | null`, `clearCustomPoster(dir, id): void`; IPC channels `dialog:pickPoster`, `games:setPoster`, `games:clearPoster`.

- [ ] **Step 1: Write failing tests in `test/store.test.ts`** for: `findCustomPoster` returns the file when `red-dead-redemption-custom.png` exists in a temp dir; returns `null` when no custom file; `clearCustomPoster` deletes both `.png` and `.jpg` variants; `isPosterPath('poster.exe')` is false and `isPosterPath('poster.PNG')` is true.
- [ ] **Step 2:** Run `npx vitest run test/store.test.ts`; expect failures because helpers do not exist.
- [ ] **Step 3:** Implement the four helpers in `electron/steam-art.ts`. `isPosterPath` lowercases the extension. `findCustomPoster` scans `CUSTOM_POSTER_EXTS` in order. `clearCustomPoster` unlinks every existing variant, ignoring missing files.
- [ ] **Step 4:** Run the test file; expect all tests pass.
- [ ] **Step 5:** In `electron/main.ts`, add an internal `setCustomPoster(id, sourcePath): { ok: boolean; error?: string }` that validates with `isPosterPath`, checks the source exists, copies to `<final>.tmp-<timestamp>` then renames, and returns an error string on failure.
- [ ] **Step 6:** Change `artFor` to keep the existing art lookup, then if `findCustomPoster(ASSETS_DIR, id)` returns a file, set both `art.poster` and `art.hero` to its `gl-asset://` URL (logo stays).
- [ ] **Step 7:** Register IPC: `dialog:pickPoster` opens a native open dialog with image filters; `games:setPoster(id, path)` calls the internal setter and sends `games:changed`; `games:clearPoster(id)` calls `clearCustomPoster` and sends `games:changed`.
- [ ] **Step 8:** In `games:add`, after a successful `addGame`, if `input.posterPath` is set call the internal setter and include `customPoster: true` in the returned game when it succeeded.
- [ ] **Step 9:** Run `npx vitest run` and `npm run typecheck`; expect pass.

### Task 2: Renderer API and UI

**Files:**
- Modify: `src/types.ts`
- Modify: `electron/preload.ts`
- Modify: `src/components/AddGameModal.tsx`
- Modify: `src/components/Stage.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: IPC from Task 1; existing `GameWithArt`, `AddGameInput`, `Api`.
- Produces: `Api.pickPoster(): Promise<string | null>`, `Api.setPoster(id, path): Promise<{ok: boolean; error?: string}>`, `Api.clearPoster(id): Promise<boolean>`; `AddGameInput.posterPath?: string`; `GameWithArt.customPoster?: boolean`; `Stage` props `onSetPoster`, `onClearPoster`; `AddGameModal` unchanged prop surface.

- [ ] **Step 1:** Add the three fields/methods to `src/types.ts` and expose them in `electron/preload.ts` using the existing `ipcRenderer.invoke` pattern.
- [ ] **Step 2:** In `AddGameModal`, add state `posterPath`, an optional labeled Browse row that calls `window.api.pickPoster()`, and include `posterPath` in the `addGame` call. Reset it when the dialog opens.
- [ ] **Step 3:** In `Stage`, add props `onSetPoster: (game: GameWithArt) => void` and `onClearPoster: (game: GameWithArt) => void`, plus a `customPoster: boolean` prop. Place a small pill button beside Play/Remove labelled `Set poster` or `Use default art`.
- [ ] **Step 4:** In `App`, wire those props: set calls `pickPoster()` then `setPoster(game.id, path)`; clear calls `clearPoster(game.id)`; both show the existing toast on error and rely on `games:changed` to refresh. Pass `customPoster={!!game?.customPoster}` to `Stage`.
- [ ] **Step 5:** Run `npm run typecheck`; expect pass.

### Task 3: Build and deliver

**Files:**
- Modify: none (generated output only).

- [ ] **Step 1:** Run `npx vitest run`, `npm run build:app`, and `npm run package:win`; expect all to succeed.
- [ ] **Step 2:** Confirm `release/win-unpacked/resources/seed/assets` still contains the original 12 files; custom posters are written only at runtime under `%APPDATA%`.
