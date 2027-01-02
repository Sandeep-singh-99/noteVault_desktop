import { BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { createHash } from 'node:crypto'
import { statSync } from 'node:fs'
import { readdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { basename, extname, isAbsolute, join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { importPresentation } from './pptx-import'
import { replaceFile } from './atomic-file'
import { buildDocxBuffer, importDocxFromBuffer } from './docx-service'
import { findVaultNoteIdByDiskPath, getVaultConfig, updateOpenedFolders } from './vault-storage'
import { buildXlsxBuffer, importXlsxFromBuffer } from './xlsx-service'
import { addRecentFile } from './os-integration'
import { isInsideFolder, isSamePath, normalizePath } from '../shared/path-utils'

export const SUPPORTED_EXTERNAL_EXTS = new Set([
  '.md',
  '.mdx',
  '.docx',
  '.xlsx',
  '.csv',
  '.pptx',
  '.excalidraw',
  '.archflow',
  '.json',
  '.yaml',
  '.yml',
  '.sql',
  '.env'
])

export interface ExternalFilePayload {
  ok: boolean
  filePath: string
  fileName: string
  body: string
  matchedNoteId?: string
  revision?: string
  error?: string
}

export function isSupportedExternalFile(filePath: string): boolean {
  const ext = extname(filePath).toLowerCase()
  return SUPPORTED_EXTERNAL_EXTS.has(ext)
}

export function extractSupportedFileFromArgv(argv: string[]): string | null {
  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i]
    if (!arg || arg.startsWith('-')) continue
    if (!isSupportedExternalFile(arg)) continue
    try {
      const resolved = resolve(arg)
      if (statSync(resolved).isFile()) return resolved
    } catch {
      // Ignore non-existent paths or flags
    }
  }
  return null
}

const approvedFiles = new Map<string, string>()
const replacingDocx = new Set<string>()

function fileRevision(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex')
}

function formatFileError(error: unknown, fileName: string, fallback: string): string {
  const code = (error as NodeJS.ErrnoException | null)?.code
  if (code === 'ENOENT') {
    return fileName
      ? `"${fileName}" was moved, renamed, or deleted.`
      : 'This file was moved, renamed, or deleted.'
  }
  if (code === 'EACCES' || code === 'EPERM') {
    return fileName
      ? `Permission denied while accessing "${fileName}".`
      : 'Permission denied while accessing this file.'
  }
  if (code === 'EISDIR') {
    return fileName ? `"${fileName}" is a folder, not a file.` : 'Selected path is a folder.'
  }
  return error instanceof Error ? error.message : fallback
}

export async function readExternalFilePayload(filePath: string): Promise<ExternalFilePayload> {
  const resolved = resolve(filePath)
  const fileName = basename(resolved)
  const ext = extname(resolved).toLowerCase()
  const matchedNoteId = (await findVaultNoteIdByDiskPath(resolved).catch(() => null)) ?? undefined

  try {
    if (!isSupportedExternalFile(resolved)) throw new Error('This file type is unsupported.')
    if (ext === '.pptx' && matchedNoteId)
      return { ok: true, filePath: resolved, fileName, body: '', matchedNoteId }
    const approvedPath = await realpath(resolved)
    if (extname(approvedPath).toLowerCase() !== ext)
      throw new Error('The file link changes the file type.')
    if (ext === '.pptx') {
      return {
        ok: true,
        filePath: resolved,
        fileName,
        body: await importPresentation(await readFile(approvedPath))
      }
    }
    let body: string
    let revision: string | undefined
    if (ext === '.docx') {
      const buffer = await readFile(approvedPath)
      body = await importDocxFromBuffer(buffer)
      revision = fileRevision(buffer)
    } else if (ext === '.xlsx') {
      body = await importXlsxFromBuffer(await readFile(approvedPath))
    } else {
      body = await readFile(approvedPath, 'utf-8')
    }
    approvedFiles.set(resolved, approvedPath)
    addRecentFile(resolved)
    return { ok: true, filePath: resolved, fileName, body, matchedNoteId, revision }
  } catch (error) {
    return {
      ok: false,
      filePath: resolved,
      fileName,
      body: '',
      error: formatFileError(error, fileName, 'Failed to open file.')
    }
  }
}

async function saveExternalFilePayload(
  filePath: string,
  body: string
): Promise<{ ok: boolean; error?: string }> {
  const ext = extname(filePath).toLowerCase()

  try {
    const target = approvedFiles.get(filePath)
    if (!target || (await realpath(filePath)) !== target || ext === '.pptx') {
      throw new Error('Open this file again in NoteVault before saving it.')
    }
    if (ext === '.xlsx') {
      const buf = await buildXlsxBuffer(body)
      await replaceFile(target, (temporary) => writeFile(temporary, buf))
    } else {
      await replaceFile(target, (temporary) => writeFile(temporary, body, 'utf-8'))
    }
    return { ok: true }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Failed to save file.'
    }
  }
}

