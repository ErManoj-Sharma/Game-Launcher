# Game Launcher

PS5-style fullscreen launcher for local Windows games. Arrow keys / wheel / mouse to pick a game, Enter or **Play** to launch its `.exe`.

## Run on Windows (no Node needed)

1. Copy the whole `release/win-unpacked` folder from WSL to Windows, e.g. to `C:\Users\<you>\Desktop\Game Launcher`.
   - From PowerShell: `Copy-Item -Recurse '\\wsl.localhost\Ubuntu\home\manoj\launcher\release\win-unpacked' 'C:\Users\<you>\Desktop\Game Launcher'`
2. Double-click **`Game Launcher.exe`**.
3. Optional: right-click `Game Launcher.exe` → *Send to* → *Desktop (create shortcut)*.

The library is seeded on first run into `%APPDATA%\GameLauncher`. Seeded games use the bundled art in `seed`; newly added games fetch art from Steam when given an App ID.

## Run in WSL during development

```bash
cd /home/manoj/launcher
npm start          # builds renderer + electron main, then opens the window
```

`Esc` quits. `A` adds a game. `Shift+Delete` removes the selected game (files on disk are untouched).

## Build / test

```bash
npm test           # vitest
npm run typecheck  # tsc --noEmit
npm run package:win  # rebuild and produce release/win-unpacked
```

`npm run fetch-art -- <steamAppId> <gameId>` refreshes cover art into `data/assets`.
