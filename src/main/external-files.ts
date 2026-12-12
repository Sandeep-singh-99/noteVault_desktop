import { BrowserWindow, dialog, ipcMain } from 'electron'
import { statSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { basename, extname, resolve } from 'node:path'
import { buildDocxBuffer, importDocxFromBuffer } from './docx-service'
import { buildPptxBuffer, findVaultNoteIdByDiskPath } from './vault-storage'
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
  '.sql'
])

export interface ExternalFilePayload {
  ok: boolean
  filePath: string
  fileName: string
  body: string
  matchedNoteId?: string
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

function buildFallbackPptxBody(fileName: string): string {
  return JSON.stringify({
    version: 1,
    theme: 'light',
    slides: [
      {
        id: crypto.randomUUID(),
        layout: 'title',
        title: fileName.replace(/\.pptx$/i, ''),
        subtitle: 'Opened from File Explorer',
        notes: ''
      }
    ]
  })
}

export async function readExternalFilePayload(filePath: string): Promise<ExternalFilePayload> {
  const resolved = resolve(filePath)
  const fileName = basename(resolved)
  const ext = extname(resolved).toLowerCase()
  const matchedNoteId = (await findVaultNoteIdByDiskPath(resolved).catch(() => null)) ?? undefined

  try {
    if (ext === '.docx') {
      const buf = await readFile(resolved)
      const body = await importDocxFromBuffer(buf)
      return { ok: true, filePath: resolved, fileName, body, matchedNoteId }
    }
    if (ext === '.xlsx') {
      const buf = await readFile(resolved)
      const body = await importXlsxFromBuffer(buf)
      return { ok: true, filePath: resolved, fileName, body, matchedNoteId }
    }
    if (ext === '.csv') {
      const body = await importCsvToWorkbookJson(resolved)
      return { ok: true, filePath: resolved, fileName, body, matchedNoteId }
    }
    if (ext === '.pptx') {
      const raw = await readFile(resolved, 'utf-8')
      try {
        const parsed = JSON.parse(raw)
        if (parsed && Array.isArray(parsed.slides)) {
          return { ok: true, filePath: resolved, fileName, body: raw, matchedNoteId }
        }
      } catch {
        // Binary .pptx file opened from Explorer: provide editable slide deck shell
      }
      return {
        ok: true,
        filePath: resolved,
        fileName,
        body: buildFallbackPptxBody(fileName),
        matchedNoteId
      }
    }

    const body = await readFile(resolved, 'utf-8')
    return { ok: true, filePath: resolved, fileName, body, matchedNoteId }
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

export async function saveExternalFilePayload(
  filePath: string,
  body: string
): Promise<{ ok: boolean; error?: string }> {
  const resolved = resolve(filePath)
  const fileName = basename(resolved)
  const ext = extname(resolved).toLowerCase()

  try {
    if (ext === '.docx') {
      const buf = await buildDocxBuffer(body, fileName.replace(/\.docx$/i, ''))
      await writeFile(resolved, buf)
      return { ok: true }
    }
    if (ext === '.xlsx') {
      const buf = await buildXlsxBuffer(body)
      await writeFile(resolved, buf)
      return { ok: true }
    }
    if (ext === '.csv') {
      await exportCsvFromWorkbook(body, resolved, 0)
      return { ok: true }
    }
    if (ext === '.pptx') {
      const buf = await buildPptxBuffer(body, fileName.replace(/\.pptx$/i, ''))
      await writeFile(resolved, buf)
      return { ok: true }
    }

    await writeFile(resolved, body, 'utf-8')
    return { ok: true }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Failed to save file.'
    }
  }
}

export function registerExternalFileIpc(
  getMainWindow: () => BrowserWindow | null,
  consumePendingPath: () => string | null
): void {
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
          extensions: ['md', 'mdx', 'docx', 'xlsx', 'csv', 'pptx', 'excalidraw', 'json', 'yaml', 'yml', 'sql']
        },
        { name: 'Markdown', extensions: ['md', 'mdx'] },
        { name: 'Word Document', extensions: ['docx'] },
        { name: 'Spreadsheet', extensions: ['xlsx', 'csv'] },
        { name: 'Presentation', extensions: ['pptx'] },
        { name: 'Whiteboard', extensions: ['excalidraw'] },
        { name: 'Data & Config', extensions: ['json', 'yaml', 'yml', 'sql'] }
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
    async (_event, payload: { filePath: string; body: string }) => {
      return saveExternalFilePayload(payload.filePath, payload.body)
    }
  )
}
