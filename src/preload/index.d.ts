import type { ArchFlowDocument } from '../shared/archflow'

export interface VaultConfigDTO {
  vaultPath: string
  vaultName: string
}

export interface StorageReport {
  total: number
  sizes: Record<'images' | 'video' | 'audio' | 'documents' | 'other', number>
  embedded: { images: number; video: number; audio: number }
  unused: { count: number; bytes: number }
  duplicates: { count: number; bytes: number }
  removed: { count: number; bytes: number }
}

export interface VaultBackupPreview {
  filePath: string
  vaultName: string
  createdAt: number
  mode: 'full' | 'selected'
  noteCount: number
  folderCount: number
  tagCount: number
  mediaCount: number
}

export interface VaultBackupExportResult {
  ok: boolean
  canceled?: boolean
  filePath?: string
  noteCount?: number
  folderCount?: number
  mediaCount?: number
  sizeBytes?: number
  error?: string
}

export interface VaultBackupInspectResult {
  ok: boolean
  canceled?: boolean
  preview?: VaultBackupPreview
  error?: string
}

export interface VaultBackupRestoreResult {
  ok: boolean
  vaultName?: string
  vaultPath?: string
  notes?: unknown[]
  folders?: unknown[]
  tags?: string[]
  restoredNotes?: number
  restoredFolders?: number
  restoredMedia?: number
  error?: string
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

export interface ExternalFolderNode {
  name: string
  path: string
  kind: 'folder' | 'file'
  children?: ExternalFolderNode[]
}

export interface OpenedExternalFolder {
  path: string
  name: string
  tree: ExternalFolderNode[]
  missing?: boolean
  truncated?: boolean
}

export interface ExternalFilePayload {
  ok: boolean
  filePath: string
  fileName: string
  body: string
  matchedNoteId?: string
  revision?: string
  error?: string
}

export interface SystemAppearanceInfo {
  accentColor: string | null
  highContrast: boolean
}

export type OsLaunchAction = { type: 'new-note' } | { type: 'open-note'; noteId: string }

export interface RecentNoteSummary {
  id: string
  title: string
  updatedAt: number
}

export interface AppUpdateState {
  status:
    | 'unavailable'
    | 'idle'
    | 'checking'
    | 'current'
    | 'downloading'
    | 'ready'
    | 'installing'
    | 'error'
  currentVersion: string
  version?: string
  progress?: number
  error?: string
}

export interface DiagnosticsInfo {
  appVersion: string
  electronVersion: string
  chromeVersion: string
  nodeVersion: string
  platform: string
  arch: string
  osRelease: string
  logsPath: string
  userDataPath: string
  gpu: {
    name: string
    active: boolean
    hardwareAcceleration: string
  }
  memoryBytes: {
    rss: number
    heapUsed: number
    totalSystem: number
    freeSystem: number
  }
  uptimeSeconds: number
  vault?: {
    path: string
    fileCount: number
    totalBytes: number
  }
}

export interface NoteVaultAPI {
  window?: {
    setMaterial: (material: 'none' | 'mica' | 'acrylic') => Promise<boolean>
    minimize: () => Promise<void>
    toggleMaximize: () => Promise<boolean>
    close: () => Promise<void>
    isMaximized: () => Promise<boolean>
    getDetachedWindows?: () => Promise<string[]>
    onMaximizedChange: (listener: (maximized: boolean) => void) => () => void
  }
  updates?: {
    getState: () => Promise<AppUpdateState>
    check: () => Promise<AppUpdateState>
    restart: () => Promise<{ ok: boolean; error?: string }>
    onChange: (listener: (state: AppUpdateState) => void) => () => void
  }
  vault: {
    storage: (vaultPath: string, clean?: boolean) => Promise<StorageReport>
    exportBackup?: (payload: {
      vaultPath: string
      mode: 'full' | 'selected'
      includeTrash?: boolean
      folderIds?: string[]
      noteIds?: string[]
    }) => Promise<VaultBackupExportResult>
    inspectBackup?: () => Promise<VaultBackupInspectResult>
    restoreBackup?: (payload: {
      vaultPath: string
      filePath: string
    }) => Promise<VaultBackupRestoreResult>
    getConfig: () => Promise<VaultConfigDTO>
    pickFolder: () => Promise<string | null>
    openFolder: (targetPath?: string) => Promise<string>
    importSlides: (bytes: Uint8Array) => Promise<string>
    pickSlideMedia: () => Promise<{ type: 'audio' | 'video'; src: string; name: string } | null>
    exportSlides: (body: string, name: string) => Promise<void>
    openNoteFile: (noteId: string) => Promise<string>
    load: () => Promise<VaultLoadResult>
    saveNote?: (payload: {
      vaultPath: string
      note: unknown
      folders: unknown[]
      vaultName?: string
    }) => Promise<VaultSaveResult>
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
  archflow?: {
    fetchArchFlowShare: (
      url: string
    ) => Promise<{ ok: true; document: ArchFlowDocument } | { ok: false; error: string }>
    openExternalUrl: (url: string) => Promise<{ ok: true } | { ok: false; error: string }>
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
      sourcePath?: string
    }) => Promise<{ canceled?: boolean; ok?: boolean; filePath?: string; error?: string }>
    exportPdf: (payload: {
      defaultName?: string
    }) => Promise<{ canceled?: boolean; ok?: boolean; filePath?: string; error?: string }>
  }
  spellcheck?: {
    getState: () => Promise<{
      enabled: boolean
      languages: string[]
      availableLanguages: string[]
    }>
    setEnabled: (enabled: boolean) => Promise<boolean>
    setLanguages: (languages: string[]) => Promise<boolean>
    addWord: (word: string) => Promise<boolean>
  }
  externalFile?: {
    consumePending: () => Promise<ExternalFilePayload | null>
    openDialog: () => Promise<{ canceled: true } | ExternalFilePayload>
    save: (payload: { filePath: string; body: string }) => Promise<{ ok: boolean; error?: string }>
    replaceDocx: (payload: {
      filePath: string
      body: string
      revision: string
    }) => Promise<{ ok: boolean; canceled?: boolean; error?: string; revision?: string }>
    onOpened: (listener: (payload: ExternalFilePayload) => void) => () => void
  }
  os?: {
    getSystemAppearance: () => Promise<SystemAppearanceInfo>
    onSystemAppearanceChange: (listener: (info: SystemAppearanceInfo) => void) => () => void
    consumeLaunchAction: () => Promise<OsLaunchAction | null>
    onLaunchAction: (listener: (action: OsLaunchAction) => void) => () => void
    setRecentNotes: (notes: RecentNoteSummary[]) => Promise<void>
  }
  externalFolder?: {
    list: (folderPath?: string) => Promise<OpenedExternalFolder[]>
    pick: () => Promise<{
      ok: boolean
      canceled?: boolean
      folder?: OpenedExternalFolder
      error?: string
    }>
    remove: (folderPath: string) => Promise<{ ok: boolean; missing?: boolean; error?: string }>
    openFile: (filePath: string) => Promise<ExternalFilePayload>
    reveal: (folderPath: string) => Promise<string>
  }
  diagnostics?: {
    getInfo: (vaultPath?: string) => Promise<DiagnosticsInfo>
    openLogsFolder: () => Promise<string>
  }
}

declare global {
  interface Window {
    api: NoteVaultAPI
  }
}
