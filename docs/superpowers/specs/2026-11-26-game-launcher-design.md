# Game Launcher — Design

Date: 2026-11-26
Status: awaiting approval

## What this is

A small Windows desktop app for launching games by their `.exe`. Double-click a
shortcut, get a PS5-style home screen: the selected game's key art fills the
screen, its logo sits in the middle with a Play button, and a row of game tiles
runs along the bottom. Move with arrow keys or the mouse, press Play, the game
starts and the launcher gets out of the way.

Why build it instead of using Playnite: the user wants their own thing with a
PS5 look, for their own library. Not a Playnite replacement, not a store client.

## Goals

- See all games at a glance with real box art / logos, not a file list.
- Launch any of them in two inputs or fewer.
- Keyboard-first (living-room feel), mouse-friendly (desktop feel).
- Add a new game without touching JSON.
- Portable: a folder plus a desktop shortcut. No installer, no admin rights.

## Non-goals (v1)

- Steam / Epic / GOG library import, playtime, achievements, friends.
- Gamepad support, background music, UI sound effects.
- Auto-scanning drives for exes (too many decoy exes: `crashpad_handler.exe`,
  `uninstall.exe`, `crs-uploader.exe`).
- In-app art cropping/editing, themes, multiple profiles.
- Auto-update, code signing, installer.
- Returning to the launcher automatically when a game exits (see Launch).

## Anti-goals

- A settings tree. Anything that needs configuring should be a sensible default.
- Requiring the user to hand-edit `games.json` to add a game.
- Breaking or looking broken when a game has no art, or its exe moved.

## Constraints

- Development happens in WSL at `/home/manoj/launcher`; the app runs on Windows.
  Windows has no Node, so a portable Node zip goes to `C:\Users\user\tools\node`
  (no admin). Windows has Python 3.14 and winget, but neither is used.
- Dev loop: `cmd.exe /c "pushd \\wsl.localhost\Ubuntu\home\manoj\launcher && npm start"`.
  `pushd` maps the WSL share to a drive letter, so Electron sees normal paths.
  If that proves unstable, move the project to `C:\Users\user\launcher`.
- Games live on `D:` and `E:`. Paths are stored as absolute Windows paths.

## Approaches considered

**A. Electron, vanilla HTML/CSS/JS, no bundler** — chosen. The PS5 look is CSS:
full-bleed background, crossfade, scaled tiles, gradients. Launching an exe is
`child_process.spawn`. Portable build = Electron win32 zip + app folder. ~200 MB.

**B. Python + pywebview** — same web UI, ~30 MB, uses built-in WebView2. Rejected:
needs `pythonnet`, and Python 3.14 wheels are a coin flip; PyInstaller adds
another failure mode.

**C. C# / WinUI 3** — best native feel and smallest install. Rejected: no .NET SDK
on the machine, and XAML written blind is the slowest path to a running screen.

## The screen

```
┌──────────────────────────────────────────────────┐
│  GAMES                                19:42      │  hero art, darkened,
│                                                  │  slow crossfade on select
│                 [ game logo ]                    │
│                Red Dead Redemption               │  name under logo
│                   ( ▶ PLAY )                     │
│                                                  │
│        ▢     ▢    ▣    ▢     ▢                  │  tiles ~96px, focused 1.35x
└──────────────────────────────────────────────────┘
```

- Background: `hero.jpg`, `object-fit: cover`, with a dark gradient from the
  bottom and a vignette. Two stacked layers, 400 ms opacity crossfade when the
  selection changes, so it never flashes.
- Logo: `logo.png` (transparent, max-height 160px). Fallback: game name in
  text at 56px.
- Play button: translucent white pill, hover/focus brightens, `▶ PLAY` label.
- Tiles: `poster.jpg` cropped to square. Focused tile scales to 1.35 with a white
  ring; neighbours dim slightly. Fallback: initials on a gradient derived from the
  game name.
- Top-left: "GAMES". Top-right: clock (HH:MM, updated each minute). Both subtle.
- Add Game: a small `+` tile at the end of the row (and `A` key) opens an overlay.

## Interaction

| Input | Action |
|---|---|
| ← / → | move selection (wraps at ends) |
| Enter / Space | launch selected game |
| Mouse hover | select tile (debounced 80 ms) |
| Mouse click tile | select |
| Click Play | launch |
| `A` | open Add Game overlay |
| `Delete` (hold Shift) | remove selected game from the list (confirm in overlay) |
| Esc | quit the launcher |
| F11 | toggle fullscreen / windowed (for debugging) |

Window: 1600×900, frameless, starts fullscreen on the primary display.
`backgroundThrottling: false` so the crossfade isn't stuttery when unfocused.

## Launch behaviour

- `spawn(exe, [], { cwd: dirname(exe), detached: true, stdio: 'ignore' }).unref()`.
- Show a brief "Launching…" state on the Play button (~800 ms), then `win.hide()`.
- If the exe is missing: keep the launcher open and show a small toast
  "`RDR.exe` not found — it may have moved." No crash, no dialog.
- Single instance: clicking the desktop shortcut while the launcher is running
  shows and focuses the existing window instead of opening a second one. This is
  how the user gets back after a game.

## Data

`data/games.json`, portable next to the exe (dev: repo root):

