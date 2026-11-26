const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { spawn } = require('node:child_process')
const { pathToFileURL } = require('node:url')
const { loadGames, addGame, removeGame } = require('./lib/store')
const { fetchArt, missingArt } = require('./lib/steam-art')

const DATA_DIR = app.isPackaged
  ? path.join(path.dirname(app.getPath('exe')), 'data')
  : path.join(__dirname, 'data')
const GAMES_FILE = path.join(DATA_DIR, 'games.json')
const ART_DIR = path.join(DATA_DIR, 'art')

let win = null

function artFor(id) {
  const dir = path.join(ART_DIR, id)
  const files = { poster: 'poster.jpg', logo: 'logo.png', hero: 'hero.jpg' }
  const art = {}
  for (const [kind, file] of Object.entries(files)) {
    const p = path.join(dir, file)
    art[kind] = fs.existsSync(p) ? pathToFileURL(p).href : null
  }
  return art.poster || art.logo || art.hero ? art : null
}

function listGames() {
  return loadGames(GAMES_FILE).games.map((g) => ({ ...g, art: artFor(g.id) }))
}

function refreshArt(game) {
  if (!game.steamAppId) return
  const dir = path.join(ART_DIR, game.id)
  if (missingArt(dir).length === 0) return
  fetchArt(game.steamAppId, dir)
    .catch(() => {})
    .finally(() => win && win.webContents.send('games:changed'))
}

function createWindow() {
  win = new BrowserWindow({
    width: 1600,
    height: 900,
    fullscreen: true,
    frame: false,
    show: false,
    backgroundColor: '#05060a',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  })
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'))
  win.once('ready-to-show', () => win.show())
  win.on('closed', () => {
    win = null
  })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.show()
    win.focus()
  })

  app.whenReady().then(() => {
    ipcMain.handle('games:list', () => listGames())

    ipcMain.handle('dialog:pickExe', async () => {
      const { canceled, filePaths } = await dialog.showOpenDialog(win, {
        title: 'Choose the game executable',
        properties: ['openFile'],
        filters: [{ name: 'Programs', extensions: ['exe'] }],
      })
      return canceled || !filePaths.length ? null : filePaths[0]
    })

    ipcMain.handle('games:add', (_event, input) => {
      const name = typeof input?.name === 'string' ? input.name.trim() : ''
      const exe = typeof input?.exe === 'string' ? input.exe : ''
      if (!name) return { ok: false, error: 'Give the game a name.' }
      if (!exe || !fs.existsSync(exe)) return { ok: false, error: 'That .exe could not be found.' }

      const game = addGame(GAMES_FILE, { name, exe, steamAppId: input.steamAppId })
      refreshArt(game)
      return { ok: true, game: { ...game, art: artFor(game.id) } }
    })

    ipcMain.handle('games:remove', (_event, id) => {
      if (typeof id !== 'string') return false
      const removed = removeGame(GAMES_FILE, id)
      if (removed) win.webContents.send('games:changed')
      return removed
    })

    ipcMain.handle('game:launch', (_event, id) => {
      const game = loadGames(GAMES_FILE).games.find((g) => g.id === id)
      if (!game) return { ok: false, error: 'That game is no longer in the list.' }
      if (!fs.existsSync(game.exe)) {
        return { ok: false, error: `${path.basename(game.exe)} not found — it may have moved.` }
      }

      try {
        const child = spawn(game.exe, [], {
          cwd: path.dirname(game.exe),
          detached: true,
          stdio: 'ignore',
        })
        child.on('error', (err) => {
          if (win) {
            win.show()
            win.webContents.send('launch:error', `Could not start ${path.basename(game.exe)}: ${err.message}`)
          }
        })
        child.unref()
      } catch (err) {
        return { ok: false, error: `Could not start ${path.basename(game.exe)}: ${err.message}` }
      }

      setTimeout(() => win && win.hide(), 800)
      return { ok: true }
    })

    ipcMain.handle('shell:findId', (_event, name) => {
      const q = encodeURIComponent(String(name || '').slice(0, 120))
      return shell.openExternal(`https://store.steampowered.com/search/?term=${q}`)
    })

    ipcMain.handle('window:toggleFullscreen', () => {
      if (win) win.setFullScreen(!win.isFullScreen())
    })

    ipcMain.handle('app:quit', () => app.quit())

    createWindow()
    for (const game of loadGames(GAMES_FILE).games) refreshArt(game)

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => app.quit())
}
