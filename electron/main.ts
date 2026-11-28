import { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } from 'electron'
import path from 'node:path'
import fs from 'node:fs'
import { spawn } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { addGame, loadGames, removeGame, touchLastPlayed, updateGame, validateUpdateInput } from './store'
import {
  ART_KINDS,
  artFile,
  clearArt,
  clearCustomPoster,
  fetchArt,
  findCustomPoster,
  isPosterPath,
  replaceCustomPoster,
  isValidGameId,
  missingArt,
} from './steam-art'
import type { AddGameInput, ArtKind, Game, GameWithArt, PlayResult, UpdateGameInput } from '../src/types'
import { checkForUpdates, getUpdateState, initUpdates, installUpdate } from './updates'
import { playIdFromArgs, recentGamesCategory } from './jump-list'

app.setName('GameLauncher')

const USER_DATA = app.getPath('userData')
const GAMES_FILE = path.join(USER_DATA, 'games.json')
const ASSETS_DIR = path.join(USER_DATA, 'assets')
const SEED_DIR = app.isPackaged
  ? path.join(process.resourcesPath, 'seed')
  : path.join(__dirname, '..', 'data')

let win: BrowserWindow | null = null
const iconCache = new Map<string, string | null>()

protocol.registerSchemesAsPrivileged([
  { scheme: 'gl-asset', privileges: { standard: true, secure: true, supportFetchAPI: true } },
])

function artFor(id: string): Partial<Record<ArtKind, string>> {
  const art: Partial<Record<ArtKind, string>> = {}
  for (const kind of ART_KINDS) {
    const file = artFile(id, kind)
    if (fs.existsSync(path.join(ASSETS_DIR, file))) art[kind] = `gl-asset://assets/${file}`
  }
  const custom = findCustomPoster(ASSETS_DIR, id)
  if (custom) {
    const url = `gl-asset://assets/${path.basename(custom)}`
    art.poster = url
    art.hero = url
  }
  return art
}

function withArt(game: Game): GameWithArt {
  return {
    ...game,
    art: artFor(game.id),
    ...(findCustomPoster(ASSETS_DIR, game.id) ? { customPoster: true } : {}),
  }
}

function knownGame(id: string): boolean {
  return isValidGameId(id) && loadGames(GAMES_FILE).some((g) => g.id === id)
}

function setCustomPoster(id: string, sourcePath: string): { ok: boolean; error?: string } {
  if (!knownGame(id)) return { ok: false, error: 'Unknown game.' }
  if (typeof sourcePath !== 'string' || !isPosterPath(sourcePath) || !fs.existsSync(sourcePath)) {
    return { ok: false, error: 'Choose a PNG, JPG, or WebP image.' }
  }
  try {
    fs.mkdirSync(ASSETS_DIR, { recursive: true })
    return replaceCustomPoster(ASSETS_DIR, id, sourcePath)
  } catch (err) {
    return { ok: false, error: `Could not save poster: ${(err as Error).message}` }
  }
}

function getGames(): GameWithArt[] {
  return loadGames(GAMES_FILE).map(withArt)
}

function seedIfEmpty(): void {
  if (fs.existsSync(GAMES_FILE)) return
  const seedGames = path.join(SEED_DIR, 'games.json')
  if (!fs.existsSync(seedGames)) return
  fs.mkdirSync(ASSETS_DIR, { recursive: true })
  fs.copyFileSync(seedGames, GAMES_FILE)
  const seedAssets = path.join(SEED_DIR, 'assets')
  if (fs.existsSync(seedAssets)) fs.cpSync(seedAssets, ASSETS_DIR, { recursive: true })
}

function fetchArtInBackground(id: string, appid: number): void {
  if (missingArt(ASSETS_DIR, id).length === 0) return
  fetchArt(appid, ASSETS_DIR, id)
    .catch(() => undefined)
    .finally(() => win?.webContents.send('games:changed'))
}

function createWindow(): void {
  win = new BrowserWindow({
    width: 1600,
    height: 900,
    fullscreen: true,
    frame: false,
    show: false,
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  })

  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  win.once('ready-to-show', () => win?.show())
  win.on('closed', () => {
    win = null
  })
}

function refreshJumpList(): void {
  if (process.platform !== 'win32') return
  const removedIds = app
    .getJumpListSettings()
    .removedItems.map((item) => playIdFromArgs([item.args ?? '']))
    .filter((id): id is string => id !== null)
  const category = recentGamesCategory(loadGames(GAMES_FILE), (p) => fs.existsSync(p), removedIds)
  app.setJumpList(category ? [category] : null)
}

function playGameById(id: string): PlayResult {
  const game = loadGames(GAMES_FILE).find((g) => g.id === id)
  if (!game) return { ok: false, error: 'That game is no longer in the list.' }
  if (!fs.existsSync(game.exePath)) {
    return { ok: false, error: `${path.basename(game.exePath)} not found — it may have moved.` }
  }

  const exeName = path.basename(game.exePath)
  try {
    const child = spawn(game.exePath, game.args ?? [], {
      cwd: game.workingDir ?? path.dirname(game.exePath),
      detached: true,
      stdio: 'ignore',
    })
    child.on('error', (err: NodeJS.ErrnoException) => {
      // Some games refuse to start without elevation; hand those to the shell.
      if (err.code === 'EACCES' || err.code === 'EFTYPE') {
        void shell.openPath(game.exePath)
        return
      }
      win?.show()
      win?.webContents.send('launch:error', `Could not start ${exeName}: ${err.message}`)
    })
    child.unref()
  } catch (err) {
    return { ok: false, error: `Could not start ${exeName}: ${(err as Error).message}` }
  }

  touchLastPlayed(GAMES_FILE, id)
  refreshJumpList()
  setTimeout(() => win?.minimize(), 800)
  return { ok: true }
}