type ExternalSaveResult = Awaited<ReturnType<typeof saveExternalFilePayload>>
const externalWrites = new Map<
  string,
  { body: string; canceled?: boolean; promise: Promise<ExternalSaveResult> }
>()

export function pendingExternalWrites(): Promise<ExternalSaveResult>[] {
  return Array.from(externalWrites.values(), ({ promise }) => promise)
}

export async function finishExternalWrites(): Promise<void> {
  for (;;) {
    if (replacingDocx.size)
      throw new Error('Finish replacing the original Word document before restarting.')
    const pending = pendingExternalWrites()
    if (!pending.length) return
    const results = await Promise.all(pending)
    if (results.some(({ ok }) => !ok))
      throw new Error('An external file could not be saved. Resolve it before restarting.')
  }
}

function scheduleExternalWrite(filePath: string, body: string): Promise<ExternalSaveResult> {
  const existing = externalWrites.get(filePath)
  if (existing) {
    existing.body = body
    return existing.promise
  }
  const job: { body: string; canceled?: boolean; promise: Promise<ExternalSaveResult> } = {
    body,
    promise: delay(350)
      .then(async () => {
        for (;;) {
          if (job.canceled) return { ok: true }
          const latestBody = job.body
          const result = await saveExternalFilePayload(filePath, latestBody)
          if (job.canceled || latestBody === job.body) return result
        }
      })
      .finally(() => {
        if (externalWrites.get(filePath) === job) externalWrites.delete(filePath)
      })
  }
  externalWrites.set(filePath, job)
  return job.promise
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

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  '.notevault',
  '.vscode',
  '.next',
  'dist',
  'out',
  'build',
  '__pycache__'
])

// Keyed by normalized original path so removal still clears stale entries after rename/delete.
const approvedFolders = new Map<string, string>()

export function isInsideApprovedFolder(targetRealPath: string): boolean {
  for (const root of approvedFolders.values()) {
    if (isInsideFolder(targetRealPath, root)) return true
  }
  return false
}

export async function readExternalFolderTree(
  rootPath: string,
  maxDepth = 4,
  maxEntries = 500
): Promise<{ tree: ExternalFolderNode[]; truncated: boolean }> {
  let count = 0
  let truncated = false

  async function walk(dir: string, depth: number): Promise<ExternalFolderNode[]> {
    if (depth > maxDepth) {
      truncated = true
      return []
    }
    if (count >= maxEntries) {
      truncated = true
      return []
    }
    let entries
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return []
    }
    const folders: ExternalFolderNode[] = []
    const files: ExternalFolderNode[] = []
    for (const entry of entries) {
      if (count >= maxEntries) {
        truncated = true
        break
      }
      if (entry.isSymbolicLink()) continue
      const fullPath = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name.toLowerCase())) continue
        count++
        folders.push({
          name: entry.name,
          path: fullPath,
          kind: 'folder',
          children: await walk(fullPath, depth + 1)
        })
      } else if (entry.isFile() && isSupportedExternalFile(entry.name)) {
        count++
        files.push({
          name: entry.name,
          path: fullPath,
          kind: 'file'
        })
      }
    }
    folders.sort((a, b) => a.name.localeCompare(b.name))
    files.sort((a, b) => a.name.localeCompare(b.name))
    return [...folders, ...files]
  }

  const tree = await walk(rootPath, 0)
  return { tree, truncated }
}

async function buildOpenedFolder(folderPath: string): Promise<OpenedExternalFolder> {
  const resolved = resolve(folderPath)
  const name = basename(resolved) || resolved
  const info = await stat(resolved).catch(() => null)
  if (!info?.isDirectory()) {
    return { path: resolved, name, tree: [], missing: true }
  }
  const real = await realpath(resolved)
  approvedFolders.set(normalizePath(resolved), real)
  const { tree, truncated } = await readExternalFolderTree(real)
  return {
    path: resolved,
    name,
    tree,
    ...(truncated ? { truncated: true } : {})
  }
}

