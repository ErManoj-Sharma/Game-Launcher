# Windows Installer, Icon and App Name Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce a guided Windows installer named "Game launcher" using the header gamepad as its icon, built from WSL with no Windows-side tooling.

**Architecture:** electron-builder already owns packaging; only its config, a build-resource SVG, and the visible header label change. NSIS cross-builds from Linux through the Wine Docker image; no application logic or data format changes.

**Tech Stack:** Electron 38, electron-builder 26 (NSIS), React/TypeScript/Vite, Docker (Wine), Vitest.

**Spec:** `docs/superpowers/specs/2026-11-26-installer-icon-design.md`

## Global Constraints

- Build only in WSL; the user runs and tests on Windows. Never install Node on Windows.
- Visible app name exactly `Game launcher`; keep `app.setName('GameLauncher')` so `%APPDATA%\GameLauncher` and saved data do not move.
- Keep the existing `npm run package:win` unpacked build working.
- No new npm dependencies, no code signing, no auto-update.
- Do not modify `Context.md`, `Project.md`, or `Agent-Prompt.md`.

## Review Focus

- Real installer: the Windows artifact must be a runnable NSIS Setup.exe, not another unpacked folder — Task 2 asserts `release/Game launcher Setup 1.0.0.exe` exists and is non-empty.
- Icon identity: the exe and installer must use the header gamepad, not Electron's default icon — Task 1 asserts `build/icon.svg` carries the header gradient and D-pad; Task 2 checks the build log has no `default Electron icon` warning.
- Name consistency: installer, shortcuts and header all read `Game launcher` — Task 1 asserts `productName` and the TopBar label.
- Data continuity: renaming the app must not relocate `%APPDATA%\GameLauncher` — Task 1 asserts `app.setName('GameLauncher')` is still present in `electron/main.ts`.
- WSL-only build: NSIS needs Wine on Linux — Task 2 runs electron-builder inside `electronuserland/builder:wine` via Docker, with no Windows-side install.

---

### Task 1: Icon, packaging config and visible name

**Files:**
- Create: `build/icon.svg`
- Modify: `package.json`
- Modify: `src/components/TopBar.tsx:42`
- Test: `test/package-config.test.ts`

**Interfaces:**
- Consumes: header SVG in `src/components/TopBar.tsx:24-40`; `app.setName('GameLauncher')` in `electron/main.ts:20`.
- Produces: `build/icon.svg` auto-discovered by electron-builder; `productName`, `win.target`, `nsis` options, `scripts.package:installer` in `package.json`.

- [ ] **Step 1: Write the failing test**

Create `test/package-config.test.ts`:

```ts
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const root = process.cwd()

describe('windows packaging', () => {
  it('names the app Game launcher everywhere it is visible', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
    expect(pkg.productName).toBe('Game launcher')
    expect(fs.readFileSync(path.join(root, 'src/components/TopBar.tsx'), 'utf8')).toContain('>Game launcher<')
  })

  it('keeps the user data folder stable across the rename', () => {
    expect(fs.readFileSync(path.join(root, 'electron/main.ts'), 'utf8')).toContain("app.setName('GameLauncher')")
  })

  it('builds a guided NSIS installer alongside the unpacked app', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
    expect(pkg.build.win.target).toContain('nsis')
    expect(pkg.build.win.target).toContain('dir')
    expect(pkg.build.nsis.oneClick).toBe(false)
    expect(pkg.build.nsis.allowToChangeInstallationDirectory).toBe(true)
    expect(pkg.build.nsis.createDesktopShortcut).toBe(true)
    expect(pkg.build.nsis.createStartMenuShortcut).toBe(true)
    expect(pkg.scripts['package:installer']).toContain('--win nsis')
  })

  it('ships the header gamepad as the app icon', () => {
    const svg = fs.readFileSync(path.join(root, 'build/icon.svg'), 'utf8')
    expect(svg).toContain('viewBox="0 -8 48 48"')
    expect(svg).toContain('#38bdf8')
    expect(svg).toContain('#2563eb')
    expect(svg).toContain('M13 9h3v3h3v3h-3v3h-3v-3h-3v-3h3z')
  })
})
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npx vitest run test/package-config.test.ts`
Expected: FAIL (missing `package.json` values, `build/icon.svg`, and label).

- [ ] **Step 3: Add the icon SVG**

Create `build/icon.svg` as a square version of the header gamepad: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 -8 48 48">` containing the header's `linearGradient` (`#38bdf8` → `#2563eb`), the body path, D-pad path and four white circles from `src/components/TopBar.tsx:24-40`. No text.

- [ ] **Step 4: Update packaging config**

In `package.json`: set `productName` to `Game launcher`; set `build.win.target` to `["dir", "nsis"]`; set `build.nsis.oneClick` to `false` and add `allowToChangeInstallationDirectory: true`; keep `appId`, `defaultArch`, shortcut flags and `directories` unchanged. Add script `"package:installer": "npm run build:app && electron-builder --win nsis"`.

- [ ] **Step 5: Update the header label**

In `src/components/TopBar.tsx:42`, change the visible text from `Game Launcher` to `Game launcher`. Leave the SVG untouched.

- [ ] **Step 6: Verify**

Run: `npx vitest run && npm run typecheck && npm run build`
Expected: all tests pass (including the 4 new ones), typecheck clean, Vite build succeeds.

- [ ] **Step 7: Commit**

```bash
git add build/icon.svg package.json src/components/TopBar.tsx test/package-config.test.ts
git commit -m "feat: add guided installer config and gamepad app icon"
```

---

### Task 2: Build and document the Windows installer

**Files:**
- Modify: `README.md`
- Output (generated, ignored): `release/Game launcher Setup 1.0.0.exe`

**Interfaces:**
- Consumes: `package:installer` script and `build/icon.svg` from Task 1.
- Produces: a Windows NSIS installer and an updated README install flow.

- [ ] **Step 1: Build the installer from WSL**

Run:

```bash
docker run --rm \
  -v "$PWD:/project" \
  -v "$HOME/.cache/electron:/root/.cache/electron" \
  -v "$HOME/.cache/electron-builder:/root/.cache/electron-builder" \
  electronuserland/builder:wine \
  /bin/bash -c "cd /project && npm run build:app && npx electron-builder --win nsis"
```

Expected: exit 0. If the image is missing, Docker pulls it first. The log must not contain `default Electron icon is used`.

- [ ] **Step 2: Verify the artifact**

Run: `ls -lh 'release/Game launcher Setup 1.0.0.exe' && file 'release/Game launcher Setup 1.0.0.exe'`

Expected: a non-empty Windows PE executable. Also run `npm run package:win` and confirm `release/win-unpacked/Game Launcher.exe` still exists — the old unpacked flow must keep working.

- [ ] **Step 3: Update README**

Replace the unpacked-copy instructions with the installer as the primary path: copy `release/Game launcher Setup 1.0.0.exe` to Windows, double-click it, choose an install folder (desktop and Start-menu shortcuts are created). Keep a short note that `release/win-unpacked` still works for a no-install copy. Update the build/test section with `npm run package:installer` and the Docker/Wine requirement. Keep the existing data-folder line intact.

- [ ] **Step 4: Verify and commit**

Run: `npx vitest run && npm run typecheck`
Expected: all tests pass, typecheck clean.

```bash
git add README.md
git commit -m "docs: document Windows installer"
```