function registerIpc(): void {
  ipcMain.handle('games:get', () => getGames())

  ipcMain.handle('dialog:pickExe', async () => {
    if (!win) return null
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Choose the game executable',
      properties: ['openFile'],
      filters: [{ name: 'Programs', extensions: ['exe'] }],
    })
    return canceled || !filePaths.length ? null : filePaths[0]
  })

  ipcMain.handle('dialog:pickPoster', async () => {
    if (!win) return null
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Choose a poster image',
      properties: ['openFile'],
      filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp'] }],
    })
    return canceled || !filePaths.length ? null : filePaths[0]
  })

  ipcMain.handle('games:add', (_event, input: AddGameInput) => {
    const name = typeof input?.name === 'string' ? input.name.trim() : ''
    const exePath = typeof input?.exePath === 'string' ? input.exePath : ''
    if (!name) return { ok: false, error: 'Give the game a name.' }
    if (!exePath || !fs.existsSync(exePath)) return { ok: false, error: 'That .exe could not be found.' }

    const game = addGame(GAMES_FILE, { name, exePath, steamAppId: input.steamAppId })
    if (input.posterPath) setCustomPoster(game.id, input.posterPath)
    if (game.steamAppId) fetchArtInBackground(game.id, game.steamAppId)
    return { ok: true, game: withArt(game) }
  })

  ipcMain.handle('games:update', (_event, input: UpdateGameInput) => {
    const id = typeof input?.id === 'string' ? input.id : ''
    if (!knownGame(id)) return { ok: false, error: 'That game is no longer in the list.' }
    const error = validateUpdateInput(input)
    if (error) return { ok: false, error }

    const before = loadGames(GAMES_FILE).find((g) => g.id === id)
    const game = updateGame(GAMES_FILE, input)
    if (!game) return { ok: false, error: 'That game is no longer in the list.' }
    if (before?.steamAppId !== game.steamAppId) {
      clearArt(ASSETS_DIR, id)
      if (game.steamAppId) fetchArtInBackground(id, game.steamAppId)
    }
    win?.webContents.send('games:changed')
    refreshJumpList()
    return { ok: true, game: withArt(game) }
  })

  ipcMain.handle('games:setPoster', (_event, id: string, posterPath: string) => {
    const result = setCustomPoster(id, posterPath)
    if (result.ok) win?.webContents.send('games:changed')
    return result
  })

  ipcMain.handle('games:clearPoster', (_event, id: string) => {
    if (!knownGame(id)) return false
    const ok = clearCustomPoster(ASSETS_DIR, id) && !findCustomPoster(ASSETS_DIR, id)
    if (ok) win?.webContents.send('games:changed')
    return ok
  })

  ipcMain.handle('games:remove', (_event, id: string) => {
    if (typeof id !== 'string') return false
    const removed = removeGame(GAMES_FILE, id)
    if (removed) {
      win?.webContents.send('games:changed')
      refreshJumpList()
    }
    return removed
  })

  ipcMain.handle('games:play', (_event, id: string) => playGameById(id))

  ipcMain.handle('games:openLocation', async (_event, id: string) => {
    const game = loadGames(GAMES_FILE).find((g) => g.id === id)
    if (!game) return { ok: false, error: 'That game is no longer in the list.' }
    if (!fs.existsSync(game.exePath)) {
      return { ok: false, error: `${path.basename(game.exePath)} not found — it may have moved.` }
    }
    try {
      await shell.showItemInFolder(game.exePath)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: `Could not open the folder: ${(err as Error).message}` }
    }
  })

  ipcMain.handle('steam:findId', (_event, name: string) => {
    const q = encodeURIComponent(String(name ?? '').slice(0, 120))
    return shell.openExternal(`https://store.steampowered.com/search/?term=${q}`)
  })

  ipcMain.handle('game:icon', async (_event, exePath: string) => {
    if (typeof exePath !== 'string' || !exePath) return null
    if (iconCache.has(exePath)) return iconCache.get(exePath) ?? null
    let icon: string | null = null
    try {
      const image = await app.getFileIcon(exePath, { size: 'large' })
      icon = image.isEmpty() ? null : image.toDataURL()
    } catch {
      icon = null
    }
    iconCache.set(exePath, icon)
    return icon
  })

  ipcMain.handle('window:toggleFullscreen', () => {
    if (win) win.setFullScreen(!win.isFullScreen())
  })

  ipcMain.handle('app:quit', () => app.quit())

  ipcMain.handle('updates:getState', () => getUpdateState())
  ipcMain.handle('updates:check', () => checkForUpdates())
  ipcMain.handle('updates:install', () => installUpdate())
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', (_event, argv) => {
    const playId = playIdFromArgs(argv)
    if (playId) {
      playGameById(playId)
      return
    }
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.show()
    win.focus()
  })

  app.whenReady().then(() => {
    seedIfEmpty()
    const playId = playIdFromArgs(process.argv)
    if (playId) {
      try {
        playGameById(playId)
      } finally {
        app.quit()
      }
      return
    }

    refreshJumpList()

    protocol.handle('gl-asset', (request) => {
      const name = path.basename(decodeURIComponent(new URL(request.url).pathname))
      const file = path.join(ASSETS_DIR, name)
      if (!fs.existsSync(file)) return new Response('Not found', { status: 404 })
      return net.fetch(pathToFileURL(file).toString())
    })

    registerIpc()
    createWindow()
    initUpdates(() => win)

    for (const game of loadGames(GAMES_FILE)) {
      if (game.steamAppId) fetchArtInBackground(game.id, game.steamAppId)
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => app.quit())
}
