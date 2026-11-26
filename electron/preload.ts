import { contextBridge, ipcRenderer } from 'electron'
import type { AddGameInput, AddResult, GameWithArt, PlayResult } from '../src/types'

contextBridge.exposeInMainWorld('api', {
  getGames: (): Promise<GameWithArt[]> => ipcRenderer.invoke('games:get'),
  addGame: (input: AddGameInput): Promise<AddResult> => ipcRenderer.invoke('games:add', input),
  removeGame: (id: string): Promise<boolean> => ipcRenderer.invoke('games:remove', id),
  playGame: (id: string): Promise<PlayResult> => ipcRenderer.invoke('games:play', id),
  pickExe: (): Promise<string | null> => ipcRenderer.invoke('dialog:pickExe'),
  findSteamId: (name: string): Promise<void> => ipcRenderer.invoke('steam:findId', name),
  getIcon: (exePath: string): Promise<string | null> => ipcRenderer.invoke('game:icon', exePath),
  toggleFullscreen: (): Promise<void> => ipcRenderer.invoke('window:toggleFullscreen'),
  quit: (): Promise<void> => ipcRenderer.invoke('app:quit'),
  onGamesChanged: (cb: () => void) => {
    ipcRenderer.on('games:changed', () => cb())
  },
  onLaunchError: (cb: (message: string) => void) => {
    ipcRenderer.on('launch:error', (_event, message: string) => cb(message))
  },
})
