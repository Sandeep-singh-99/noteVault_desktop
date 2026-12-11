import { ElectronAPI } from '@electron-toolkit/preload'

export interface VaultConfigDTO {
  vaultPath: string
  vaultName: string
}

export interface VaultLoadResult {
  exists: boolean
  vaultPath: string
  vaultName: string
  notes: unknown[]
  folders: unknown[]
}

export interface VaultSaveResult {
  ok: boolean
  vaultPath: string
  error?: string
}

export interface VaultChangeLocationResult {
  ok: boolean
  vaultPath: string
  vaultName: string
  notes: unknown[]
  folders: unknown[]
  loadedExisting: boolean
  error?: string
}

export interface NoteVaultAPI {
  vault: {
    getConfig: () => Promise<VaultConfigDTO>
    pickFolder: () => Promise<string | null>
    openFolder: (targetPath?: string) => Promise<string>
    openNoteFile: (noteId: string) => Promise<string>
    load: () => Promise<VaultLoadResult>
    save: (payload: {
      notes: unknown[]
      folders: unknown[]
      vaultName?: string
    }) => Promise<VaultSaveResult>
    changeLocation: (payload: {
      nextPath: string
      vaultName: string
      notes: unknown[]
      folders: unknown[]
    }) => Promise<VaultChangeLocationResult>
  }
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: NoteVaultAPI
  }
}
