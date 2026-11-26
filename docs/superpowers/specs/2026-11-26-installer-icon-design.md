# Windows installer, icon and app name — short design

## Intent

The launcher is built in WSL but used on Windows. Today `npm run package:win` only emits `release/win-unpacked`, so there is nothing to install. The user wants a proper guided Windows installer, the gamepad from the header as the app icon, and the visible app name "Game launcher".

## Goals

- Produce `release/Game launcher Setup 1.0.0.exe` from WSL.
- Guided install: choose install folder, desktop and Start-menu shortcuts, uninstall entry.
- App/exe/installer icon matches the header gamepad SVG.
- Visible app name is "Game launcher" in the UI, installer and shortcuts.
- Keep the existing unpacked build working; build entirely in WSL, no Node on Windows.

## Non-goals / anti-goals

- No code signing, auto-update or custom wizard artwork.
- No change to the data folder: it stays `%APPDATA%\GameLauncher` so saved games and posters survive the rename.
- No Windows-side tooling or manual steps beyond running the installer.

## Constraints

- electron-builder 26 needs the NSIS tool (Wine) to cross-build Windows installers from Linux. Docker is available in WSL; the `electronuserland/builder:wine` image will be pulled there.
- electron-builder auto-discovers `build/icon.svg` and rasterizes it for Windows; minimum Windows icon size is 256×256, SVG is preferred.

## Approaches considered

1. **Guided NSIS setup** (chosen): `nsis.oneClick: false`, allow install-directory choice, keep desktop/Start shortcuts. Gives a normal Setup.exe and an uninstall entry; needs Wine/Docker at build time.
2. **One-click NSIS**: silent, no prompts, per-machine/admin; less control for the user. Rejected.
3. **Keep dir-only build and hand-copy**: no installer at all. Rejected as it does not meet the request.

## Design

- Copy the header gamepad SVG from `src/components/TopBar.tsx` to `build/icon.svg` (same gradient, D-pad and buttons, no text).
- `package.json`: `productName: "Game launcher"`, `win.target: ["dir", "nsis"]`, `nsis.oneClick: false`, `nsis.allowToChangeInstallationDirectory: true`; keep existing shortcuts and `appId`.
- Add `package:installer` script (`npm run build:app && electron-builder --win nsis`); leave `package:win` producing `win-unpacked`.
- Change the `TopBar` label to "Game launcher". Keep `app.setName('GameLauncher')` in `electron/main.ts` unchanged.
- Update README with the installer flow and the new script.
- No application logic or data-format changes; no new npm dependencies.

## Left to the builder

- Verify the NSIS build succeeds from WSL (pull the Wine builder image if needed).
- Confirm the icon renders in the generated setup and exe; Windows-side visual check is the user's.
