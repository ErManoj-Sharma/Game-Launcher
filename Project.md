# project.md — Game Launcher

## Overview
A Windows desktop launcher (Electron + React + TS) with a PS5-inspired UI.
Reads a list of games (exe path, name, logo, poster) and launches them.

## Folder Structure
```
game-launcher/
├─ package.json
├─ electron-builder.yml
├─ vite.config.ts
├─ tailwind.config.js
├─ electron/
│  ├─ main.ts            # window, single-instance, protocol, IPC
│  ├─ preload.ts         # contextBridge API
│  ├─ store.ts           # read/write games.json
│  └─ launcher.ts        # spawn game, playtime tracking
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx
│  ├─ types.ts
│  ├─ hooks/
│  │  ├─ useGames.ts
│  │  └─ useKeyboardNav.ts
│  └─ components/
│     ├─ Background.tsx  # crossfading poster + gradient overlay
│     ├─ TopBar.tsx
│     ├─ GameRow.tsx     # horizontal tiles, auto-scroll to focus
│     ├─ GameTile.tsx
│     ├─ PlayButton.tsx
│     ├─ AddGameModal.tsx
│     └─ EmptyState.tsx
└─ assets/                # default fallback poster/icon
```

## Data Model
```ts
// src/types.ts
export interface Game {
  id: string;              // uuid
  name: string;
  exePath: string;         // e.g. D:\Games\GTA5\GTA5.exe
  args?: string[];
  workingDir?: string;     // default = dirname(exePath)
  logoPath?: string;       // copied into userData/assets
  posterPath?: string;     // copied into userData/assets
  lastPlayed?: number;     // epoch ms
  totalPlayMs?: number;
}
```
Stored at: `%APPDATA%/GameLauncher/games.json`
Images stored at: `%APPDATA%/GameLauncher/assets/<id>-logo.png`, `<id>-poster.jpg`

## IPC API (preload → renderer)
```ts
window.api = {
  getGames(): Promise<Game[]>,
  addGame(): Promise<Game | null>,          // opens file dialog for exe, then optional poster/logo pickers
  updateGame(game: Game): Promise<void>,
  removeGame(id: string): Promise<void>,
  playGame(id: string): Promise<{ ok: boolean; error?: string }>,
  pickImage(kind: 'logo' | 'poster'): Promise<string | null>,
  quit(): void,
}
```

## Key Implementation Notes

### Launching a game
```ts
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';

export function launch(game: Game) {
  if (!fs.existsSync(game.exePath)) return { ok: false, error: 'EXE not found' };
  const child = spawn(game.exePath, game.args ?? [], {
    cwd: game.workingDir ?? path.dirname(game.exePath),
    detached: true,
    stdio: 'ignore',
  });
  child.on('error', (e) => console.error(e));
  child.unref();
  return { ok: true };
}
```
Some games need admin rights → if `spawn` fails with `EACCES`/`EFTYPE`, fall back to
`shell.openPath(exePath)` and surface a note in UI.

### Logo auto-extraction
If no logo chosen: `app.getFileIcon(exePath, { size: 'large' })` → save PNG as default logo.

### Local image serving
Register custom protocol `gl-asset://` in main and map to the userData assets folder.
Renderer uses `gl-asset://<filename>` for `<img>` / CSS backgrounds.

### Window
- `fullscreen: true`, `frame: false`, `backgroundColor: '#000'`, `show: false` → show on `ready-to-show`.
- `app.requestSingleInstanceLock()` so double-clicking again just focuses the window.
- After successful launch: minimize launcher (setting `closeOnLaunch` default **false**, minimize true).

### Keyboard map
| Key               | Action                                                       |
|-------------------|--------------------------------------------------------------|
| ← / →             | Move focus between games (wrap-around off)                   |
| Home / End        | First / last game                                            |
| Enter / Space     | Play focused game                                            |
| Esc               | Exit launcher (confirm if a game is running? no — just quit) |
| A                 | Open Add Game modal                                          |
| Delete            | Remove game (with confirm)                                   |
| Mouse hover       | Focus tile                                                   |
| Mouse click       | Focus tile; click Play to launch                             |
| Double-click tile | Play                                                         |
| Mouse wheel       | Scroll focus left/right                                      |

### Animations (Framer Motion)
- Tile: `animate={{ scale: focused ? 1.15 : 1, opacity: focused ? 1 : 0.6 }}`, spring stiffness ~300.
- Background: `AnimatePresence` crossfade 400 ms between posters, plus `blur(2px)` and
  `linear-gradient(to top, #000 10%, transparent 60%)` overlay.
- Row: translate so the focused tile stays horizontally centered/left-third.

## Build & Shortcut
`electron-builder.yml`
```yaml
appId: com.manoj.gamelauncher
productName: Game Launcher
win:
  target: nsis
nsis:
  oneClick: true
  createDesktopShortcut: always
  createStartMenuShortcut: true
```
Scripts: `dev` (vite + electron), `build`, `dist` (electron-builder).

## Milestones
1. **M1 — Skeleton**: Electron + Vite + React + Tailwind running, fullscreen window, Esc quits.
2. **M2 — Data**: games.json store, IPC, hard-code 3 sample games to test.
3. **M3 — UI**: Background, GameRow, GameTile, PlayButton, PS5-style focus animations.
4. **M4 — Input**: keyboard nav + mouse hover/click/wheel.
5. **M5 — Launch**: spawn exe, error toasts, lastPlayed update.
6. **M6 — Add/Edit/Remove games**: file dialogs, icon extraction, poster picker, modal UI.
7. **M7 — Packaging**: installer + desktop shortcut, single-instance lock, app icon.
8. **M8 (optional)**: gamepad support (Gamepad API), drive scan for `.exe`, playtime tracking, sort by recent.

## Acceptance Criteria
- [ ] Desktop shortcut opens launcher fullscreen in < 1.5 s.
- [ ] Games from C:, D:, E: all launch correctly with proper working directory.
- [ ] Each tile shows logo + name; focused game changes the background poster smoothly.
- [ ] ← → Enter Esc work; mouse hover/click/wheel work.
- [ ] Play button visible for focused game and starts the exe.
- [ ] Missing exe shows a friendly error (no crash).
- [ ] Games persist after app restart.
- [ ] Empty state guides user to add first game.
- [ ] No `nodeIntegration`; renderer has no direct Node access.
- [ ] `npm run dist` produces a working installer.