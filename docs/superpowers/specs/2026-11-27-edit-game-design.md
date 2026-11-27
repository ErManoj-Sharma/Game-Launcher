# Edit game details — short design

## Intent

The user wants to fix a game's saved details without adding and deleting it: from the ⋮ menu, edit the display name, the executable path, and the Steam App ID.

## Goals

- ⋮ menu gains an **Edit game** row between Add poster and Delete.
- The dialog opens prefilled with Name, Game exe and Steam App ID; the exe can be re-picked with Browse…
- Save persists changes to `games.json` and keeps the same internal game id.
- If the Steam App ID changes, cached Steam art for that game is removed and new art is fetched; a custom poster stays in place.

## Non-goals / anti-goals

- No editing of the internal slug id, launch args or working directory.
- No deletion of game files or custom posters.
- No change to keyboard shortcuts or the add flow.

## Constraints

- Windows paths are chosen in a native dialog and stored verbatim; no WSL path rewriting.
- `isValidGameId` / `knownGame` validation stays at the IPC boundary.
- Reuse the existing `AddGameModal` component; no new form component.

## Approaches considered

1. **Reuse AddGameModal with an optional `game` prop** (chosen): one form serves add and edit; edit mode prefills fields and calls a new update IPC. Cost: one conditional in the form; benefits: no duplicated layout.
2. **Separate EditGameModal**: clearer ownership but ~100 duplicated lines for identical fields. Rejected as needless duplication.

## Design

- `src/types.ts`: add `UpdateGameInput` (`id`, `name`, `exePath`, `steamAppId?`) and `Api.updateGame(input): Promise<AddResult>`.
- `electron/store.ts`: `updateGame(file, input): Game | null` updates only name, exePath and steamAppId on the matching id; preserves id, lastPlayed, args and workingDir.
- `electron/steam-art.ts`: `clearArt(dir, id)` removes the three cached Steam art files for that id, ignoring missing files.
- `electron/main.ts`: `games:update` IPC validates name, exe existence and known id; when the App ID changed it clears cached art and refetches in the background; emits `games:changed` on success.
- `electron/preload.ts`: expose `updateGame`.
- `src/components/AddGameModal.tsx`: optional `game` prop; edit title, prefill on open, hide the custom-poster picker in edit mode, call `updateGame` for save. Validation and error display stay shared.
- `src/components/PlayButton.tsx` / `Stage.tsx` / `App.tsx`: add `onEdit` callback and the "Edit game" menu row; App tracks an `edit` modal and reloads games after save.

## Left to the builder

- Tests for store update, art clearing and the edit-mode dialog rendering.
- Verify typecheck, tests, build and the Windows build; the user checks the dialog on Windows.