```json
{
  "games": [
    {
      "id": "rdr1",
      "name": "Red Dead Redemption",
      "exe": "D:\\games\\RDR1-SteamRIP.com\\Red Dead Redemption\\RDR.exe",
      "steamAppId": 2668510
    }
  ]
}
```

- `id` is a slug generated from the name; art is resolved by id from
  `data/art/<id>/poster.jpg`, `logo.jpg`… i.e. `poster.jpg`, `logo.png`, `hero.jpg`.
- Writing is atomic (temp file + rename) so a crash mid-save cannot empty the list.
- A missing or corrupt `games.json` starts an empty list and is not overwritten
  until the user adds something.

## Art

Source: Steam's public CDN, no API key. Verified working for all four installed
games:

| Asset | URL |
|---|---|
| poster | `https://cdn.cloudflare.steamstatic.com/steam/apps/<appid>/library_600x900.jpg` |
| logo | `https://cdn.cloudflare.steamstatic.com/steam/apps/<appid>/logo.png` |
| hero | `https://cdn.cloudflare.steamstatic.com/steam/apps/<appid>/library_hero.jpg` |

`lib/steam-art.js` downloads the three files for an appid into
`data/art/<id>/`, skipping any that already exist. Used by the Add Game overlay
and by a first-run backfill for entries that have a `steamAppId` but no art.
Failures are non-fatal: the UI falls back to text and initials.

The user can override any asset by dropping their own file with the same name.

## Add Game overlay

One small panel over the dimmed background:

1. **Game exe** — "Browse…" opens the native file dialog (filter `*.exe`).
2. **Name** — prefilled from the exe's filename, editable.
3. **Steam App ID** — optional. If filled, art is fetched on save. A "Find ID"
   link opens `https://store.steampowered.com/search/?term=<name>` in the browser,
   since Steam's search API is not worth building for v1.
4. **Save** / **Cancel**.

Validation: exe must exist on disk at save time; name must be non-empty. Errors
show inline in the panel. Remove uses the same overlay ("Remove this game?").

## Architecture

```
package.json            electron only, no other deps
main.js                 window, IPC, single instance, launch
preload.js              contextBridge: getGames, addGame, removeGame, launch, quit
renderer/index.html     markup
renderer/style.css      the PS5 look
renderer/app.js         selection state, keyboard/mouse, rendering
lib/store.js            load/save games.json (pure Node, no Electron imports)
lib/steam-art.js        appid -> art files (pure Node, no Electron imports)
data/games.json         seeded with the installed games
data/art/<id>/          cached art
scripts/fetch-art.mjs   CLI: node scripts/fetch-art.mjs <appid> <id>
scripts/package-win.mjs builds release/GameLauncher/
test/*.test.js          node --test
```

`contextIsolation: true`, `nodeIntegration: false`. All file and process work in
main; the renderer only calls the preload API. No remote content, no `shell.openExternal`
on user-supplied URLs (the Find ID link is built from a fixed base + encoded name).

## Packaging

`node scripts/package-win.mjs`:
1. Download (or reuse cached) `electron-v<version>-win32-x64.zip`.
2. Extract to `release/GameLauncher/`.
3. Copy `main.js`, `preload.js`, `renderer/`, `lib/`, `package.json` into
   `release/GameLauncher/resources/app/`.
4. Ensure `release/GameLauncher/data/` exists.

User drags `GameLauncher.exe` to the desktop for a shortcut. `data/` sits next to
the exe, so the folder can be moved to another drive as a unit.

## Testing

- `node --test`: `lib/store.js` (round-trip, slug collisions, atomic save, corrupt
  file handling) and `lib/steam-art.js` (URL building, skip-existing, offline
  failure returns a result rather than throwing).
- Manual on Windows: launch, arrow/mouse navigation, add a game with a bogus path
  (inline error), launch a real exe, missing-exe toast, second-instance focus,
  art-less game fallback. Verified by screenshot from WSL interop.

## Seeded library

| Name | Exe | App ID |
|---|---|---|
| Red Dead Redemption | `D:\games\RDR1-SteamRIP.com\Red Dead Redemption\RDR.exe` | 2668510 |
| Call of Duty: Modern Warfare 3 | `D:\games\Call-of-Duty-Modern-Warfare-3-SteamRIP.com\Call of Duty - Modern Warfare 3\iw5sp.exe` | 42680 |
| God of War Ragnarök | `E:\Games\God-of-War-R-SteamRIP.com\God of War Ragnarok\GoWR.exe` | 2322010 |
| Hot Wheels Unleashed 2 | `E:\Games\HOT-WHEELS-UNLEASHED-2-T-SteamRIP.com\Hot Wheels Unleashed 2\hotwheels2.exe` | 2051120 |

MW3's multiplayer exe (`iw5mp.exe`) is deliberately not seeded; it can be added as
a second entry. The two `.rar` games (Spider-Man, 007 First Light) are not seeded
until extracted.

## Left to the builder

- Exact CSS values (spacing, gradient stops, focus ring width) — tune by eye.
- Whether the clock is 12h or 24h (follow the OS locale).
- Any animation timings beyond the 400 ms crossfade.
- Whether `Delete` removal is worth the extra confirm step or should wait for v2.
