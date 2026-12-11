import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  vault: {
    getConfig: () => ipcRenderer.invoke('vault:get-config'),
    pickFolder: () => ipcRenderer.invoke('vault:pick-folder'),
    openFolder: (targetPath?: string) => ipcRenderer.invoke('vault:open-folder', targetPath),
    openNoteFile: (noteId: string) => ipcRenderer.invoke('vault:open-note-file', noteId),
    load: () => ipcRenderer.invoke('vault:load'),
    save: (payload: { notes: unknown[]; folders: unknown[]; vaultName?: string }) =>
      ipcRenderer.invoke('vault:save', payload),
    changeLocation: (payload: {
      nextPath: string
      vaultName: string
      notes: unknown[]
      folders: unknown[]
    }) => ipcRenderer.invoke('vault:change-location', payload)
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
