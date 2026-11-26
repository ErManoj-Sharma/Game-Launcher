# Custom poster per game — short design

Date: 2026-11-26

## Intent

Let the user supply their own poster image for any game in the library. When no custom image exists, the current Steam art stays in use. This is needed because bundled/steam art does not always match what the user wants on the large background.

## Goals

- Pick a poster when adding a game, and change/clear it later for any existing game, including seeded games.
- Store the image inside Electron `userData` so the original file can be moved or deleted.
- Use the custom image for both the card and the full-screen background.

## Non-goals

- No custom logo or hero art.
- No editing `games.json` to record the choice.
- No image editing, cropping, or remote upload.

## Constraints

- Electron main/preload/renderer split with `contextIsolation`; renderer only calls `window.api`.
- Assets are served through the `gl-asset://` custom protocol from `%APPDATA%/GameLauncher/assets`.
- Build remains Windows `dir` target; user tests on Windows, WSL cannot render via WSLg.

## Approaches considered

1. **Add dialog only** — smallest diff, but seeded games can never be customised. Rejected because the visible library is all seeded games.
2. **Any game (chosen)** — picker in the Add dialog plus a stage action for the selected game. Costs a few more files but covers every game. Chosen.

## Design

- Main process IPC:
  - `dialog:pickPoster` opens a native file dialog filtered to PNG/JPG/WebP and returns a path or `null`.
  - `games:setPoster(id, path)` copies the file to `assets/<id>-custom.<ext>` with a random temp name then rename, and sends `games:changed`.
  - `games:clearPoster(id)` deletes the custom file and sends `games:changed`.
- `artFor(id)` checks for `assets/<id>-custom.<ext>` first. If found, `poster` and `hero` point at that file; `logo` remains the Steam logo. Otherwise the current `artFile()` lookups apply.
- A pure helper in `electron/steam-art.ts` resolves the custom filename so it can be unit tested.
- Renderer:
  - `AddGameModal`: optional "Custom poster" Browse row; the picked path is passed as `posterPath` on `addGame` input.
  - `Stage`: "Set poster" button beside Play/Remove; becomes "Use default art" when a custom poster exists.
  - `types.ts`/`preload.ts` expose the new IPC; `GameWithArt` gains `customPoster?: boolean`.
- Validation: only non-empty image paths with allowed extensions are accepted; file copy failures return an error string, never a crash.

## Left to the builder

- Exact button placement and label formatting in `Stage` and `AddGameModal`, following the existing Tailwind style.
- No visual verification is possible in WSL; verify with typecheck, unit tests, and Windows-side use.
