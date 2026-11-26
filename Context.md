# context.md — Game Launcher

## Who / Environment
- Developer: Manoj, full-stack dev (React, TypeScript, Tailwind-style utility CSS, Node).
- Target OS: **Windows 10/11 only**.
- Games are installed on multiple drives (`C:\`, `D:\`, `E:\`) and start via their own `.exe`.
- The launcher itself is a small app installed once, with a **desktop shortcut**.

## Problem
Games are scattered across drives. I want one console-style screen (PS5 inspired) where I see
all my games as tiles, pick one with keyboard or mouse, and press **Play** to start it.

## Core Behaviour (non-negotiable)
1. Double-click the launcher icon on desktop → fullscreen UI opens fast (< 1.5 s).
2. Each game = **logo/icon tile + game name below it**.
3. Selected game shows a **large background poster/image** behind the UI (smooth crossfade).
4. Navigate with **keyboard** (←/→, Enter, Esc) and **mouse** (hover, click, wheel).
5. A prominent **Play** button launches the game's `.exe` (correct working directory).
6. Adding a game = pick its `.exe` once; launcher remembers it (persisted JSON).

## Chosen Stack (decision already made)
| Layer     | Choice                                 | Why                                                      |
|-----------|----------------------------------------|----------------------------------------------------------|
| Shell     | **Electron** (latest stable)           | Spawn exes, fullscreen, desktop shortcut, easy installer |
| UI        | **React + TypeScript + Vite**          | Matches existing skills                                  |
| Styling   | **Tailwind CSS**                       | Fast, compact layouts                                    |
| Animation | **Framer Motion**                      | PS5-like smooth focus/scale/crossfade                    |
| Storage   | JSON file in `app.getPath('userData')` | Simple, no DB needed                                     |
| Packaging | **electron-builder** (NSIS)            | Creates installer + desktop shortcut                     |

## Design Reference — PS5 Home Style
- Dark, cinematic. Full-bleed blurred poster as background with dark gradient overlay.
- Horizontal row of square tiles near the lower-middle of the screen.
- **Focused tile**: scales ~1.15, soft white glow/ring, others dim to ~60% opacity.
- Game name appears below focused tile (all tiles show name, focused one is bright).
- Large **Play** pill button under/near the focused game title.
- Subtle top bar: launcher name (left), clock (right).
- Font: clean sans (Inter / system UI). Transitions 200–350 ms, ease-out.

## Constraints
- No cloud, no accounts, no internet required.
- Security: `contextIsolation: true`, `nodeIntegration: false`, preload + whitelisted IPC only.
- Never run arbitrary shell strings; launch via `spawn(exePath, args, { cwd, detached: true })`.
- Local images must be served safely (custom protocol, not `file://` with webSecurity off).
- Keep code compact, typed, and commented only where non-obvious.

## Out of Scope (v1)
Store integrations (Steam/Epic), achievements, cloud sync, mod management, controller remapping.

## Definition of Done (v1)
See `project.md` → Acceptance Criteria.