export function registerExternalFileIpc(
  getMainWindow: () => BrowserWindow | null,
  consumePendingPath: () => string | null
): void {
  ipcMain.handle('pptx:import', (_event, bytes: Uint8Array) =>
    importPresentation(Buffer.from(bytes))
  )
  ipcMain.handle('external-file:consume-pending', async () => {
    const pending = consumePendingPath()
    if (!pending) return null
    return readExternalFilePayload(pending)
  })

  ipcMain.handle('external-file:open-dialog', async (event) => {
    if (event.sender !== getMainWindow()?.webContents) {
      return { ok: false, filePath: '', fileName: '', body: '', error: 'Invalid open file request.' }
    }
    try {
      const win = getMainWindow()
      const options: Electron.OpenDialogOptions = {
        title: 'Open File in NoteVault',
        properties: ['openFile'],
        filters: [
          {
            name: 'All Supported Files',
            extensions: [...SUPPORTED_EXTERNAL_EXTS].map((ext) => ext.slice(1))
          },
          { name: 'Markdown', extensions: ['md', 'mdx'] },
          { name: 'Word Document', extensions: ['docx'] },
          { name: 'Spreadsheet', extensions: ['xlsx', 'csv'] },
          { name: 'Presentation', extensions: ['pptx'] },
          { name: 'Whiteboard', extensions: ['excalidraw'] },
          { name: 'ArchFlow Schema', extensions: ['archflow'] },
          { name: 'Data & Config', extensions: ['json', 'yaml', 'yml', 'sql', 'env'] }
        ]
      }
      const result =
        win && !win.isDestroyed()
          ? await dialog.showOpenDialog(win, options)
          : await dialog.showOpenDialog(options)
      if (result.canceled || !result.filePaths.length) return { canceled: true }
      return readExternalFilePayload(result.filePaths[0])
    } catch (error) {
      return {
        ok: false,
        filePath: '',
        fileName: '',
        body: '',
        error: error instanceof Error ? error.message : 'Could not open the file picker.'
      }
    }
  })

  ipcMain.handle(
    'external-file:save',
    async (event, payload: { filePath: string; body: string }) => {
      if (
        event.sender !== getMainWindow()?.webContents ||
        !payload ||
        typeof payload.filePath !== 'string' ||
        typeof payload.body !== 'string' ||
        !approvedFiles.has(payload.filePath)
      ) {
        return { ok: false, error: 'Open this file again in NoteVault before saving it.' }
      }
      if (extname(payload.filePath).toLowerCase() === '.docx') {
        return { ok: false, error: 'Use Replace original to write to an external Word document.' }
      }
      return scheduleExternalWrite(payload.filePath, payload.body)
    }
  )

  ipcMain.handle(
    'external-file:replace-docx',
    async (event, payload: { filePath: string; body: string; revision: string }) => {
      const win = getMainWindow()
      const target = typeof payload?.filePath === 'string' && approvedFiles.get(payload.filePath)
      if (
        !win ||
        event.sender !== win.webContents ||
        !target ||
        extname(target).toLowerCase() !== '.docx' ||
        typeof payload.body !== 'string' ||
        !/^[a-f0-9]{64}$/.test(payload.revision)
      ) {
        return { ok: false, error: 'Open the original Word document again before replacing it.' }
      }
      if (replacingDocx.has(target))
        return { ok: false, error: 'The original is already being saved.' }
      replacingDocx.add(target)
      try {
        const checkOriginal = async (): Promise<void> => {
          if (
            (await realpath(payload.filePath)) !== target ||
            fileRevision(await readFile(target)) !== payload.revision
          ) {
            throw new Error('The original has changed. Open it again to keep both versions.')
          }
        }
        await checkOriginal()
        const { response } = await dialog.showMessageBox(win, {
          type: 'warning',
          buttons: ['Keep original', 'Replace original'],
          defaultId: 0,
          cancelId: 0,
          message: `Replace ${basename(payload.filePath)}?`,
          detail:
            'NoteVault will replace the original with this copy. Word formatting that NoteVault cannot represent may be lost.'
        })
        if (response !== 1) return { ok: false, canceled: true }
        const buffer = await buildDocxBuffer(payload.body, basename(target, extname(target)))
        await replaceFile(target, async (temporary) => {
          await writeFile(temporary, buffer)
          await checkOriginal()
        })
        return { ok: true, revision: fileRevision(buffer) }
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : 'Could not replace the original.'
        }
      } finally {
        replacingDocx.delete(target)
      }
    }
  )

  ipcMain.handle('external-folder:list', async (event, folderPath?: unknown) => {
    if (event.sender !== getMainWindow()?.webContents) return []
    const config = await getVaultConfig()
    const paths = config.openedFolders ?? []
    if (typeof folderPath === 'string' && folderPath.trim()) {
      const target = paths.find((p) => isSamePath(p, folderPath))
      return target ? [await buildOpenedFolder(target)] : []
    }
    return Promise.all(paths.map((p) => buildOpenedFolder(p)))
  })

  ipcMain.handle('external-folder:pick', async (event) => {
    if (event.sender !== getMainWindow()?.webContents) {
      return { ok: false, error: 'Invalid open folder request.' }
    }
    try {
      const win = getMainWindow()
      const options: Electron.OpenDialogOptions = {
        title: 'Open Folder',
        properties: ['openDirectory']
      }
      const picked =
        win && !win.isDestroyed()
          ? await dialog.showOpenDialog(win, options)
          : await dialog.showOpenDialog(options)
      if (picked.canceled || !picked.filePaths.length) return { ok: false, canceled: true }
      const target = resolve(picked.filePaths[0])
      const folder = await buildOpenedFolder(target)
      if (folder.missing) {
        return { ok: false, error: 'Could not read the selected folder.' }
      }
      const config = await getVaultConfig()
      const existing = config.openedFolders ?? []
      const next = [target, ...existing.filter((p) => !isSamePath(p, target))]
      await updateOpenedFolders(next)
      return { ok: true, folder }
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not open folder.'
      }
    }
  })

  ipcMain.handle('external-folder:remove', async (event, folderPath: unknown) => {
    if (event.sender !== getMainWindow()?.webContents || typeof folderPath !== 'string') {
      return { ok: false, error: 'Invalid folder request.' }
    }
    try {
      const config = await getVaultConfig()
      const next = (config.openedFolders ?? []).filter((p) => !isSamePath(p, folderPath))
      await updateOpenedFolders(next)
      const resolved = resolve(folderPath)
      const missing = !(await stat(resolved).catch(() => null))?.isDirectory()
      const key = normalizePath(resolved)
      const removedReal = approvedFolders.get(key)
      approvedFolders.delete(key)
      for (const [writePath, job] of externalWrites.entries()) {
        if (
          isInsideFolder(writePath, folderPath) ||
          (removedReal && isInsideFolder(writePath, removedReal))
        ) {
          job.canceled = true
          externalWrites.delete(writePath)
        }
      }
      for (const [approvedKey, approvedReal] of approvedFiles.entries()) {
        if (
          isInsideFolder(approvedKey, folderPath) ||
          (removedReal && isInsideFolder(approvedReal, removedReal))
        ) {
          approvedFiles.delete(approvedKey)
        }
      }
      return { ok: true, missing }
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not remove folder.'
      }
    }
  })

  ipcMain.handle('external-folder:open-file', async (event, filePath: unknown) => {
    if (event.sender !== getMainWindow()?.webContents || typeof filePath !== 'string') {
      return {
        ok: false,
        filePath: '',
        fileName: '',
        body: '',
        error: 'Invalid file request.'
      }
    }
    try {
      const resolved = resolve(filePath)
      const real = await realpath(resolved)
      if (!isInsideApprovedFolder(real)) {
        return {
          ok: false,
          filePath: resolved,
          fileName: basename(resolved),
          body: '',
          error: 'This file is outside the opened folders.'
        }
      }
      return readExternalFilePayload(resolved)
    } catch (error) {
      return {
        ok: false,
        filePath: typeof filePath === 'string' ? filePath : '',
        fileName: typeof filePath === 'string' ? basename(filePath) : '',
        body: '',
        error: formatFileError(
          error,
          typeof filePath === 'string' ? basename(filePath) : '',
          'Failed to open file.'
        )
      }
    }
  })

  ipcMain.handle('external-folder:reveal', async (event, folderPath: unknown) => {
    if (event.sender !== getMainWindow()?.webContents) return 'Invalid folder request.'
    if (typeof folderPath !== 'string' || !isAbsolute(folderPath)) return 'Invalid folder path.'
    const resolved = resolve(folderPath)
    const info = await stat(resolved).catch(() => null)
    if (!info?.isDirectory()) return 'This folder is no longer available.'
    const real = await realpath(resolved).catch(() => null)
    if (!real) return 'This folder is no longer available.'
    const allowed = [...approvedFolders.values()].some(
      (root) => isSamePath(real, root) || isInsideFolder(real, root)
    )
    if (!allowed) return 'This folder is outside the opened folders.'
    return shell.openPath(real)
  })
}
