import { BrowserWindow, dialog, ipcMain } from 'electron'
import { createHash } from 'node:crypto'
import { statSync } from 'node:fs'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { basename, extname, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { importPresentation } from './pptx-import'
import { replaceFile } from './atomic-file'
import { buildDocxBuffer, importDocxFromBuffer } from './docx-service'
import { findVaultNoteIdByDiskPath } from './vault-storage'
import {
  buildXlsxBuffer,
  exportCsvFromWorkbook,
  importCsvToWorkbookJson,
  importXlsxFromBuffer
} from './xlsx-service'

export const SUPPORTED_EXTERNAL_EXTS = new Set([
  '.md',
  '.mdx',
  '.docx',
  '.xlsx',
  '.csv',
  '.pptx',
  '.excalidraw',
  '.json',
  '.yaml',
  '.yml',
  '.sql',
  '.pdf',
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
    } else if (ext === '.csv') {
      body = await importCsvToWorkbookJson(approvedPath)
    } else if (ext === '.pdf') {
      const buf = await readFile(approvedPath)
      body = JSON.stringify({
        version: 1,
        base64: `data:application/pdf;base64,${buf.toString('base64')}`,
        notes: ''
      })
    } else {
      body = await readFile(approvedPath, 'utf-8')
    }
    approvedFiles.set(resolved, approvedPath)
    return { ok: true, filePath: resolved, fileName, body, matchedNoteId, revision }
  } catch (error) {
    return {
      ok: false,
      filePath: resolved,
      fileName,
      body: '',
      error: error instanceof Error ? error.message : 'Failed to open file.'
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
    } else if (ext === '.csv') {
      await replaceFile(target, (temporary) => exportCsvFromWorkbook(body, temporary, 0))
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
const externalWrites = new Map<string, { body: string; promise: Promise<ExternalSaveResult> }>()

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
  const job: { body: string; promise: Promise<ExternalSaveResult> } = {
    body,
    promise: delay(350)
      .then(async () => {
        for (;;) {
          const latestBody = job.body
          const result = await saveExternalFilePayload(filePath, latestBody)
          if (latestBody === job.body) return result
        }
      })
      .finally(() => externalWrites.delete(filePath))
  }
  externalWrites.set(filePath, job)
  return job.promise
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

  ipcMain.handle('external-file:open-dialog', async () => {
    const win = getMainWindow()
    const options: Electron.OpenDialogOptions = {
      title: 'Open File in NoteVault',
      properties: ['openFile'],
      filters: [
        {
          name: 'All Supported Files',
          extensions: [
            'md',
            'mdx',
            'docx',
            'xlsx',
            'csv',
            'pptx',
            'excalidraw',
            'json',
            'yaml',
            'yml',
            'sql',
            'pdf',
            'env'
          ]
        },
        { name: 'Markdown', extensions: ['md', 'mdx'] },
        { name: 'Word Document', extensions: ['docx'] },
        { name: 'Spreadsheet', extensions: ['xlsx', 'csv'] },
        { name: 'Presentation', extensions: ['pptx'] },
        { name: 'Whiteboard', extensions: ['excalidraw'] },
        { name: 'PDF Document', extensions: ['pdf'] },
        { name: 'Data & Config', extensions: ['json', 'yaml', 'yml', 'sql', 'env'] }
      ]
    }
    const result =
      win && !win.isDestroyed()
        ? await dialog.showOpenDialog(win, options)
        : await dialog.showOpenDialog(options)
    if (result.canceled || !result.filePaths.length) return { canceled: true }
    return readExternalFilePayload(result.filePaths[0])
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
}
