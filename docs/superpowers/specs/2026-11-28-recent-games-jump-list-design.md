# Recent games Windows Jump List design

## Intent

When a user searches for the launcher in Windows, they should see the games they played most recently and be able to start one directly, without opening the launcher window.

## Goals

- Add a “Recent games” custom category to the Windows Jump List.
- Put the most recently played game first, followed by other played games in descending `lastPlayed` order.
- Clicking an item starts that game with its saved args and working directory and never shows the launcher window.
- Update `lastPlayed` and refresh the Jump List after every play, including plays started from the Jump List.

## Non-goals

- No new UI inside the launcher, no settings screen, no tray icon.
- No background launcher process after a Jump List launch.
- No file-type registration, no `app.addRecentDocument()`, no new dependency.
- No version bump or release-flow change.

## Constraints

- `Game.lastPlayed` already exists in `games.json` and is written by `touchLastPlayed()`.
- `app.setName('GameLauncher')` must stay before `app.getPath('userData')`, or the games file moves.
- The app already uses a single-instance lock; a Jump List click while the launcher is open arrives in `second-instance`.
- Electron file-link items require the app to be registered as a handler for the file type, so items must be **tasks** with `program: process.execPath` and `args: --play=<id>`.
- Custom Jump List categories are reliable in the Windows taskbar/Start-menu jump list. Whether Windows Search also surfaces them depends on the Windows version and cannot be forced from Electron.
- This cannot be verified on Linux WSL; the final check must happen on the Windows machine.

## Approaches

1. **Chosen:** custom “Recent games” category of launcher tasks (`--play=<id>`). Works for arbitrary game executables, preserves saved args and working directory, uses the game exe as the icon, and needs no registration.
2. File items pointing at each game `.exe`: rejected — Electron returns `fileTypeRegistrationError` unless the launcher handles that file type, and launch settings cannot be passed.
3. `app.addRecentDocument()` / standard Recent category: rejected — Windows controls the list and ordering, and clicking bypasses the launcher’s launch settings.
4. Direct tasks with `program: <game exe>`: rejected — no way to record `lastPlayed` at launch time, so the ordering would stay stale.

## Design

- New pure module `electron/jump-list.ts`:
  - `playIdFromArgs(argv: string[]): string | null` reads `--play=<id>`.
  - `recentGamesCategory(games: Game[], exists: (path: string) => boolean): JumpListCategory | null` builds a `custom` category named `Recent games` with up to 10 task items:
    - `title`: game name
    - `program`: `process.execPath`
    - `args`: `--play=<game.id>`
    - `iconPath`: game exe, `iconIndex: 0`
    - `description`: `Play <game name>` (truncated to stay under Windows’ 260-character limit)
    - skip games with no `lastPlayed` or a missing exe
  - Returns `null` when no game qualifies.
- Extract the existing `games:play` body in `electron/main.ts` into one `playGameById(id): PlayResult` function used by the IPC handler, cold-start launches, and `second-instance` launches. No launch behavior changes.
- In `app.whenReady()`: parse `process.argv`. If `--play=<id>` is present, call `playGameById(id)` and `app.quit()` **without** registering IPC, creating a window, or checking updates. Otherwise continue normal startup.
- In `second-instance`: if `argv` contains `--play=<id>`, call `playGameById(id)` and return without focusing the window; otherwise keep the current restore/focus behavior.
- `app.setJumpList([...])` is called on normal startup after `seedIfEmpty()`, and again after any successful `playGameById()` (including Jump List launches). On non-Windows or when the category is `null`, call `app.setJumpList(null)` / skip safely.
- Keep the existing `games:changed` renderer notification unchanged.

## Tests

- Unit-test `playIdFromArgs` for cold start and `second-instance`-style argument arrays, including unrelated Chromium flags.
- Unit-test `recentGamesCategory`: ordering, 10-item cap, exclusion of never-played/missing exe games, icon/title/args fields, and `null` for no qualifying games.
- Re-run `npm test`, `npm run typecheck`, `npm run build`, and `npm run package:win`.
- Manual Windows check: right-click the taskbar/Start icon, confirm “Recent games” shows the last-played game first, click it, and confirm the game starts with no launcher window and `lastPlayed` moves it to the top next time.
