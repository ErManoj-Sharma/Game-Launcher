import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  app: { isPackaged: true, getVersion: vi.fn(() => '1.0.0') },
  autoUpdater: {
    on: vi.fn(),
    checkForUpdates: vi.fn(async () => ({})),
    quitAndInstall: vi.fn(),
  },
}))

vi.mock('electron', () => ({ app: mocks.app, BrowserWindow: class {} }))
vi.mock('electron-updater', () => ({ autoUpdater: mocks.autoUpdater }))

import { initUpdates } from '../electron/updates'

describe('update startup', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.app.isPackaged = true
    mocks.autoUpdater.checkForUpdates.mockResolvedValue({})
  })

  it('checks for updates on startup in packaged builds', () => {
    initUpdates(() => null)
    expect(mocks.autoUpdater.checkForUpdates).toHaveBeenCalledTimes(1)
  })

  it('does not contact the feed in dev builds', () => {
    mocks.app.isPackaged = false
    initUpdates(() => null)
    expect(mocks.autoUpdater.checkForUpdates).not.toHaveBeenCalled()
  })
})
