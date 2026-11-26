# Game action menu — short design

Date: 2026-11-26

## Intent

Replace the separate "Set poster" pill and trash icon beside Play with one three-dot menu containing **Add poster**, **Delete**, and **Open game location**. The user wants a cleaner stage with all per-game actions in one place.

## Goals

- One ⋮ button beside Play opens a small dropdown with the three named actions.
- Menu closes on outside click, on item selection, and on `Escape` (which currently quits the launcher globally).
- Add poster reuses the existing native picker; Delete reuses the existing confirmation dialog.
- Open game location reveals the game's `.exe` in Windows Explorer via `shell.showItemInFolder`, with a toast if it fails.

## Non-goals

- No new keyboard shortcut for the menu.
- No change to poster storage, art selection, or the confirmation dialog.

## Constraints

- Renderer calls main only through `window.api` (`contextIsolation`).
- WSL cannot render the Electron UI; verification is typecheck, unit tests, build, and Windows-side use.

## Approaches considered

1. Keep the three separate buttons and add a fourth — more clutter; rejected.
2. Replace both action buttons with one ⋮ menu — chosen; matches the request.

## Design

- `PlayButton` owns menu open state and renders the dropdown; the pill and trash button are removed.
- `Escape` while the menu is open is handled by a capture-phase listener in `PlayButton` so the global quit shortcut does not fire.
- New IPC `games:openLocation(id)` in main resolves the game from `games.json`, checks the `.exe` exists, calls `shell.showItemInFolder`, and returns `{ ok, error? }`; exposed as `Api.openGameLocation`.
- Review fixes folded in: validate renderer-supplied game ids (slug-only and present in `games.json`) before any poster file read/write; use a random temp name for poster copies; make `clearCustomPoster` report failure and have the IPC handler return `false` when a variant remains.

## Left to the builder

- Exact Tailwind classes for the dropdown, following the existing dark glass style.
