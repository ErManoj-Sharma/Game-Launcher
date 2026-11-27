# Game launcher

PS5-style fullscreen launcher for local Windows games. Arrow keys / wheel / mouse to pick a game, Enter or **Play** to launch its `.exe`.

## Install on Windows (no Node needed)

1. Copy `release/Game launcher Setup 1.0.0.exe` from WSL to Windows, for example to your Desktop:
   - From PowerShell: `Copy-Item '\\wsl.localhost\Ubuntu\home\manoj\launcher\release\Game launcher Setup 1.0.0.exe' "$env:USERPROFILE\Desktop"`
2. Double-click the installer and choose an install folder. Desktop and Start-menu shortcuts are created.
3. Open **Game launcher** from the desktop or Start menu.

For a no-install copy, `release/win-unpacked` still works: copy that folder to Windows and run `Game launcher.exe`.

The library is seeded on first run into `%APPDATA%\GameLauncher`. Seeded games use the bundled art in `seed`; newly added games fetch art from Steam when given an App ID.

## Run in WSL during development

```bash
cd /home/manoj/launcher
npm start          # builds renderer + electron main, then opens the window
```

`Esc` quits. `A` adds a game. `Shift+Delete` removes the selected game (files on disk are untouched).

## Build / test

```bash
npm test               # vitest
npm run typecheck      # tsc --noEmit
npm run package:win    # rebuild and produce release/win-unpacked
npm run package:installer  # rebuild and produce release/Game launcher Setup 1.0.0.exe
```

The installer needs NSIS/Wine; from WSL it is built with:

```bash
docker run --rm \
  -v "$PWD:/project" \
  -v "$HOME/.cache/electron:/root/.cache/electron" \
  -v "$HOME/.cache/electron-builder:/root/.cache/electron-builder" \
  electronuserland/builder:wine \
  /bin/bash -c "cd /project && npm run build:app && npx electron-builder --win nsis"
```

Docker writes `dist` and `release` as root. Before running a host-side build again, fix ownership with:

```bash
docker run --rm -v "$PWD:/project" electronuserland/builder:wine chown -R "$(id -u):$(id -g)" /project/dist /project/release
```

`npm run fetch-art -- <steamAppId> <gameId>` refreshes cover art into `data/assets`.

## Publishing an update

1. Bump `version` in `package.json` and commit the change.
2. Push a matching tag, e.g. `git tag 1.0.1 && git push origin 1.0.1` (a leading `v` works too).
3. The `Release` GitHub Action builds the Windows installer and uploads it with `latest.yml` to that release.
4. Installed copies detect the new release on startup, download it quietly, and show a bell on **Update app**; one click applies it. Nothing installs without that click.

Installs made from `1.0.0` have no update feed baked in, so they need **one manual install** of the first update-enabled release. All later releases update from inside the app.
