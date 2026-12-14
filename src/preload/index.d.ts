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
  tags?: string[]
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
  tags?: string[]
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
      vaultPath: string
      notes: unknown[]
      folders: unknown[]
      tags?: string[]
      vaultName?: string
    }) => Promise<VaultSaveResult>
    changeLocation: (payload: {
      currentPath: string
      nextPath: string
      vaultName: string
      notes: unknown[]
      folders: unknown[]
      tags?: string[]
    }) => Promise<VaultChangeLocationResult>
  }
  xlsx?: {
    importFile: (options?: { streaming?: boolean }) => Promise<{
      canceled?: boolean
      ok?: boolean
      json?: string
      filePath?: string
      error?: string
    }>
    exportFile: (payload: {
      rawBody: string
      defaultName?: string
      streaming?: boolean
    }) => Promise<{ canceled?: boolean; ok?: boolean; filePath?: string; error?: string }>
    importCsv: () => Promise<{
      canceled?: boolean
      ok?: boolean
      json?: string
      filePath?: string
      error?: string
    }>
    exportCsv: (payload: {
      rawBody: string
      sheetIndex?: number
      defaultName?: string
    }) => Promise<{ canceled?: boolean; ok?: boolean; filePath?: string; error?: string }>
    importBuffer: (bytes: Uint8Array) => Promise<{ ok: boolean; json?: string; error?: string }>
  }
  sql?: {
    execute: (query: string) => Promise<{
      ok: boolean
      results?: Array<{
        columns: string[]
        values: unknown[][]
        totalRows?: number
        truncated?: boolean
      }>
      rowsModified?: number
      durationMs: number
      error?: string
    }>
  }
  docx?: {
    importFile: () => Promise<{
      canceled?: boolean
      ok?: boolean
      json?: string
      filePath?: string
      error?: string
    }>
    exportFile: (payload: {
      rawBody: string
      defaultName?: string
    }) => Promise<{ canceled?: boolean; ok?: boolean; filePath?: string; error?: string }>
  }
  externalFile?: {
    consumePending: () => Promise<{
      ok: boolean
      filePath: string
      fileName: string
      body: string
      matchedNoteId?: string
      error?: string
    } | null>
    openDialog: () => Promise<
      | { canceled: true }
      | {
          canceled?: false
          ok: boolean
          filePath: string
          fileName: string
          body: string
          matchedNoteId?: string
          error?: string
        }
    >
    save: (payload: { filePath: string; body: string }) => Promise<{ ok: boolean; error?: string }>
    onOpened: (
      listener: (payload: {
        ok: boolean
        filePath: string
        fileName: string
        body: string
        matchedNoteId?: string
        error?: string
      }) => void
    ) => () => void
  }
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: NoteVaultAPI
  }
}
