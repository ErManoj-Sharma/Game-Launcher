import { contextBridge, ipcRenderer } from 'electron'
import type { AddGameInput, AddResult, GameWithArt, PlayResult, UpdateGameInput } from '../src/types'
import type { UpdateState } from '../src/update-state'

contextBridge.exposeInMainWorld('api', {
  getGames: (): Promise<GameWithArt[]> => ipcRenderer.invoke('games:get'),
  addGame: (input: AddGameInput): Promise<AddResult> => ipcRenderer.invoke('games:add', input),
  updateGame: (input: UpdateGameInput): Promise<AddResult> => ipcRenderer.invoke('games:update', input),
  removeGame: (id: string): Promise<boolean> => ipcRenderer.invoke('games:remove', id),
  playGame: (id: string): Promise<PlayResult> => ipcRenderer.invoke('games:play', id),
  pickExe: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickExe'),
  pickPoster: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickPoster'),
  setPoster: (id: string, posterPath: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('games:setPoster', id, posterPath),
  clearPoster: (id: string): Promise<boolean> => ipcRenderer.invoke('games:clearPoster', id),
  openGameLocation: (id: string): Promise<PlayResult> => ipcRenderer.invoke('games:openLocation', id),
  findSteamId: (name: string): Promise<void> => ipcRenderer.invoke('steam:findId', name),
  getIcon: (exePath: string): Promise<string | null> => ipcRenderer.invoke('game:icon', exePath),
  toggleFullscreen: (): Promise<void> => ipcRenderer.invoke('window:toggleFullscreen'),
  quit: (): Promise<void> => ipcRenderer.invoke('app:quit'),
  getUpdateState: (): Promise<UpdateState> => ipcRenderer.invoke('updates:getState'),
  checkForUpdates: (): Promise<UpdateState> => ipcRenderer.invoke('updates:check'),
  installUpdate: (): Promise<void> => ipcRenderer.invoke('updates:install'),
  onUpdateState: (cb: (state: UpdateState) => void) => {
    ipcRenderer.on('updates:state', (_event, state: UpdateState) => cb(state))
  },
  onGamesChanged: (cb: () => void) => {
    ipcRenderer.on('games:changed', () => cb())
  },
  onLaunchError: (cb: (message: string) => void) => {
    ipcRenderer.on('launch:error', (_event, message: string) => cb(message))
  },
})
