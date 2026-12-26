import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { AppUpdateState, ExternalFilePayload } from './index.d'

// Custom APIs for renderer
const api = {
  window: {
    setMaterial: (material: 'none' | 'mica' | 'acrylic') =>
      ipcRenderer.invoke('window:material', material),
    minimize: () => ipcRenderer.invoke('window:minimize'),
    toggleMaximize: () => ipcRenderer.invoke('window:maximize-toggle'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:is-maximized'),
    onMaximizedChange: (listener: (maximized: boolean) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, maximized: boolean): void =>
        listener(maximized)
      ipcRenderer.on('window:maximized-changed', handler)
      return () => ipcRenderer.removeListener('window:maximized-changed', handler)
    }
  },
  updates: {
    getState: () => ipcRenderer.invoke('updates:get-state'),
    check: () => ipcRenderer.invoke('updates:check'),
    restart: () => ipcRenderer.invoke('updates:restart'),
    onChange: (listener: (state: AppUpdateState) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, state: AppUpdateState): void =>
        listener(state)
      ipcRenderer.on('updates:changed', handler)
      return () => ipcRenderer.removeListener('updates:changed', handler)
    }
  },
  vault: {
    storage: (vaultPath: string, clean = false) =>
      ipcRenderer.invoke('vault:storage', { vaultPath, clean }),
    getConfig: () => ipcRenderer.invoke('vault:get-config'),
    pickFolder: () => ipcRenderer.invoke('vault:pick-folder'),
    openFolder: (targetPath?: string) => ipcRenderer.invoke('vault:open-folder', targetPath),
    importSlides: (bytes: Uint8Array) => ipcRenderer.invoke('pptx:import', bytes),
    pickSlideMedia: () => ipcRenderer.invoke('pptx:pick-media'),
    exportSlides: (body: string, name: string) => ipcRenderer.invoke('pptx:export', body, name),
    openNoteFile: (noteId: string) => ipcRenderer.invoke('vault:open-note-file', noteId),
    load: () => ipcRenderer.invoke('vault:load'),
    readNote: (noteId: string) => ipcRenderer.invoke('vault:read-note', noteId),
    saveNote: (payload: {
      vaultPath: string
      note: unknown
      folders: unknown[]
      vaultName?: string
    }) => ipcRenderer.invoke('vault:save-note', payload),
    search: (query: string) => ipcRenderer.invoke('vault:search', query),
    storeMediaData: (dataUrl: string) => ipcRenderer.invoke('vault:store-media-data', dataUrl),
    save: (payload: {
      vaultPath: string
      notes: unknown[]
      folders: unknown[]
      tags?: string[]
      vaultName?: string
    }) => ipcRenderer.invoke('vault:save', payload),
    changeLocation: (payload: {
      currentPath: string
      nextPath: string
      vaultName: string
      notes: unknown[]
      folders: unknown[]
      tags?: string[]
    }) => ipcRenderer.invoke('vault:change-location', payload)
  },
  xlsx: {
    importFile: (options?: { streaming?: boolean }) =>
      ipcRenderer.invoke('xlsx:import-file', options),
    exportFile: (payload: { rawBody: string; defaultName?: string; streaming?: boolean }) =>
      ipcRenderer.invoke('xlsx:export-file', payload),
    importCsv: () => ipcRenderer.invoke('xlsx:import-csv'),
    exportCsv: (payload: { rawBody: string; sheetIndex?: number; defaultName?: string }) =>
      ipcRenderer.invoke('xlsx:export-csv', payload),
    importBuffer: (bytes: Uint8Array) => ipcRenderer.invoke('xlsx:import-buffer', bytes)
  },
  sql: {
    execute: (query: string) => ipcRenderer.invoke('sql:execute', query)
  },
  archflow: {
    fetchArchFlowShare: (url: string) => ipcRenderer.invoke('archflow:fetch-share', url),
    openExternalUrl: (url: string) => ipcRenderer.invoke('archflow:open-external-url', url)
  },
  docx: {
    importFile: () => ipcRenderer.invoke('docx:import-file'),
    exportFile: (payload: { rawBody: string; defaultName?: string; sourcePath?: string }) =>
      ipcRenderer.invoke('docx:export-file', payload),
    exportPdf: (payload: { defaultName?: string }) =>
      ipcRenderer.invoke('docx:export-pdf', payload)
  },
  spellcheck: {
    getState: () => ipcRenderer.invoke('spellcheck:get-state'),
    setEnabled: (enabled: boolean) => ipcRenderer.invoke('spellcheck:set-enabled', enabled),
    setLanguages: (languages: string[]) => ipcRenderer.invoke('spellcheck:set-languages', languages),
    addWord: (word: string) => ipcRenderer.invoke('spellcheck:add-word', word)
  },
  externalFile: {
    consumePending: () => ipcRenderer.invoke('external-file:consume-pending'),
    openDialog: () => ipcRenderer.invoke('external-file:open-dialog'),
    save: (payload: { filePath: string; body: string }) =>
      ipcRenderer.invoke('external-file:save', payload),
    replaceDocx: (payload: { filePath: string; body: string; revision: string }) =>
      ipcRenderer.invoke('external-file:replace-docx', payload),
    onOpened: (listener: (payload: ExternalFilePayload) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, payload: ExternalFilePayload): void =>
        listener(payload)
      ipcRenderer.on('external-file:opened', handler)
      return () => ipcRenderer.removeListener('external-file:opened', handler)
    }
  },
  externalFolder: {
    list: (folderPath?: string) => ipcRenderer.invoke('external-folder:list', folderPath),
    pick: () => ipcRenderer.invoke('external-folder:pick'),
    remove: (folderPath: string) => ipcRenderer.invoke('external-folder:remove', folderPath),
    openFile: (filePath: string) => ipcRenderer.invoke('external-folder:open-file', filePath),
    reveal: (folderPath: string) => ipcRenderer.invoke('external-folder:reveal', folderPath)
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
