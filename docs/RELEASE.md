# Releasing a new version

This is the checklist for bumping the version, publishing a GitHub release, and making sure the in-app updater works.

## The three versions you will see

| Thing | Example | Set where |
| --- | --- | --- |
| App version | `1.0.2` | `package.json` → `version` (no `v`) |
| Git/GitHub tag | `v1.0.2` | created locally, then pushed |
| Release title | `v1.0.2` | created automatically by the Release workflow |

The workflow accepts `1.0.2` or `v1.0.2` as the tag, but **use `v1.0.2`** so the tag and the release title match what electron-builder creates by default. The workflow strips the leading `v` and checks it equals `package.json` version, so they must otherwise be identical.

## How in-app updating works (30-second version)

1. Each NSIS installer contains `resources/app-update.yml` pointing at `ErManoj-Sharma/Game-Launcher`.
2. A packaged app checks GitHub on startup. Dev builds (`npm start`) never contact the feed.
3. If a newer release exists, electron-updater reads that release's `latest.yml` and downloads the installer quietly.
4. The ⋮ menu shows a bell and `Update available — X.Y.Z (installed A.B.C)`. Nothing installs automatically.
5. Clicking **Update app** installs the downloaded file and restarts the app.

A release is only usable by the updater when it contains **`latest.yml`** and the installer file named in that YAML. An installer alone is not enough.

## Pushing a new feature (step by step)

Use this whenever feature code is committed and you want users to download it. Replace `1.0.2` with the next version everywhere. The current version is `1.0.1`.

**Before you start:** if installs on `1.0.1` still fail with a `latest.yml` 404, do the one-time repair in [Repairing the current 1.0.1 release](#repairing-the-current-101-release) first. Otherwise those users will not see your new version.

### 1. Push the feature code

```bash
cd /home/manoj/launcher
git status -sb
git push origin master
```

`git status -sb` should be clean — no uncommitted files.

### 2. Bump the version

```bash
npm version 1.0.2 --no-git-tag-version
```

This updates both `package.json` and `package-lock.json`. Do **not** run plain `npm version 1.0.2`: that also creates a local git commit and tag before you have reviewed anything.

Never edit `version` by hand in only one file — the lockfile must match.

### 3. Verify locally

```bash
npm test
npm run typecheck
npm run build:app
npm run package:win
```

Optional: build the installer too, to check it produces `release/Game launcher Setup 1.0.2.exe` and `release/latest.yml`:

```bash
docker run --rm -v "$PWD:/project" electronuserland/builder:wine \
  bash -lc "cd /project && npm run build:app && npx electron-builder --win nsis"
docker run --rm -v "$PWD:/project" electronuserland/builder:wine \
  chown -R "$(id -u):$(id -g)" /project/dist /project/release
```

### 4. Commit and push the bump

```bash
git add package.json package-lock.json
git commit -m "chore: bump version to 1.0.2"
git push origin master
```

### 5. Push the tag — this publishes the release

```bash
git tag v1.0.2
git push origin v1.0.2
```

Pushing the tag triggers the `Release` GitHub Action. It checks that the tag matches `package.json`, runs `npm ci`, builds the app, and publishes a full GitHub release with the installer, its blockmap, and `latest.yml`.

**Do not pre-create and publish the release in the GitHub UI.** electron-builder sees an already-published release for that version and skips uploading `latest.yml`. That is exactly what broke the 1.0.1 release. If you must create a release first, leave it as a **draft**.

### 6. Watch the workflow finish

Open <https://github.com/ErManoj-Sharma/Game-Launcher/actions/workflows/release.yml>, or from WSL:

```bash
gh run list --workflow=release.yml --limit 3
gh run watch
```

The run must show **success** for the commit from step 4. No token setup is needed — the workflow uses the repository's `GITHUB_TOKEN`.

### 7. Verify the published release

Open <https://github.com/ErManoj-Sharma/Game-Launcher/releases/latest> and confirm:

- release tag is `v1.0.2` (or `1.0.2`)
- assets include `latest.yml`
- assets include the installer named in `latest.yml` (spaces in the local filename become hyphens in the uploaded name, e.g. `Game-launcher-Setup-1.0.2.exe`)

Quick API check:

```bash
curl -s https://api.github.com/repos/ErManoj-Sharma/Game-Launcher/releases/latest \
  | grep '"name"'
curl -L https://github.com/ErManoj-Sharma/Game-Launcher/releases/latest/download/latest.yml
```

The second command must print `version: 1.0.2`. A green workflow run alone is not enough — always check these assets.

### 8. Verify in the app on Windows

1. Download the installer from <https://github.com/ErManoj-Sharma/Game-Launcher/releases/latest> and install it over the old version.
2. Open the app: the ⋮ menu's **Update app** row should say “You're up to date.”
3. On an older installed copy, a bell appears and one click installs the new version. Nothing installs automatically.

Dev builds (`npm start`) never check for updates — test with an installed build.

## Important rules

- One version, one tag, one release. Never reuse a tag or version number; electron-builder skips a release that was published more than two hours ago, so re-pushing the same tag will not fix a broken release.
- `app.setName('GameLauncher')` must stay before `app.getPath('userData')`. Changing it moves `%APPDATA%\GameLauncher` and loses installed games.
- `autoDownload` stays `true` and `autoInstallOnAppQuit` stays `false`. Updates install only on an explicit click.
- Copies installed from the original published `1.0.0` have no `app-update.yml` and need one manual install of an update-enabled release. After that, in-app updates work.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `latest.yml` 404 in the app | Release was created/published manually, so the workflow skipped uploads | Upload `latest.yml` to that release (see below) for this version; for future versions, only push the tag |
| Update found but download 404 | Installer on GitHub has a different name than the `url` in `latest.yml` | Upload the installer under the exact name written in `latest.yml` |
| Workflow succeeded but release has no assets | Release already published before the workflow ran | Same as above; never pre-publish the release |
| Workflow says tag does not match package version | Tag and `package.json` differ (e.g. `v1.0.2` vs `1.0.1`) | Delete the wrong tag, bump the version, push a matching tag |
| No bell in a dev build | Dev builds deliberately skip update checks | Test with an installed NSIS build, not `npm start` |
| Old 1.0.0 install never checks | It has no update feed baked in | Manually install one update-enabled release |

## Repairing the current 1.0.1 release

The published `1.0.1` release contains only `Game.launcher.Setup.1.0.1.exe` and no `latest.yml`. To repair it locally:

```bash
gh auth login
gh release upload 1.0.1 release/latest.yml --clobber
gh release upload 1.0.1 "release/Game-launcher-Setup-1.0.1.exe" --clobber
```

`release/latest.yml` references `Game-launcher-Setup-1.0.1.exe`, so the second command must use that exact filename. The old dotted-name asset can stay; it is harmless.

Verify:

```bash
curl -L https://github.com/ErManoj-Sharma/Game-Launcher/releases/download/1.0.1/latest.yml
```

It must print `version: 1.0.1` and a `url` matching the uploaded installer name. After that, restart the installed app and check **Update app** again.

## Where the files live

- Release workflow: `.github/workflows/release.yml`
- Publish settings: `package.json` → `build.publish` (`releaseType` must be `release`)
- Generated update metadata: `release/latest.yml` (build output, not source)
- Baked-in feed config: `release/win-unpacked/resources/app-update.yml`
