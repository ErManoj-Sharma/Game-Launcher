# Agent Prompt — Build "Game Launcher" for Windows

Read `context.md` and `project.md` in this repo first. They are the source of truth.
Then build the app described below, milestone by milestone (M1 → M7), and stop after each
milestone with a short summary and how to run/test it.

---

## Role
You are a senior Electron + React + TypeScript engineer with strong UI/UX taste.
Write concrete, working code. No pseudo-code, no placeholders, no "TODO: implement".

## Goal
Build a **Windows desktop game launcher** with a **PlayStation 5 home-screen inspired UI**.
It lives on the desktop as a shortcut. Games are installed on drives like C:, D:, E: and each
starts from its own `.exe`. The launcher lists the games, lets me select one, and starts it.

## What the user sees
1. Double-click the launcher icon → fullscreen cinematic screen opens.
2. **Background**: large poster/artwork of the currently focused game, slightly blurred,
   with a dark gradient overlay so text is readable. Poster crossfades (~400 ms) when focus changes.
3. **Game row**: horizontal row of square tiles, each showing the **game logo/icon** with the
   **game name below it**. Focused tile scales up (~1.15), gets a soft white glow ring, others dim.
4. **Play button**: large rounded pill button ("▶ Play") for the focused game, with the game
   title shown large above it. Enter key = Play.
5. **Top bar**: launcher title on the left, live clock on the right. Minimal.
6. **Empty state**: if no games exist, show a friendly "Add your first game" card.

## Interaction
- Keyboard: `←/→` move focus, `Home/End` jump, `Enter/Space` play, `Esc` quit launcher,
  `A` add game, `Delete` remove game (confirm).
- Mouse: hover focuses a tile, click focuses, double-click plays, wheel scrolls focus,
  click Play button to launch.
- Focus movement must auto-scroll the row so the focused tile stays in view/centered.
- All of it must feel smooth (Framer Motion springs, 200–350 ms).

## Adding games
- "Add Game" modal: user picks the `.exe` via native file dialog; name auto-filled from the
  exe filename (editable); logo auto-extracted via `app.getFileIcon` (can be replaced by a picked
  image); poster picked from an image file (optional, fallback to a default gradient poster).
- Copy chosen images into `%APPDATA%/GameLauncher/assets/` so they survive moving the originals.
- Persist to `%APPDATA%/GameLauncher/games.json` using the `Game` interface in `project.md`.
- Support edit and remove.

## Launching
- Use `child_process.spawn(exePath, args, { cwd: dirname(exePath), detached: true, stdio: 'ignore' })`
  then `child.unref()`. Never build shell command strings.
- If the exe is missing → show an in-UI toast error, do not crash.
- If spawn fails because the game needs elevation, fall back to `shell.openPath` and show a note.
- On success: update `lastPlayed`, minimize the launcher window.

## Tech Requirements
- Electron (latest stable) + Vite + React 18 + TypeScript (strict) + Tailwind CSS + Framer Motion.
- Security: `contextIsolation: true`, `nodeIntegration: false`, `sandbox` where possible,
  preload exposes only the typed `window.api` from `project.md`.
- Serve local images through a custom protocol (`gl-asset://`), not by disabling `webSecurity`.
- Single instance lock; second launch focuses the existing window.
- Window: fullscreen, frameless, black background, `show: false` until `ready-to-show`.
- Packaging: `electron-builder` NSIS installer with `createDesktopShortcut: always`.
- Keep UI **compact and clean**; use Tailwind utilities; extract small components.

## Folder Structure
Follow the structure in `project.md` exactly (electron/, src/components, src/hooks, etc.).

## Process Rules
- Work **iteratively**: finish one milestone, make sure it runs (`npm run dev`), then move on.
- After each milestone, output: (a) files changed, (b) how to run, (c) what to test.
- Prefer small, targeted fixes over rewrites when I report a bug.
- Don't add features outside `project.md` unless I ask. Suggest them at the end instead.
- Ask me only if something blocks progress; otherwise choose the sensible default and note it.

## Quality Bar
- Zero TypeScript errors, zero console errors on startup.
- 60 fps animations on a mid-range PC.
- Handles 0, 1, and 50+ games gracefully.
- Handles missing images, missing exes, corrupted `games.json` (back it up, start empty).

## Start Now
Begin with **M1 (Skeleton)**: scaffold the project, install dependencies, get a fullscreen
Electron window rendering a React + Tailwind page, with Esc to quit. Show me the exact
commands you ran and the resulting file tree.