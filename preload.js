const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('launcher', {
  list: () => ipcRenderer.invoke('games:list'),
  pickExe: () => ipcRenderer.invoke('dialog:pickExe'),
  add: (game) => ipcRenderer.invoke('games:add', game),
  remove: (id) => ipcRenderer.invoke('games:remove', id),
  launch: (id) => ipcRenderer.invoke('game:launch', id),
  findId: (name) => ipcRenderer.invoke('shell:findId', name),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggleFullscreen'),
  quit: () => ipcRenderer.invoke('app:quit'),
  onChanged: (cb) => ipcRenderer.on('games:changed', () => cb()),
  onLaunchError: (cb) => ipcRenderer.on('launch:error', (_e, msg) => cb(msg)),
})
