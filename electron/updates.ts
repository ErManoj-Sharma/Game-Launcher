import { app, BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import { initialUpdateState, updateStateForEvent, withCurrentVersion } from '../src/update-state'
import type { UpdateState } from '../src/update-state'

let state: UpdateState = initialUpdateState
let windowGetter: () => BrowserWindow | null = () => null

function publish(next: UpdateState): void {
  state = withCurrentVersion(next, app.getVersion())
  windowGetter()?.webContents.send('updates:state', state)
}

export function getUpdateState(): UpdateState {
  return state
}

export function initUpdates(getWindow: () => BrowserWindow | null): void {
  windowGetter = getWindow
  state = withCurrentVersion(state, app.getVersion())
  if (!app.isPackaged) return

  autoUpdater.autoDownload = true
  autoUpdater.autoInstallOnAppQuit = false

  autoUpdater.on('checking-for-update', () => publish(updateStateForEvent({ type: 'checking' })))
  autoUpdater.on('update-available', (info) =>
    publish(updateStateForEvent({ type: 'available', version: info.version }))
  )
  autoUpdater.on('update-downloaded', (info) =>
    publish(updateStateForEvent({ type: 'downloaded', version: info.version }))
  )
  autoUpdater.on('update-not-available', () => publish(updateStateForEvent({ type: 'not-available' })))
  autoUpdater.on('error', (err) => publish(updateStateForEvent({ type: 'error', message: err.message })))

  // electron-updater never checks on its own; this drives the passive ready bell.
  void checkForUpdates()
}

export async function checkForUpdates(): Promise<UpdateState> {
  if (!app.isPackaged) return state
  try {
    await autoUpdater.checkForUpdates()
  } catch (err) {
    publish(updateStateForEvent({ type: 'error', message: (err as Error).message }))
  }
  return state
}

export function installUpdate(): void {
  if (state.status === 'ready') autoUpdater.quitAndInstall(false, true)
}
