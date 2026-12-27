import { app, dialog, ipcMain, shell, type BrowserWindow } from 'electron'
import { pipeline } from 'node:stream/promises'
import { PresentationMedia, mediaPath, storeMedia, mediaExtensions } from './pptx-media'
import { existsSync, realpathSync, createWriteStream } from 'fs'
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  realpath,
  rm,
  rmdir,
  stat,
  writeFile
} from 'fs/promises'
import { dirname, isAbsolute, join, normalize, resolve } from 'path'
import type { CanvasItem, SlideMaster } from '../renderer/src/components/pptx-editor/pptx-deck'
import JSZip from 'jszip'
import PptxGenJS from 'pptxgenjs'
import { vaultFilePath } from './vault-path'
import { mediaReferences, removeUnused, storageReport, unusedMedia } from './vault-media'
import {
  buildBackupZipBuffer,
  mergeBackupIntoVault,
  readBackupZip,
  restoreMediaFromZip,
  selectBackupItems
} from './vault-backup'
import { replaceFile } from './atomic-file'
import { buildDocxBuffer, importDocxFromBuffer } from './docx-service'
import { executeSqlQuery } from './sql-service'
import {
  buildXlsxBuffer,
  exportCsvFromWorkbook,
  exportXlsxStreaming,
  importCsvToWorkbookJson,
  importXlsxFromBuffer,
  importXlsxStreaming
} from './xlsx-service'

import { isInsideFolder, isSamePath, normalizePath } from '../shared/path-utils'

export interface VaultNoteRecord {
  id: string
  title: string
  fileName?: string
  body: string
  bodyLength?: number
  folder: string | null
  tags: string[]
  updatedAt: number
  favorite?: boolean
  trashed?: boolean
  externalPath?: string
}

export interface VaultFolderRecord {
  id: string
  title: string
  color: string
  parentId?: string
}

export interface VaultConfig {
  vaultPath: string
  vaultName: string
  openedFolders?: string[]
}

interface ExportedFileMeta {
  path: string
  updatedAt?: number
}

interface StoredVault {
  version: 1
  vaultName: string
  notes: VaultNoteRecord[]
  folders: VaultFolderRecord[]
  tags?: string[]
  exportedFiles?: string[]
  exportedMeta?: ExportedFileMeta[]
  updatedAt: number
}

const DEFAULT_VAULT_NAME = 'Personal Vault'

async function hydrateVaultNotes(
  vaultPath: string,
  notes: VaultNoteRecord[]
): Promise<VaultNoteRecord[]> {
  return Promise.all(
    notes.map(async (note) => {
      const body = await resolveNoteBody(vaultPath, note)
      return body === note.body ? note : { ...note, body }
    })
  )
}

function getConfigFilePath(): string {
  return join(app.getPath('userData'), 'vault-config.json')
}

async function ensureDir(dirPath: string, created?: string[]): Promise<void> {
  if (created) {
    try {
      await mkdir(dirPath)
      created.push(dirPath)
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code === 'EEXIST' && (await stat(dirPath)).isDirectory()) return
      const parent = dirname(dirPath)
      if (code !== 'ENOENT' || parent === dirPath) throw error
      await ensureDir(parent, created)
      await ensureDir(dirPath, created)
    }
    return
  }
  try {
    await mkdir(dirPath, { recursive: true })
  } catch (error) {
    try {
      const info = await stat(dirPath)
      if (info.isDirectory()) return
    } catch {
      // Directory does not exist yet; try non-recursive mkdir for OneDrive/reparse parents.
    }
    try {
      await mkdir(dirPath)
    } catch {
      throw error
    }
  }
}

async function canEnsureDir(dirPath: string): Promise<boolean> {
  try {
    await ensureDir(dirPath)
    return true
  } catch {
    return false
  }
}

async function resolveDefaultVaultPath(): Promise<string> {
  const candidates = [
    join(app.getPath('documents'), 'NoteVault'),
    join(app.getPath('home'), 'Documents', 'NoteVault'),
    join(app.getPath('home'), 'NoteVault'),
    join(app.getPath('userData'), 'NoteVault')
  ]
  for (const candidate of candidates) {
    if (await canEnsureDir(candidate)) return normalize(candidate)
  }
  return normalize(join(app.getPath('userData'), 'NoteVault'))
}

function sanitizeSegment(name: string, fallback: string): string {
  const cleaned = name
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\.+$/g, '')
    .trim()
  return cleaned || fallback
}

function getFolderSegments(
  folderId: string | null,
  foldersById: Map<string, VaultFolderRecord>
): string[] {
  if (!folderId) return []
  const builtIn: Record<string, string> = {
    work: 'Work',
    personal: 'Personal',
    ideas: 'Ideas'
  }
  if (builtIn[folderId]) return [builtIn[folderId]]

  const segments: string[] = []
  const visited = new Set<string>()
  let currentId: string | undefined = folderId
  while (currentId && !visited.has(currentId)) {
    visited.add(currentId)
    if (builtIn[currentId]) {
      segments.unshift(builtIn[currentId])
      break
    }
    const folder = foldersById.get(currentId)
    if (!folder) break
    segments.unshift(sanitizeSegment(folder.title, 'Folder'))
    currentId = folder.parentId
  }
  return segments
}

async function readJsonFile<T>(filePath: string): Promise<T | undefined> {
  try {
    const raw = await readFile(filePath, 'utf-8')
    return JSON.parse(raw) as T
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw new Error(`Could not read ${filePath}.`, { cause: error })
  }
}

export async function getVaultConfig(): Promise<VaultConfig> {
  const saved = await readJsonFile<Partial<VaultConfig>>(getConfigFilePath())
  let vaultPath =
    typeof saved?.vaultPath === 'string' && saved.vaultPath.trim()
      ? normalize(saved.vaultPath.trim())
      : ''
  if (!vaultPath) {
    vaultPath = await resolveDefaultVaultPath()
  }
  const vaultName =
    typeof saved?.vaultName === 'string' && saved.vaultName.trim()
      ? saved.vaultName.trim()
      : DEFAULT_VAULT_NAME
  const seen = new Set<string>()
  const openedFolders: string[] = []
  if (Array.isArray(saved?.openedFolders)) {
    for (const p of saved.openedFolders) {
      if (typeof p !== 'string' || !isAbsolute(p.trim())) continue
      const normalized = normalize(p.trim())
      const key = normalizePath(normalized)
      if (seen.has(key)) continue
      seen.add(key)
      openedFolders.push(normalized)
    }
  }
  return { vaultPath, vaultName, openedFolders }
}

export async function updateOpenedFolders(nextFolders: string[]): Promise<string[]> {
  return enqueueVaultWrite(async () => {
    const current = await getVaultConfig()
    const seen = new Set<string>()
    const normalized: string[] = []
    for (const p of nextFolders) {
      if (typeof p !== 'string' || !isAbsolute(p.trim())) continue
      const value = normalize(p.trim())
      const key = normalizePath(value)
      if (seen.has(key)) continue
      seen.add(key)
      normalized.push(value)
    }
    await writeVaultConfig({ ...current, openedFolders: normalized })
    return normalized
  })
}

async function writeVaultConfig(config: VaultConfig): Promise<void> {
  const path = getConfigFilePath()
  const existing = config.openedFolders === undefined ? await readJsonFile<Partial<VaultConfig>>(path).catch(() => undefined) : undefined
  const next: VaultConfig =
    config.openedFolders === undefined && Array.isArray(existing?.openedFolders)
      ? { ...config, openedFolders: existing.openedFolders }
      : config
  await ensureDir(dirname(path))
  await replaceFile(path, (temporary) =>
    writeFile(temporary, JSON.stringify(next, null, 2), 'utf-8')
  )
}

function canonicalPath(p: string): string {
  try {
    return normalize(realpathSync(p))
  } catch {
    return normalize(resolve(p))
  }
}

export async function findVaultNoteIdByDiskPath(diskPath: string): Promise<string | null> {
  const config = await getVaultConfig()
  const stored = await readStoredVault(config.vaultPath)
  if (!stored || !Array.isArray(stored.exportedFiles)) return null
  const target = canonicalPath(diskPath)
  const isWin = process.platform === 'win32'
  for (let i = 0; i < stored.exportedFiles.length; i++) {
    const rel = stored.exportedFiles[i]
    const note = stored.notes[i]
    if (!rel || !note || note.trashed) continue
    const candidate = canonicalPath(await vaultFilePath(config.vaultPath, rel))
    if (isWin ? candidate.toLowerCase() === target.toLowerCase() : candidate === target) {
      return note.id
    }
  }
  return null
}

interface CachedVaultMeta {
  noteIds: string[]
  exportedFiles: string[]
  exportedMeta: Map<string, ExportedFileMeta>
  tags?: string[]
  mtimeMs: number
  size: number
}

const vaultMetaCache = new Map<string, CachedVaultMeta>()
// Imports can finish before the editor has saved the reference.
const pendingMedia = new Map<string, Set<string>>()

function protectImport(root: string, src: string): void {
  const key = pathKey(resolve(root))
  const pending = pendingMedia.get(key) ?? new Set<string>()
  pending.add(src.slice('nv-media://vault/'.length))
  pendingMedia.set(key, pending)
}

function releaseSavedImports(root: string, notes: VaultNoteRecord[]): void {
  const key = pathKey(resolve(root))
  const pending = pendingMedia.get(key)
  if (!pending) return
  for (const note of notes) {
    for (const name of mediaReferences(note.body)) pending.delete(name)
  }
  if (!pending.size) pendingMedia.delete(key)
}

async function inspectMedia(
  root: string,
  notes: VaultNoteRecord[]
): Promise<{ bodies: string[]; unused: Map<string, number> }> {
  const keep = new Set(pendingMedia.get(pathKey(resolve(root))))
  const bodies: string[] = []
  for (const note of notes) {
    if (typeof note.body !== 'string' || typeof note.id !== 'string')
      throw new Error('Cannot verify media references in a damaged note.')
    // Unlike the editor's best-effort load, cleanup must fail closed.
    let body = note.body
    if (!body && note.bodyLength !== undefined && note.bodyLength !== 0) {
      body = await readFile(await noteBodyFilePath(root, note.id), 'utf8')
      if (body.length !== note.bodyLength) throw new Error('A saved note body is incomplete.')
    }
    bodies.push(body)
    for (const name of mediaReferences(body)) keep.add(name)
  }
  return { bodies, unused: await unusedMedia(root, keep) }
}

function logPerf(op: string, startedAt: number): void {
  if (process.env.NOTEVAULT_PROFILE !== '1') return
  console.debug(`[perf] ${op}: ${(performance.now() - startedAt).toFixed(1)}ms`)
}

function bodyFileName(noteId: string): string {
  const safeId = noteId.replace(/[^a-zA-Z0-9._-]/g, '_') || 'note'
  return `${safeId}.txt`
}

async function noteBodyFilePath(vaultPath: string, noteId: string): Promise<string> {
  return vaultFilePath(vaultPath, join('.notevault', 'bodies', bodyFileName(noteId)), true)
}

async function resolveNoteBody(vaultPath: string, note: VaultNoteRecord): Promise<string> {
  if (note.body || !note.bodyLength) return note.body
  try {
    return await readFile(await noteBodyFilePath(vaultPath, note.id), 'utf-8')
  } catch {
    return note.body
  }
}

function buildExportedMetaMap(
  notes: VaultNoteRecord[],
  exportedMeta?: ExportedFileMeta[]
): Map<string, ExportedFileMeta> {
  const map = new Map<string, ExportedFileMeta>()
  notes.forEach((note, index) => {
    const meta = exportedMeta?.[index]
    if (meta) map.set(note.id, meta)
  })
  return map
}

function cacheStoredVaultMeta(
  vaultPath: string,
  data: StoredVault,
  mtimeMs = 0,
  size = 0
): CachedVaultMeta {
  const entry: CachedVaultMeta = {
    noteIds: data.notes.map((note) => note.id),
    exportedFiles: data.exportedFiles ?? [],
    exportedMeta: buildExportedMetaMap(data.notes, data.exportedMeta),
    tags: data.tags,
    mtimeMs,
    size
  }
  vaultMetaCache.set(pathKey(resolve(vaultPath)), entry)
  return entry
}

async function readStoredVault(vaultPath: string): Promise<StoredVault | null> {
  if (!(await stat(vaultPath)).isDirectory()) throw new Error('The vault folder is unavailable.')
  const indexPath = await vaultFilePath(vaultPath, join('.notevault', 'vault.json'), true)
  const data = await readJsonFile<StoredVault>(indexPath)
  if (data === undefined) return null
  if (
    !data ||
    !Array.isArray(data.notes) ||
    !Array.isArray(data.folders) ||
    (data.exportedFiles !== undefined &&
      (!Array.isArray(data.exportedFiles) ||
        data.exportedFiles.some((file) => typeof file !== 'string')))
  ) {
    throw new Error('The vault index is invalid and has been preserved.')
  }
  const indexStat = await stat(indexPath).catch(() => null)
  cacheStoredVaultMeta(vaultPath, data, indexStat?.mtimeMs ?? 0, indexStat?.size ?? 0)
  return data
}

const pptxThemes: Record<string, { bg: string; fg: string; muted: string; accent: string }> = {
  light: { bg: 'FFFFFF', fg: '1F2328', muted: '57606A', accent: '694476' },
  dark: { bg: '1C1E26', fg: 'F1F3F9', muted: 'A6ADBB', accent: 'C084FC' },
  royal: { bg: '0F2544', fg: 'F8FAFC', muted: 'B6C6DE', accent: '60A5FA' },
  warm: { bg: 'FFFCF5', fg: '2D2830', muted: '6D626C', accent: '936319' },
  emerald: { bg: '0D2B24', fg: 'ECFDF5', muted: 'A7F3D0', accent: '34D399' },
  slate: { bg: 'F8FAFC', fg: '0F172A', muted: '475569', accent: '2563EB' }
}

function cleanHex(value: string | undefined, fallback: string): string {
  const hex = value?.trim().replace(/^#/, '') ?? ''
  return /^[0-9a-f]{6}$/i.test(hex) ? hex : fallback
}

function addSlideHeader(
  slide: PptxGenJS.Slide,
  pres: PptxGenJS,
  titleText: string,
  align: 'left' | 'center' | 'right',
  palette: { fg: string; accent: string }
): void {
  slide.addText(titleText, {
    x: 0.7,
    y: 0.45,
    w: 11.9,
    h: 0.75,
    fontSize: 28,
    bold: true,
    align,
    color: palette.fg,
    fontFace: 'Segoe UI'
  })
  slide.addShape(pres.ShapeType.rect, {
    x: 0.7,
    y: 1.25,
    w: 11.9,
    h: 0.03,
    fill: { color: palette.accent }
  })
}

async function preparePptx(
  rawBody: string,
  fallbackTitle: string,
  root: string
): Promise<Buffer | JSZip> {
  const media = new PresentationMedia()
  const pres = new PptxGenJS()
  pres.layout = 'LAYOUT_WIDE'
  pres.title = fallbackTitle

  let deck: {
    master?: SlideMaster
    transition?: string
    theme?: string
    showSlideNumbers?: boolean
    footerText?: string
    slides?: Array<{
      motion?: string
      advance?: number
      speed?: number
      gradient?: string
      freeform?: boolean
      objects?: CanvasItem[]
      backdrop?: string
      layout?: string
      title?: string
      subtitle?: string
      body?: string
      rightBody?: string
      leftHeading?: string
      rightHeading?: string
      imageUrl?: string
      imageSizing?: 'contain' | 'cover'
      imageRounding?: boolean
      imageFlipH?: boolean
      imageFlipV?: boolean
      tableData?: string[][]
      chart?: {
        type?: PptxGenJS.CHART_NAME
        title?: string
        categories?: string[]
        series?: Array<{ name?: string; values?: number[]; color?: string }>
        showLegend?: boolean
        showValue?: boolean
      }
      media?: {
        type?: 'video' | 'audio' | 'online'
        src?: string
        name?: string
      }
      shapes?: Array<{
        kind?: PptxGenJS.SHAPE_NAME
        x?: number
        y?: number
        w?: number
        h?: number
        fill?: string
        line?: string
        text?: string
        textColor?: string
      }>
      theme?: string
      bgColor?: string
      textColor?: string
      hidden?: boolean
      align?: 'left' | 'center' | 'right'
      fontSize?: 'sm' | 'md' | 'lg'
      fontSizePt?: number
      fontFamily?: string
      bold?: boolean
      italic?: boolean
      underline?: boolean
      notes?: string
    }>
  } = {}

  try {
    deck = JSON.parse(rawBody) as typeof deck
  } catch {
    deck = {
      theme: 'light',
      slides: [{ layout: 'title', title: fallbackTitle, subtitle: 'Created in NoteVault' }]
    }
  }

  const master = deck.master || {}
  const width = master.width || 13.333333
  const height = master.height || 7.5
  pres.defineLayout({ name: 'NV', width, height })
  pres.layout = 'NV'
  const defaultPalette = pptxThemes[deck.theme ?? 'light'] ?? pptxThemes.light
  const showSlideNumbers = deck.showSlideNumbers ?? true
  const slides =
    Array.isArray(deck.slides) && deck.slides.length > 0
      ? deck.slides
      : [{ layout: 'title', title: fallbackTitle, subtitle: 'Created in NoteVault' }]

  for (let idx = 0; idx < slides.length; idx++) {
    const item = slides[idx]
    const base = (item.theme && pptxThemes[item.theme]) || defaultPalette
    const palette = {
      ...base,
      bg: cleanHex(master.paper, base.bg),
      fg: cleanHex(master.ink, base.fg),
      accent: cleanHex(master.accent, base.accent)
    }
    const slide = pres.addSlide()
    const bgHex = cleanHex(item.bgColor, palette.bg)
    const bodyColor = cleanHex(item.textColor, palette.fg)
    slide.background = item.backdrop?.startsWith('data:image/')
      ? { data: item.backdrop }
      : { color: bgHex }
    if (item.hidden) slide.hidden = true
    const titleText = (item.title ?? '').trim() || 'Untitled Slide'
    const align = item.align ?? 'left'
    const fontFace = item.fontFamily || master.font || 'Segoe UI'
    const bodyFontSize =
      item.fontSizePt ?? (item.fontSize === 'sm' ? 15 : item.fontSize === 'lg' ? 23 : 19)
    const bodyStyleOpts = {
      fontFace,
      fontSize: bodyFontSize,
      bold: Boolean(item.bold),
      italic: Boolean(item.italic),
      underline: item.underline ? ({ style: 'sng' } as const) : undefined
    }

    if (!item.freeform) {
      if (item.layout === 'title' || item.layout === 'section') {
        const barX = align === 'center' ? 6.1 : align === 'right' ? 11.4 : 0.8
        slide.addShape(pres.ShapeType.rect, {
          x: barX,
          y: 2.05,
          w: 1.1,
          h: 0.08,
          fill: { color: palette.accent }
        })
        slide.addText(titleText, {
          x: 0.8,
          y: 2.25,
          w: 11.7,
          h: 1.2,
          fontSize: item.layout === 'section' ? 36 : 40,
          bold: true,
          align,
          color: palette.fg,
          fontFace
        })
        if (item.subtitle?.trim()) {
          slide.addText(item.subtitle.trim(), {
            x: 0.8,
            y: 3.55,
            w: 11.7,
            h: 0.8,
            fontSize: 20,
            align,
            color: palette.muted,
            fontFace
          })
        }
      } else if (item.layout === 'two-column') {
        slide.addText(titleText, {
          x: 0.7,
          y: 0.45,
          w: 11.9,
          h: 0.75,
          fontSize: 28,
          bold: true,
          align,
          color: palette.fg,
          fontFace: 'Segoe UI'
        })
        slide.addShape(pres.ShapeType.rect, {
          x: 0.7,
          y: 1.25,
          w: 11.9,
          h: 0.03,
          fill: { color: palette.accent }
        })
        let bodyY = 1.5
        if (item.leftHeading?.trim() || item.rightHeading?.trim()) {
          slide.addText(item.leftHeading?.trim() ?? '', {
            x: 0.7,
            y: 1.45,
            w: 5.7,
            h: 0.45,
            fontSize: 18,
            bold: true,
            color: palette.accent,
            fontFace: 'Segoe UI'
          })
          slide.addText(item.rightHeading?.trim() ?? '', {
            x: 6.9,
            y: 1.45,
            w: 5.7,
            h: 0.45,
            fontSize: 18,
            bold: true,
            color: palette.accent,
            fontFace: 'Segoe UI'
          })
          bodyY = 1.95
        }
        slide.addText(item.body ?? '', {
          x: 0.7,
          y: bodyY,
          w: 5.7,
          h: 4.8,
          ...bodyStyleOpts,
          align,
          color: palette.fg,
          valign: 'top'
        })
        slide.addText(item.rightBody ?? '', {
          x: 6.9,
          y: bodyY,
          w: 5.7,
          h: 4.8,
          ...bodyStyleOpts,
          align,
          color: palette.fg,
          valign: 'top'
        })
      } else if (item.layout === 'image') {
        slide.addText(titleText, {
          x: 0.7,
          y: 0.45,
          w: 11.9,
          h: 0.75,
          fontSize: 28,
          bold: true,
          align,
          color: palette.fg,
          fontFace: 'Segoe UI'
        })
        slide.addShape(pres.ShapeType.rect, {
          x: 0.7,
          y: 1.25,
          w: 11.9,
          h: 0.03,
          fill: { color: palette.accent }
        })
        slide.addText(item.body ?? '', {
          x: 0.7,
          y: 1.5,
          w: 5.7,
          h: 5.2,
          ...bodyStyleOpts,
          align,
          color: palette.fg,
          valign: 'top'
        })
        const img = item.imageUrl?.trim()
        if (img) {
          try {
            const imgOpts: PptxGenJS.ImageProps = {
              x: 6.8,
              y: 1.5,
              w: 5.8,
              h: 4.8,
              rounding: Boolean(item.imageRounding),
              flipH: Boolean(item.imageFlipH),
              flipV: Boolean(item.imageFlipV),
              sizing: {
                type: item.imageSizing === 'cover' ? 'cover' : 'contain',
                w: 5.8,
                h: 4.8
              }
            }
            if (img.startsWith('data:image/')) {
              slide.addImage({ ...imgOpts, data: img })
            } else if (/^https?:\/\//i.test(img)) {
              slide.addImage({ ...imgOpts, path: img })
            }
          } catch {
            // Ignore invalid image URLs during .pptx export.
          }
        }
      } else if (item.layout === 'table') {
        addSlideHeader(slide, pres, titleText, align, palette)
        const rows = (
          Array.isArray(item.tableData) && item.tableData.length > 0
            ? item.tableData
            : [
                ['Column 1', 'Column 2'],
                ['Value 1', 'Value 2']
              ]
        ).map((row, rowIndex) =>
          row.map((cell) => ({
            text: String(cell ?? ''),
            options: {
              bold: rowIndex === 0,
              color: rowIndex === 0 ? 'FFFFFF' : bodyColor,
              fill: { color: rowIndex === 0 ? palette.accent : palette.bg },
              fontFace,
              fontSize: 14
            }
          }))
        )
        slide.addTable(rows, {
          x: 0.7,
          y: 1.55,
          w: 11.9,
          border: { type: 'solid', pt: 1, color: palette.muted }
        })
      } else if (item.layout === 'chart' && item.chart) {
        addSlideHeader(slide, pres, titleText, align, palette)
        const categories =
          Array.isArray(item.chart.categories) && item.chart.categories.length > 0
            ? item.chart.categories
            : ['Q1', 'Q2', 'Q3']
        const chartData = (item.chart.series ?? []).map((s) => ({
          name: s.name || 'Series',
          labels: categories,
          values: categories.map((_, i) => Number(s.values?.[i]) || 0)
        }))
        if (chartData.length > 0) {
          const chartType = item.chart.type ?? 'bar'
          slide.addChart(chartType, chartData, {
            x: 0.7,
            y: 1.5,
            w: 11.9,
            h: 5.1,
            showTitle: Boolean(item.chart.title?.trim()),
            title: item.chart.title?.trim(),
            titleColor: palette.fg,
            showLegend: item.chart.showLegend !== false,
            legendColor: palette.fg,
            showValue: Boolean(item.chart.showValue),
            catAxisLabelColor: palette.muted,
            valAxisLabelColor: palette.muted,
            chartColors: ['694476', '2563EB', '059669', 'D97706', 'DC2626', '0891B2']
          })
        }
      } else if (item.layout === 'media' && item.media?.src) {
        addSlideHeader(slide, pres, titleText, align, palette)
        const mediaSrc = item.media.src.trim()
        if (item.media.type === 'online') {
          slide.addMedia({ type: 'online', link: mediaSrc, x: 1.2, y: 1.55, w: 10.9, h: 5 })
        } else {
          const audio = item.media.type === 'audio'
          const ext = mediaSrc.match(/^data:[^/]+\/([a-z0-9]+)/i)?.[1]
          const source =
            media.placeholder(mediaSrc) ??
            (mediaSrc.startsWith('data:')
              ? { data: mediaSrc, extn: ext === 'mpeg' ? 'mp3' : ext }
              : { path: mediaSrc })
          slide.addMedia({
            ...source,
            type: audio ? 'audio' : 'video',
            x: audio ? 4.2 : 1.2,
            y: audio ? 3.2 : 1.55,
            w: audio ? 4.9 : 10.9,
            h: audio ? 1.2 : 5
          })
        }
      } else if (item.layout === 'shapes') {
        addSlideHeader(slide, pres, titleText, align, palette)
      } else {
        addSlideHeader(slide, pres, titleText, align, palette)
        slide.addText(item.body ?? '', {
          x: 0.7,
          y: 1.5,
          w: 11.9,
          h: 5.2,
          ...bodyStyleOpts,
          align,
          color: bodyColor,
          valign: 'top'
        })
      }

      if (Array.isArray(item.shapes)) {
        for (const shape of item.shapes) {
          const shapeKind = shape.kind ?? pres.ShapeType.rect
          const x = typeof shape.x === 'number' ? shape.x : 1
          const y = typeof shape.y === 'number' ? shape.y : 1.5
          const w = typeof shape.w === 'number' ? shape.w : 2.6
          const h = typeof shape.h === 'number' ? shape.h : 1.5
          const fill = { color: cleanHex(shape.fill, palette.accent) }
          const line = { color: cleanHex(shape.line, palette.accent), width: 1.5 }
          if (shapeKind !== 'line' && shape.text?.trim()) {
            slide.addText(shape.text.trim(), {
              shape: shapeKind,
              x,
              y,
              w,
              h,
              fill,
              line,
              color: cleanHex(shape.textColor, 'FFFFFF'),
              align: 'center',
              valign: 'middle',
              fontFace,
              fontSize: 14,
              bold: true
            })
          } else {
            slide.addShape(shapeKind, {
              x,
              y,
              w,
              h,
              fill: shapeKind === 'line' ? undefined : fill,
              line
            })
          }
        }
      }
    }
    for (const obj of item.objects || []) {
      const pos = {
        x: (obj.x * width) / 100,
        y: (obj.y * height) / 100,
        w: (obj.w * width) / 100,
        h: (obj.h * height) / 100,
        rotate: obj.rotation || 0
      }
      const transparency = 100 - (obj.opacity ?? 100)
      if (obj.kind === 'image' && obj.src?.startsWith('data:image/')) {
        slide.addImage({ ...pos, data: obj.src, transparency, rounding: !!obj.radius })
        continue
      }
      if (obj.kind === 'icon' && obj.text) {
        slide.addShape('ellipse' as PptxGenJS.SHAPE_NAME, {
          ...pos,
          objectName: `nv-icon:${obj.text}`,
          fill: { color: cleanHex(obj.color, palette.accent), transparency: 86 },
          line: { color: cleanHex(obj.color, palette.accent), width: 1.25 }
        })
        continue
      }
      if (obj.kind === 'table' && obj.text) {
        slide.addTable(
          obj.text.split('\n').map((row, rowIdx) =>
            row.split('\t').map((text) => ({
              text,
              options: {
                bold: rowIdx === 0,
                fill: rowIdx === 0 ? { color: 'F1F5F9' } : undefined,
                border: { type: 'solid', pt: 0.75, color: 'CBD5E1' }
              }
            }))
          ),
          { ...pos, autoPage: false, fontSize: obj.size || 13, color: bodyColor }
        )
        continue
      }
      if (obj.kind === 'chart' && obj.chart) {
        const c = obj.chart
        slide.addChart(
          c.type as PptxGenJS.CHART_NAME,
          c.series.map((s) => ({ name: s.name, labels: c.categories, values: s.values })),
          pos
        )
        continue
      }
      if (obj.kind === 'media' && obj.media && /^(data:|nv-media:)/.test(obj.media.src)) {
        slide.addMedia({
          ...pos,
          type: obj.media.type === 'audio' ? 'audio' : 'video',
          ...(media.placeholder(obj.media.src) ?? { data: obj.media.src })
        })
        continue
      }
      if (obj.kind === 'shape' || (obj.fill && obj.fill !== 'transparent') || obj.border) {
        const shape = obj.shape || (obj.radius ? 'roundRect' : 'rect')
        const dashType =
          obj.strokeStyle === 'dashed'
            ? 'dash'
            : obj.strokeStyle === 'dotted'
              ? 'sysDot'
              : undefined
        slide.addShape(shape as PptxGenJS.SHAPE_NAME, {
          ...pos,
          ...(shape === 'roundRect' && obj.radius
            ? { rectRadius: Math.min(0.5, obj.radius / 100) }
            : {}),
          fill: {
            color: cleanHex(obj.fill, palette.accent),
            transparency:
              obj.fill === 'transparent' || !obj.fill
                ? 100
                : obj.fillOpacity !== undefined
                  ? Math.max(0, Math.min(100, 100 - obj.fillOpacity))
                  : transparency
          },
          line: {
            color: cleanHex(obj.border, palette.accent),
            width: obj.strokeWidth ?? (shape === 'line' ? 1.5 : 1),
            transparency: obj.border ? 0 : 100,
            ...(dashType ? { dashType } : {}),
            ...(shape === 'line' && obj.arrowStart ? { beginArrowType: 'triangle' } : {}),
            ...(shape === 'line' && obj.arrowEnd ? { endArrowType: 'triangle' } : {})
          },
          shadow: obj.shadow ? { type: 'outer', blur: 5, offset: 2, opacity: 0.2 } : undefined
        })
      }
      const margin: PptxGenJS.Margin = obj.padding
        ? [obj.padding[0], obj.padding[1], obj.padding[2], obj.padding[3]]
        : 0.03
      const valign = obj.valign || 'middle'
      if (obj.paragraphs?.length) {
        const textRuns: PptxGenJS.TextProps[] = []
        for (const p of obj.paragraphs) {
          const runs = p.runs.filter((r) => !r.icon)
          if (!runs.length) continue
          runs.forEach((r, ri) => {
            textRuns.push({
              text: r.text,
              options: {
                fontFace: r.font || obj.font || fontFace,
                fontSize: r.size || obj.size || 18,
                bold: r.bold || (r.weight ?? 400) >= 600,
                italic: r.italic,
                underline: r.underline ? { style: 'sng' } : undefined,
                color: cleanHex(r.color, cleanHex(obj.color, bodyColor)),
                align: p.align || obj.align || 'left',
                ...(p.spaceBefore ? { paraSpaceBefore: p.spaceBefore } : {}),
                ...(p.spaceAfter ? { paraSpaceAfter: p.spaceAfter } : {}),
                ...(ri === runs.length - 1 ? { breakLine: true } : {})
              }
            })
          })
        }
        if (textRuns.length) {
          // Avoid trailing extra blank line
          const last = textRuns[textRuns.length - 1]
          if (last.options) delete last.options.breakLine
          slide.addText(textRuns, { ...pos, margin, valign, transparency })
        }
      } else if (obj.text) {
        slide.addText(obj.text, {
          ...pos,
          margin,
          align: obj.align || 'left',
          valign,
          color: cleanHex(obj.color, bodyColor),
          fontFace: obj.font || fontFace,
          fontSize: obj.size || 18,
          bold: obj.bold || (obj.weight ?? 400) >= 600,
          italic: obj.italic,
          underline: obj.underline ? { style: 'sng' } : undefined,
          transparency
        })
      }
    }
    if (master.logo?.startsWith('data:image/'))
      slide.addImage({
        data: master.logo,
        x: width * 0.87,
        y: height * 0.03,
        w: width * 0.1,
        h: height * 0.08
      })
    if (deck.footerText?.trim()) {
      slide.addText(deck.footerText.trim(), {
        x: 0.7,
        y: height * 0.93,
        w: 10.5,
        h: 0.35,
        fontSize: 10,
        align: 'left',
        color: palette.muted,
        fontFace: 'Segoe UI'
      })
    }

    if (showSlideNumbers) {
      slide.addText(`${idx + 1}`, {
        x: width * 0.91,
        y: height * 0.93,
        w: 0.6,
        h: 0.35,
        fontSize: 10,
        align: 'right',
        color: palette.muted,
        fontFace: 'Segoe UI'
      })
    }

    if (item.notes?.trim()) {
      slide.addNotes(item.notes.trim())
    }
  }

  const out = await pres.write({ outputType: 'nodebuffer' })
  const bytes = Buffer.isBuffer(out) ? out : Buffer.from(out as ArrayBuffer)
  if (
    !media.pending &&
    !deck.transition &&
    !slides.some((s) => s.motion || s.gradient || s.advance)
  )
    return bytes
  // PptxGenJS does not expose slide transitions or gradient backgrounds.
  const zip = await JSZip.loadAsync(bytes)
  for (const [idx, s] of slides.entries()) {
    const path = 'ppt/slides/slide' + (idx + 1) + '.xml'
    let xml = await zip.file(path)!.async('string')
    if (s.gradient && !s.backdrop) {
      const end = cleanHex(s.gradient, 'FFFFFF')
      xml = xml.replace(
        /<p:bgPr><a:solidFill><a:srgbClr val="([a-f0-9]{6})"\/><\/a:solidFill><\/p:bgPr>/i,
        '<p:bgPr><a:gradFill><a:gsLst><a:gs pos="0"><a:srgbClr val="$1"/></a:gs><a:gs pos="100000"><a:srgbClr val="' +
          end +
          '"/></a:gs></a:gsLst><a:lin ang="2100000" scaled="1"/></a:gradFill></p:bgPr>'
      )
    }
    const effect = s.motion ?? deck.transition
    const tag =
      effect === 'slide' || effect === 'fly'
        ? '<p:push dir="l"/>'
        : effect === 'wipe'
          ? '<p:wipe dir="r"/>'
          : effect === 'zoom'
            ? '<p:zoom dir="in"/>'
            : effect && effect !== 'none'
              ? '<p:fade/>'
              : ''
    const timing =
      s.advance && Number.isFinite(s.advance) ? ' advTm="' + Math.round(s.advance * 1000) + '"' : ''
    const speed = (s.speed || 0.55) < 0.5 ? 'fast' : (s.speed || 0.55) > 1 ? 'slow' : 'med'
    if (tag || timing)
      xml = xml.replace(
        '</p:sld>',
        '<p:transition spd="' + speed + '"' + timing + '>' + tag + '</p:transition></p:sld>'
      )
    zip.file(path, xml)
  }
  if (media.pending) await media.attach(zip, root)
  return zip
}

export async function buildPptxBuffer(rawBody: string, fallbackTitle: string): Promise<Buffer> {
  const output = await preparePptx(rawBody, fallbackTitle, (await getVaultConfig()).vaultPath)
  return Buffer.isBuffer(output)
    ? output
    : output.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
}

async function writePresentation(
  root: string,
  path: string,
  body: string,
  title: string
): Promise<void> {
  const output = await preparePptx(body, title, root)
  await replaceFile(path, async (temporary) => {
    if (Buffer.isBuffer(output)) return writeFile(temporary, output)
    await pipeline(
      output.generateNodeStream({ streamFiles: true, compression: 'DEFLATE' }),
      createWriteStream(temporary)
    )
  })
}

async function syncNoteFilesToDisk(
  vaultPath: string,
  notes: VaultNoteRecord[],
  folders: VaultFolderRecord[],
  previousFiles: ReadonlySet<string>,
  previousMeta: ReadonlyMap<string, ExportedFileMeta>,
  createdFiles: string[],
  createdFolders: string[]
): Promise<{ exportedFiles: string[]; exportedMeta: ExportedFileMeta[] }> {
  const foldersById = new Map(folders.map((folder) => [folder.id, folder]))
  const usedPaths = new Set<string>()
  const nextFiles: string[] = []
  const nextMeta: ExportedFileMeta[] = []

  for (const note of notes) {
    const isDocx = !!note.fileName?.toLowerCase().endsWith('.docx')
    // Keep external non-Word files in place instead of writing duplicate copies into the vault folder.
    if (note.externalPath && !isDocx) {
      nextFiles.push('')
      nextMeta.push({ path: '', updatedAt: note.updatedAt })
      continue
    }
    const dirSegments = note.trashed ? ['.trash'] : getFolderSegments(note.folder, foldersById)
    const isMd = !!note.fileName?.toLowerCase().endsWith('.md')
    const isPptx = !!note.fileName?.toLowerCase().endsWith('.pptx')
    const isXlsx = !!note.fileName?.toLowerCase().endsWith('.xlsx')
    const isExcalidraw = !!note.fileName?.toLowerCase().endsWith('.excalidraw')
    const isArchFlow = !!note.fileName?.toLowerCase().endsWith('.archflow')
    const plainExtMatch = /\.(json|yaml|yml|sql|csv|env)$/i.exec(
      note.fileName ?? ''
    )
    const rawBase = note.fileName
      ? note.fileName.replace(
          /\.(?:md|mdx|pptx|xlsx|docx|excalidraw|archflow|json|yaml|yml|sql|csv|env)$/i,
          ''
        )
      : note.title || 'Untitled'
    const ext = isArchFlow
      ? '.archflow'
      : isExcalidraw
        ? '.excalidraw'
        : isPptx
          ? '.pptx'
          : isXlsx
            ? '.xlsx'
            : isDocx
              ? '.docx'
              : plainExtMatch
                ? `.${plainExtMatch[1].toLowerCase()}`
                : isMd
                  ? '.md'
                  : note.fileName
                    ? '.mdx'
                    : '.md'
    const safeBase = sanitizeSegment(rawBase, 'Untitled')

    let candidateRel = join(...dirSegments, `${safeBase}${ext}`)
    let suffix = 2
    while (usedPaths.has(candidateRel.toLowerCase())) {
      candidateRel = join(...dirSegments, `${safeBase} (${suffix++})${ext}`)
    }
    usedPaths.add(candidateRel.toLowerCase())
    nextFiles.push(candidateRel)
    nextMeta.push({ path: candidateRel, updatedAt: note.updatedAt })

    const fullPath = await vaultFilePath(vaultPath, candidateRel)
    const prev = previousMeta.get(note.id)
    const fileExists = existsSync(fullPath)
    if (fileExists && !previousFiles.has(pathKey(fullPath))) {
      throw new Error(`A file named ${candidateRel} already exists in the vault folder.`)
    }
    if (
      prev &&
      prev.path === candidateRel &&
      typeof note.updatedAt === 'number' &&
      prev.updatedAt === note.updatedAt &&
      fileExists
    ) {
      continue
    }
    await ensureDir(dirname(fullPath), createdFolders)
    const noteTitle = (note.title ?? '').trim()
    const noteBody = note.body ?? ''
    let content: string | Buffer
    if (isPptx) {
      await writePresentation(vaultPath, fullPath, noteBody, safeBase)
      if (!fileExists) createdFiles.push(fullPath)
      continue
    } else if (isXlsx) {
      content = await buildXlsxBuffer(noteBody)
    } else if (isDocx) {
      content = await buildDocxBuffer(noteBody, safeBase)
    } else if (isArchFlow) {
      content =
        noteBody.trim() ||
        JSON.stringify(
          {
            type: 'archflow',
            version: 1,
            projectName: safeBase || 'Untitled Schema',
            schemaType: 'sql',
            nodes: [],
            edges: []
          },
          null,
          2
        )
    } else if (isExcalidraw) {
      content =
        noteBody.trim() ||
        JSON.stringify({
          type: 'excalidraw',
          version: 2,
          source: 'notevault',
          elements: [],
          appState: { viewBackgroundColor: '#ffffff', gridSize: 20 },
          files: {}
        })
    } else {
      content = note.fileName ? noteBody : noteTitle ? `# ${noteTitle}\n\n${noteBody}` : noteBody
    }
    await replaceFile(fullPath, (temporary) => writeFile(temporary, content))
    if (!fileExists) createdFiles.push(fullPath)
  }

  return { exportedFiles: nextFiles, exportedMeta: nextMeta }
}

let vaultWriteQueue: Promise<void> = Promise.resolve()

export async function waitForVaultWrites(): Promise<void> {
  let pending: Promise<void>
  do {
    pending = vaultWriteQueue
    await pending
  } while (pending !== vaultWriteQueue)
}

function enqueueVaultWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = vaultWriteQueue.then(task)
  vaultWriteQueue = run.then(
    () => undefined,
    () => undefined
  )
  return run
}

function pathKey(path: string): string {
  return process.platform === 'win32' ? path.toLowerCase() : path
}

async function saveVaultToPath(
  vaultPath: string,
  vaultName: string,
  notes: VaultNoteRecord[],
  folders: VaultFolderRecord[],
  tags?: string[],
  copyFrom?: string
): Promise<void> {
  if (
    !Array.isArray(notes) ||
    !Array.isArray(folders) ||
    notes.some(
      (note) =>
        !note ||
        typeof note.id !== 'string' ||
        typeof note.title !== 'string' ||
        typeof note.body !== 'string' ||
        (note.fileName !== undefined && typeof note.fileName !== 'string')
    ) ||
    folders.some(
      (folder) => !folder || typeof folder.id !== 'string' || typeof folder.title !== 'string'
    )
  ) {
    throw new Error('The vault contents are invalid.')
  }
  const indexPath = await vaultFilePath(vaultPath, join('.notevault', 'vault.json'), true)
  const cacheKey = pathKey(resolve(vaultPath))
  const indexStat = await stat(indexPath).catch(() => null)
  let cached = vaultMetaCache.get(cacheKey)
  if (
    !cached ||
    !indexStat ||
    cached.mtimeMs !== indexStat.mtimeMs ||
    cached.size !== indexStat.size
  ) {
    const existing = await readStoredVault(vaultPath)
    cached = existing
      ? cacheStoredVaultMeta(vaultPath, existing, indexStat?.mtimeMs ?? 0, indexStat?.size ?? 0)
      : {
          noteIds: [],
          exportedFiles: [],
          exportedMeta: new Map<string, ExportedFileMeta>(),
          mtimeMs: 0,
          size: 0
        }
  }
  const previousFiles = await Promise.all(
    cached.exportedFiles.filter(Boolean).map((file) => vaultFilePath(vaultPath, file))
  )
  const previousMeta = cached.exportedMeta
  const createdFiles: string[] = []
  const createdFolders: string[] = []
  try {
    await ensureDir(dirname(indexPath), createdFolders)
    if (copyFrom) {
      const copied = new Set<string>()
      for (const note of notes) {
        // Include references held only by saved slide versions.
        for (const name of mediaReferences(note.body)) {
          const src = 'nv-media://vault/' + name
          if (copied.has(src) || !note.body.includes(src)) continue
          const dest = await mediaPath(vaultPath, src)
          const source = await mediaPath(copyFrom, src)
          await ensureDir(dirname(dest), createdFolders)
          await replaceFile(dest, (temp) => copyFile(source, temp))
          createdFiles.push(dest)
          copied.add(src)
        }
      }
    }
    const { exportedFiles, exportedMeta } = await syncNoteFilesToDisk(
      vaultPath,
      notes,
      folders,
      new Set(previousFiles.map(pathKey)),
      previousMeta,
      createdFiles,
      createdFolders
    )
    const storedNotes: VaultNoteRecord[] = []
    for (const note of notes) {
      if (note.body.length > 0) {
        const bodyPath = await noteBodyFilePath(vaultPath, note.id)
        const hadBody = existsSync(bodyPath)
        await ensureDir(dirname(bodyPath), createdFolders)
        await replaceFile(bodyPath, (temp) => writeFile(temp, note.body, 'utf-8'))
        if (!hadBody) createdFiles.push(bodyPath)
        storedNotes.push({ ...note, body: '', bodyLength: note.body.length })
      } else if (note.bodyLength) {
        storedNotes.push(note)
      } else {
        storedNotes.push({ ...note, body: '', bodyLength: 0 })
      }
    }
    const payload: StoredVault = {
      version: 1,
      vaultName,
      notes: storedNotes,
      folders,
      tags: tags ?? cached.tags,
      exportedFiles,
      exportedMeta,
      updatedAt: Date.now()
    }
    await replaceFile(indexPath, (temporary) =>
      writeFile(temporary, JSON.stringify(payload), 'utf-8')
    )
    const nextStat = await stat(indexPath).catch(() => null)
    cacheStoredVaultMeta(vaultPath, payload, nextStat?.mtimeMs ?? 0, nextStat?.size ?? 0)
    const nextFiles = new Set(
      exportedFiles.filter(Boolean).map((file) => pathKey(resolve(vaultPath, file)))
    )
    for (const file of previousFiles) {
      if (!nextFiles.has(pathKey(file))) await rm(file, { force: true }).catch(() => undefined)
    }
  } catch (error) {
    vaultMetaCache.delete(cacheKey)
    for (const file of createdFiles) await rm(file, { force: true }).catch(() => undefined)
    for (const directory of createdFolders.sort((a, b) => b.length - a.length)) {
      await rmdir(directory).catch(() => undefined)
    }
    throw error
  }
  // Only a committed removal of an ID is permanent. Moving to Trash keeps the ID.
  releaseSavedImports(vaultPath, notes)
  const retained = new Set(notes.map((note) => note.id))
  const deleted = cached.noteIds.filter((id) => !retained.has(id))
  if (deleted.length) {
    try {
      const { unused } = await inspectMedia(vaultPath, notes)
      await removeUnused(vaultPath, unused)
      const liveBodies = new Set(notes.map((note) => pathKey(bodyFileName(note.id))))
      for (const id of deleted) {
        if (!liveBodies.has(pathKey(bodyFileName(id))))
          await rm(await noteBodyFilePath(vaultPath, id), { force: true })
      }
    } catch (error) {
      // The vault is already committed. A housekeeping failure must never roll it back.
      console.warn('Vault cleanup incomplete', error)
    }
  }
}

export function registerVaultIpc(getMainWindow: () => BrowserWindow | null): void {
  let preview: { root: string; unused: Map<string, number> } | undefined
  ipcMain.handle(
    'vault:storage',
    async (event, request: { vaultPath: string; clean?: boolean }) => {
      const snapshot = await enqueueVaultWrite(async () => {
        const { vaultPath: root } = await getVaultConfig()
        if (event.sender !== getMainWindow()?.webContents || request?.vaultPath !== root)
          throw new Error('Reopen Storage Management for the active vault.')
        const stored = await readStoredVault(root)
        if (!stored) throw new Error('Save the vault before checking storage.')
        const { bodies, unused } = await inspectMedia(root, stored.notes)
        let removed = { count: 0, bytes: 0 }
        if (request.clean === true) {
          if (!preview || preview.root !== root) throw new Error('Refresh storage before cleaning.')
          // A refresh may have found new orphans. Delete only previously reviewed files.
          const reviewed = preview.unused
          preview = undefined
          const candidates = new Map(
            [...unused].filter(([name, size]) => reviewed.get(name) === size)
          )
          removed = await removeUnused(root, candidates)
          for (const name of candidates.keys()) unused.delete(name)
        }
        preview = { root, unused }
        return { root, bodies, unused, removed }
      })
      // Hashing large files should not hold up autosaves.
      return storageReport(snapshot.root, snapshot.bodies, snapshot.unused, snapshot.removed)
    }
  )
  ipcMain.handle(
    'vault:export-backup',
    async (
      event,
      payload: {
        vaultPath: string
        mode: 'full' | 'selected'
        includeTrash?: boolean
        folderIds?: string[]
        noteIds?: string[]
      }
    ) => {
      try {
        const { vaultPath: root, vaultName } = await getVaultConfig()
        if (event.sender !== getMainWindow()?.webContents || payload?.vaultPath !== root) {
          throw new Error('Reopen Storage Management for the active vault.')
        }
        const win = getMainWindow()
        const dateStamp = new Date().toISOString().slice(0, 10)
        const safeName =
          vaultName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'vault'
        const options: Electron.SaveDialogOptions = {
          title: 'Save Vault Backup',
          defaultPath: `${safeName}-backup-${dateStamp}.zip`,
          filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
        }
        const saveResult = win
          ? await dialog.showSaveDialog(win, options)
          : await dialog.showSaveDialog(options)
        if (saveResult.canceled || !saveResult.filePath) {
          return { ok: false, canceled: true }
        }
        const targetPath = saveResult.filePath.toLowerCase().endsWith('.zip')
          ? saveResult.filePath
          : `${saveResult.filePath}.zip`

        const snapshot = await enqueueVaultWrite(async () => {
          const stored = await readStoredVault(root)
          if (!stored) throw new Error('Save the vault before creating a backup.')
          const hydratedNotes = await hydrateVaultNotes(root, stored.notes)
          return {
            vaultName: stored.vaultName || vaultName,
            notes: hydratedNotes,
            folders: stored.folders,
            tags: stored.tags ?? []
          }
        })

        const selected = selectBackupItems({
          notes: snapshot.notes,
          folders: snapshot.folders,
          tags: snapshot.tags,
          mode: payload.mode === 'selected' ? 'selected' : 'full',
          includeTrash: !!payload.includeTrash,
          folderIds: payload.folderIds,
          noteIds: payload.noteIds
        })
        if (selected.notes.length === 0 && selected.folders.length === 0) {
          return { ok: false, error: 'Select at least one file or folder to back up.' }
        }

        const built = await buildBackupZipBuffer({
          vaultPath: root,
          vaultName: snapshot.vaultName,
          notes: selected.notes,
          folders: selected.folders,
          tags: selected.tags,
          mode: payload.mode === 'selected' ? 'selected' : 'full'
        })
        await replaceFile(targetPath, (tmp) => writeFile(tmp, built.buffer))
        return {
          ok: true,
          filePath: targetPath,
          noteCount: built.noteCount,
          folderCount: built.folderCount,
          mediaCount: built.mediaCount,
          sizeBytes: built.buffer.length
        }
      } catch (error) {
        return {
          ok: false,
          error: error instanceof Error ? error.message : 'Could not create backup ZIP.'
        }
      }
    }
  )

  ipcMain.handle('vault:inspect-backup', async (event) => {
    try {
      if (event.sender !== getMainWindow()?.webContents) {
        throw new Error('Unauthorized backup request.')
      }
      const win = getMainWindow()
      const options: Electron.OpenDialogOptions = {
        title: 'Choose NoteVault Backup ZIP',
        properties: ['openFile'],
        filters: [{ name: 'ZIP Archive', extensions: ['zip'] }]
      }
      const openResult = win
        ? await dialog.showOpenDialog(win, options)
        : await dialog.showOpenDialog(options)
      if (openResult.canceled || openResult.filePaths.length === 0) {
        return { ok: false, canceled: true }
      }
      const filePath = openResult.filePaths[0]
      const buf = await readFile(filePath)
      const { manifest, mediaNames } = await readBackupZip(buf)
      return {
        ok: true,
        preview: {
          filePath,
          vaultName: manifest.vaultName,
          createdAt: manifest.createdAt,
          mode: manifest.mode,
          noteCount: manifest.notes.length,
          folderCount: manifest.folders.length,
          tagCount: manifest.tags.length,
          mediaCount: mediaNames.length
        }
      }
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Could not read backup ZIP.'
      }
    }
  })

  ipcMain.handle(
    'vault:restore-backup',
    async (event, payload: { vaultPath: string; filePath: string }) =>
      enqueueVaultWrite(async () => {
        try {
          const config = await getVaultConfig()
          if (
            event.sender !== getMainWindow()?.webContents ||
            !isAbsolute(payload?.vaultPath ?? '') ||
            pathKey(resolve(config.vaultPath)) !== pathKey(resolve(payload.vaultPath))
          ) {
            throw new Error('Reopen Storage Management for the active vault.')
          }
          if (!isAbsolute(payload?.filePath ?? '')) {
            throw new Error('Select a valid backup ZIP file.')
          }
          const buf = await readFile(payload.filePath)
          const { manifest, zip, mediaNames } = await readBackupZip(buf)
          const restoredMedia = await restoreMediaFromZip(config.vaultPath, zip, mediaNames)

          const stored = await readStoredVault(config.vaultPath)
          const existingNotes = stored ? await hydrateVaultNotes(config.vaultPath, stored.notes) : []
          const existingFolders = stored?.folders ?? []
          const existingTags = stored?.tags ?? []
          const vaultName = stored?.vaultName || config.vaultName

          const merged = mergeBackupIntoVault({
            existingNotes,
            existingFolders,
            existingTags,
            backup: manifest
          })
          await saveVaultToPath(
            config.vaultPath,
            vaultName,
            merged.notes,
            merged.folders,
            merged.tags
          )
          return {
            ok: true,
            vaultName,
            vaultPath: config.vaultPath,
            notes: merged.notes,
            folders: merged.folders,
            tags: merged.tags,
            restoredNotes: merged.restoredNotes,
            restoredFolders: merged.restoredFolders,
            restoredMedia
          }
        } catch (error) {
          return {
            ok: false,
            error: error instanceof Error ? error.message : 'Could not restore backup ZIP.'
          }
        }
      })
  )

  ipcMain.handle('vault:get-config', async () => getVaultConfig())

  ipcMain.handle('vault:pick-folder', async () => {
    const config = await getVaultConfig()
    await ensureDir(config.vaultPath).catch(() => undefined)
    const win = getMainWindow()
    const options: Electron.OpenDialogOptions = {
      title: 'Select Vault Folder',
      defaultPath: config.vaultPath,
      properties: ['openDirectory', 'createDirectory']
    }
    const result =
      win && !win.isDestroyed()
        ? await dialog.showOpenDialog(win, options)
        : await dialog.showOpenDialog(options)
    if (result.canceled || !result.filePaths.length) return null
    return result.filePaths[0]
  })

  ipcMain.handle('vault:open-folder', async (event, targetPath?: string) => {
    if (event.sender !== getMainWindow()?.webContents) return 'Invalid folder request.'
    const config = await getVaultConfig()
    const dir = targetPath?.trim() || config.vaultPath
    if (!(await stat(dir).catch(() => null))?.isDirectory()) return 'Choose a folder to open.'
    const real = await realpath(dir).catch(() => null)
    const allowedRoots = [config.vaultPath, ...(config.openedFolders ?? [])]
    const resolvedRoots = await Promise.all(
      allowedRoots.map((root) => realpath(root).catch(() => resolve(root)))
    )
    if (
      !real ||
      !resolvedRoots.some((root) => isSamePath(real, root) || isInsideFolder(real, root))
    ) {
      return 'Choose the active vault or an opened folder.'
    }
    return shell.openPath(real)
  })

  ipcMain.handle('pptx:pick-media', async (event) => {
    const win = getMainWindow()
    if (!win || event.sender !== win.webContents) throw Error('Invalid media request.')
    const { vaultPath } = await getVaultConfig()
    const result = await dialog.showOpenDialog(win, {
      title: 'Insert video or audio',
      properties: ['openFile'],
      filters: [{ name: 'Video and audio', extensions: mediaExtensions }]
    })
    if (result.canceled || !result.filePaths.length) return null
    const clip = await enqueueVaultWrite(async () => {
      const imported = await storeMedia(vaultPath, result.filePaths[0])
      protectImport(vaultPath, imported.src)
      return imported
    })
    if ((await getVaultConfig()).vaultPath !== vaultPath)
      throw Error('Vault changed during import. Please retry.')
    return clip
  })
  ipcMain.handle('pptx:export', async (event, body: string, name: string) => {
    const win = getMainWindow()
    if (!win || event.sender !== win.webContents)
      throw Error('Invalid presentation export request.')
    const { vaultPath } = await getVaultConfig()
    const result = await dialog.showSaveDialog(win, {
      title: 'Export presentation copy',
      defaultPath: sanitizeSegment(name, 'Presentation') + '.pptx',
      filters: [{ name: 'PowerPoint', extensions: ['pptx'] }]
    })
    if (result.canceled || !result.filePath) return
    let deck: { slides?: Array<{ media?: { src?: string; type?: string }; imageUrl?: string }> }
    try {
      deck = JSON.parse(body) as typeof deck
    } catch {
      throw Error('Could not export presentation: invalid deck data.')
    }
    if (!deck || !Array.isArray(deck.slides)) {
      throw Error('Could not export presentation: no slides found.')
    }
    for (const slide of deck.slides) {
      if (
        slide.media &&
        !/^(data:|nv-media:)/.test(slide.media.src ?? '') &&
        slide.media.type !== 'online'
      )
        delete slide.media
      if (!slide.imageUrl?.startsWith('data:image/')) delete slide.imageUrl
    }
    await writePresentation(vaultPath, result.filePath, JSON.stringify(deck), name)
  })
  ipcMain.handle('vault:open-note-file', async (_event, noteId: string) => {
    const config = await getVaultConfig()
    const stored = await readStoredVault(config.vaultPath)
    if (!stored) return ''
    const index = stored.notes.findIndex((n) => n.id === noteId)
    const rel = index >= 0 ? stored.exportedFiles?.[index] : undefined
    if (!rel) return shell.openPath(config.vaultPath)
    return shell.openPath(await vaultFilePath(config.vaultPath, rel))
  })

  ipcMain.handle('vault:load', async () => {
    const started = performance.now()
    const config = await getVaultConfig()
    const stored = await readStoredVault(config.vaultPath)
    if (!stored) {
      logPerf('vault:load(empty)', started)
      return {
        exists: false,
        vaultPath: config.vaultPath,
        vaultName: config.vaultName,
        notes: [],
        folders: [],
        tags: []
      }
    }
    const hydratedNotes = await hydrateVaultNotes(config.vaultPath, stored.notes)
    logPerf(`vault:load(${hydratedNotes.length})`, started)
    return {
      exists: true,
      vaultPath: config.vaultPath,
      vaultName: stored.vaultName || config.vaultName,
      notes: hydratedNotes,
      folders: stored.folders,
      tags: Array.isArray(stored.tags) ? stored.tags : []
    }
  })

  const pendingNoteSaves = new Map<
    string,
    { vaultPath: string; note: VaultNoteRecord; folders: VaultFolderRecord[]; vaultName?: string }
  >()

  ipcMain.handle(
    'vault:save-note',
    (
      event,
      payload: {
        vaultPath: string
        note: VaultNoteRecord
        folders: VaultFolderRecord[]
        vaultName?: string
      }
    ) => {
      const validRequest =
        event.sender === getMainWindow()?.webContents &&
        isAbsolute(payload?.vaultPath ?? '') &&
        Boolean(payload?.note?.id)
      if (!validRequest) {
        return Promise.resolve({
          ok: false,
          vaultPath: payload?.vaultPath ?? '',
          error: 'The save request does not identify the active vault.'
        })
      }
      pendingNoteSaves.set(payload.note.id, payload)
      return enqueueVaultWrite(async () => {
        const started = performance.now()
        const noteId = payload.note.id
        const latest = pendingNoteSaves.get(noteId)
        pendingNoteSaves.delete(noteId)
        if (!latest) return { ok: true, vaultPath: payload.vaultPath }
        try {
          const config = await getVaultConfig()
          if (pathKey(resolve(config.vaultPath)) !== pathKey(resolve(latest.vaultPath))) {
            throw new Error('The active vault changed before this save. Reopen the original vault.')
          }
          const stored = await readStoredVault(config.vaultPath)
          if (!stored) {
            throw new Error('Vault index does not exist yet.')
          }
          const bodyPath = await noteBodyFilePath(config.vaultPath, latest.note.id)
          await ensureDir(dirname(bodyPath), [])
          await replaceFile(bodyPath, (temp) => writeFile(temp, latest.note.body, 'utf-8'))

          const nextNotes = stored.notes.map((existingNote) =>
            existingNote.id === latest.note.id
              ? { ...latest.note, body: '', bodyLength: latest.note.body.length }
              : existingNote
          )
          if (!nextNotes.some((n) => n.id === latest.note.id)) {
            nextNotes.unshift({ ...latest.note, body: '', bodyLength: latest.note.body.length })
          }
          const hydratedForExport = await Promise.all(
            nextNotes.map(async (n) =>
              n.id === latest.note.id
                ? latest.note
                : !n.body && n.bodyLength
                  ? { ...n, body: await resolveNoteBody(config.vaultPath, n) }
                  : n
            )
          )
          const indexPath = await vaultFilePath(
            config.vaultPath,
            join('.notevault', 'vault.json'),
            true
          )
          const prevFiles = await Promise.all(
            (stored.exportedFiles ?? []).filter(Boolean).map((file) => vaultFilePath(config.vaultPath, file))
          )
          const prevMeta = buildExportedMetaMap(stored.notes, stored.exportedMeta)
          const createdFiles: string[] = []
          const createdFolders: string[] = []
          const { exportedFiles, exportedMeta } = await syncNoteFilesToDisk(
            config.vaultPath,
            hydratedForExport,
            latest.folders,
            new Set(prevFiles.map(pathKey)),
            prevMeta,
            createdFiles,
            createdFolders
          )
          const nextPayload: StoredVault = {
            version: 1,
            vaultName: latest.vaultName?.trim() || stored.vaultName || config.vaultName,
            notes: nextNotes,
            folders: latest.folders,
            tags: stored.tags,
            exportedFiles,
            exportedMeta,
            updatedAt: Date.now()
          }
          await replaceFile(indexPath, (temp) =>
            writeFile(temp, JSON.stringify(nextPayload), 'utf-8')
          )
          const nextStat = await stat(indexPath).catch(() => null)
          cacheStoredVaultMeta(
            config.vaultPath,
            nextPayload,
            nextStat?.mtimeMs ?? 0,
            nextStat?.size ?? 0
          )
          const nextFiles = new Set(
            exportedFiles.filter(Boolean).map((file) => pathKey(resolve(config.vaultPath, file)))
          )
          for (const file of prevFiles) {
            if (!nextFiles.has(pathKey(file))) await rm(file, { force: true }).catch(() => undefined)
          }
          releaseSavedImports(config.vaultPath, [latest.note])
          logPerf('vault:save-note', started)
          return { ok: true, vaultPath: config.vaultPath }
        } catch (error) {
          return {
            ok: false,
            vaultPath: latest?.vaultPath ?? '',
            error: error instanceof Error ? error.message : 'Failed to save note'
          }
        }
      })
    }
  )

  ipcMain.handle(
    'vault:save',
    (
      event,
      payload: {
        vaultPath: string
        notes: VaultNoteRecord[]
        folders: VaultFolderRecord[]
        tags?: string[]
        vaultName?: string
      }
    ) =>
      enqueueVaultWrite(async () => {
        try {
          if (
            event.sender !== getMainWindow()?.webContents ||
            !isAbsolute(payload?.vaultPath ?? '')
          ) {
            throw new Error('The save request does not identify the active vault.')
          }
          const config = await getVaultConfig()
          if (pathKey(resolve(config.vaultPath)) !== pathKey(resolve(payload.vaultPath))) {
            throw new Error('The active vault changed before this save. Reopen the original vault.')
          }
          const vaultName = payload.vaultName?.trim() || config.vaultName
          await saveVaultToPath(
            config.vaultPath,
            vaultName,
            payload.notes,
            payload.folders,
            payload.tags
          )
          return { ok: true, vaultPath: config.vaultPath }
        } catch (error) {
          return {
            ok: false,
            vaultPath: payload?.vaultPath ?? '',
            error: error instanceof Error ? error.message : 'Failed to save vault'
          }
        }
      })
  )

  ipcMain.handle(
    'vault:change-location',
    (
      event,
      payload: {
        currentPath: string
        nextPath: string
        vaultName: string
        notes: VaultNoteRecord[]
        folders: VaultFolderRecord[]
        tags?: string[]
      }
    ) =>
      enqueueVaultWrite(async () => {
        try {
          if (
            event.sender !== getMainWindow()?.webContents ||
            typeof payload?.nextPath !== 'string'
          ) {
            throw new Error('Invalid vault change request.')
          }
          const current = await getVaultConfig()
          if (
            payload.currentPath &&
            pathKey(resolve(current.vaultPath)) !== pathKey(resolve(payload.currentPath))
          ) {
            throw new Error('The active vault changed. Reopen Settings and try again.')
          }
          if (!isAbsolute(payload.nextPath.trim()))
            throw new Error('Choose an absolute vault folder path.')
          const targetPath = resolve(payload.nextPath.trim())
          await ensureDir(targetPath)
          const sameVault =
            pathKey(canonicalPath(current.vaultPath)) === pathKey(canonicalPath(targetPath))
          const existing = await readStoredVault(targetPath)
          const config: VaultConfig = {
            vaultPath: targetPath,
            vaultName:
              (!sameVault && existing?.vaultName) || payload.vaultName.trim() || DEFAULT_VAULT_NAME
          }
          if (existing && !sameVault) {
            const hydratedNotes = await hydrateVaultNotes(targetPath, existing.notes)
            await writeVaultConfig(config)
            return {
              ok: true,
              ...config,
              notes: hydratedNotes,
              folders: existing.folders,
              tags: Array.isArray(existing.tags) ? existing.tags : [],
              loadedExisting: true
            }
          }
          if (!sameVault && (await readdir(targetPath)).length) {
            throw new Error('Choose an empty folder or an existing NoteVault vault.')
          }
          await saveVaultToPath(
            config.vaultPath,
            config.vaultName,
            payload.notes,
            payload.folders,
            payload.tags,
            sameVault ? undefined : current.vaultPath
          )
          await writeVaultConfig(config)
          return {
            ok: true,
            vaultPath: config.vaultPath,
            vaultName: config.vaultName,
            notes: payload.notes,
            folders: payload.folders,
            tags: payload.tags ?? [],
            loadedExisting: false
          }
        } catch (error) {
          return {
            ok: false,
            vaultPath: payload?.nextPath ?? '',
            vaultName: payload?.vaultName ?? DEFAULT_VAULT_NAME,
            notes: payload?.notes ?? [],
            folders: payload?.folders ?? [],
            tags: payload?.tags ?? [],
            loadedExisting: false,
            error: error instanceof Error ? error.message : 'Failed to save vault location'
          }
        }
      })
  )

  ipcMain.handle('xlsx:import-file', async (_event, options?: { streaming?: boolean }) => {
    const win = getMainWindow()
    const dialogOpts: Electron.OpenDialogOptions = {
      title: 'Import Excel Workbook (.xlsx)',
      filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }],
      properties: ['openFile']
    }
    const res =
      win && !win.isDestroyed()
        ? await dialog.showOpenDialog(win, dialogOpts)
        : await dialog.showOpenDialog(dialogOpts)
    if (res.canceled || !res.filePaths.length) return { canceled: true }
    try {
      const filePath = res.filePaths[0]
      const json = options?.streaming
        ? await importXlsxStreaming(filePath)
        : await importXlsxFromBuffer(await readFile(filePath))
      return { canceled: false, ok: true, json, filePath }
    } catch (error) {
      return {
        canceled: false,
        ok: false,
        error: error instanceof Error ? error.message : 'Failed to import .xlsx'
      }
    }
  })

  ipcMain.handle(
    'xlsx:export-file',
    async (_event, payload: { rawBody: string; defaultName?: string; streaming?: boolean }) => {
      const win = getMainWindow()
      const dialogOpts: Electron.SaveDialogOptions = {
        title: 'Export Excel Workbook (.xlsx)',
        defaultPath: payload.defaultName || 'workbook.xlsx',
        filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }]
      }
      const res =
        win && !win.isDestroyed()
          ? await dialog.showSaveDialog(win, dialogOpts)
          : await dialog.showSaveDialog(dialogOpts)
      if (res.canceled || !res.filePath) return { canceled: true }
      try {
        if (payload.streaming) {
          await exportXlsxStreaming(payload.rawBody, res.filePath)
        } else {
          const buffer = await buildXlsxBuffer(payload.rawBody)
          await writeFile(res.filePath, buffer)
        }
        return { canceled: false, ok: true, filePath: res.filePath }
      } catch (error) {
        return {
          canceled: false,
          ok: false,
          error: error instanceof Error ? error.message : 'Failed to export .xlsx'
        }
      }
    }
  )

  ipcMain.handle('xlsx:import-csv', async () => {
    const win = getMainWindow()
    const dialogOpts: Electron.OpenDialogOptions = {
      title: 'Import CSV File (.csv)',
      filters: [{ name: 'CSV Files', extensions: ['csv'] }],
      properties: ['openFile']
    }
    const res =
      win && !win.isDestroyed()
        ? await dialog.showOpenDialog(win, dialogOpts)
        : await dialog.showOpenDialog(dialogOpts)
    if (res.canceled || !res.filePaths.length) return { canceled: true }
    try {
      const json = await importCsvToWorkbookJson(res.filePaths[0])
      return { canceled: false, ok: true, json, filePath: res.filePaths[0] }
    } catch (error) {
      return {
        canceled: false,
        ok: false,
        error: error instanceof Error ? error.message : 'Failed to import .csv'
      }
    }
  })

  ipcMain.handle(
    'xlsx:export-csv',
    async (_event, payload: { rawBody: string; sheetIndex?: number; defaultName?: string }) => {
      const win = getMainWindow()
      const dialogOpts: Electron.SaveDialogOptions = {
        title: 'Export CSV File (.csv)',
        defaultPath: payload.defaultName || 'sheet.csv',
        filters: [{ name: 'CSV Files', extensions: ['csv'] }]
      }
      const res =
        win && !win.isDestroyed()
          ? await dialog.showSaveDialog(win, dialogOpts)
          : await dialog.showSaveDialog(dialogOpts)
      if (res.canceled || !res.filePath) return { canceled: true }
      try {
        await exportCsvFromWorkbook(payload.rawBody, res.filePath, payload.sheetIndex ?? 0)
        return { canceled: false, ok: true, filePath: res.filePath }
      } catch (error) {
        return {
          canceled: false,
          ok: false,
          error: error instanceof Error ? error.message : 'Failed to export .csv'
        }
      }
    }
  )

  ipcMain.handle('xlsx:import-buffer', async (_event, bytes: Uint8Array) => {
    try {
      const json = await importXlsxFromBuffer(Buffer.from(bytes))
      return { ok: true, json }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Failed to parse .xlsx' }
    }
  })

  ipcMain.handle('sql:execute', async (_event, query: string) => {
    return executeSqlQuery(query)
  })

  ipcMain.handle('docx:import-file', async () => {
    const win = getMainWindow()
    const dialogOpts: Electron.OpenDialogOptions = {
      title: 'Import Word Document (.docx)',
      filters: [{ name: 'Word Document', extensions: ['docx'] }],
      properties: ['openFile']
    }
    const res =
      win && !win.isDestroyed()
        ? await dialog.showOpenDialog(win, dialogOpts)
        : await dialog.showOpenDialog(dialogOpts)
    if (res.canceled || !res.filePaths.length) return { canceled: true }
    try {
      const json = await importDocxFromBuffer(await readFile(res.filePaths[0]))
      return { canceled: false, ok: true, json, filePath: res.filePaths[0] }
    } catch (error) {
      return {
        canceled: false,
        ok: false,
        error: error instanceof Error ? error.message : 'Failed to import .docx'
      }
    }
  })

  ipcMain.handle(
    'docx:export-file',
    async (_event, payload: { rawBody: string; defaultName?: string; sourcePath?: string }) => {
      const win = getMainWindow()
      const dialogOpts: Electron.SaveDialogOptions = {
        title: 'Export Word Document (.docx)',
        defaultPath: payload.defaultName || 'document.docx',
        filters: [{ name: 'Word Document', extensions: ['docx'] }]
      }
      const res =
        win && !win.isDestroyed()
          ? await dialog.showSaveDialog(win, dialogOpts)
          : await dialog.showSaveDialog(dialogOpts)
      if (res.canceled || !res.filePath) return { canceled: true }
      try {
        const { sourcePath } = payload
        const destinationPath = res.filePath
        if (sourcePath) {
          const [source, destination] = await Promise.all([
            realpath(sourcePath).catch(() => resolve(sourcePath)),
            realpath(destinationPath).catch(() => resolve(destinationPath))
          ])
          if (pathKey(source) === pathKey(destination)) {
            throw new Error('Choose a different file name or use Replace original.')
          }
        }
        const buffer = await buildDocxBuffer(payload.rawBody, payload.defaultName || 'Document')
        await replaceFile(destinationPath, (temporary) => writeFile(temporary, buffer))
        return { canceled: false, ok: true, filePath: res.filePath }
      } catch (error) {
        return {
          canceled: false,
          ok: false,
          error: error instanceof Error ? error.message : 'Failed to export .docx'
        }
      }
    }
  )

  ipcMain.handle(
    'docx:export-pdf',
    async (_event, payload: { defaultName?: string }) => {
      const win = getMainWindow()
      if (!win || win.isDestroyed()) return { canceled: false, ok: false, error: 'No active window' }
      const res = await dialog.showSaveDialog(win, {
        title: 'Export PDF (.pdf)',
        defaultPath: (payload.defaultName || 'document').replace(/\.docx$/i, '') + '.pdf',
        filters: [{ name: 'PDF Document', extensions: ['pdf'] }]
      })
      if (res.canceled || !res.filePath) return { canceled: true }
      try {
        const pdfBuffer = await win.webContents.printToPDF({ printBackground: true })
        await replaceFile(res.filePath, (temporary) => writeFile(temporary, pdfBuffer))
        return { canceled: false, ok: true, filePath: res.filePath }
      } catch (error) {
        return {
          canceled: false,
          ok: false,
          error: error instanceof Error ? error.message : 'Failed to export PDF'
        }
      }
    }
  )

  ipcMain.handle('spellcheck:get-state', () => {
    const win = getMainWindow()
    if (!win || win.isDestroyed()) {
      return { enabled: true, languages: [], availableLanguages: [] }
    }
    const ses = win.webContents.session
    return {
      enabled: ses.isSpellCheckerEnabled(),
      languages: ses.getSpellCheckerLanguages(),
      availableLanguages: ses.availableSpellCheckerLanguages
    }
  })

  ipcMain.handle('spellcheck:set-enabled', (_event, enabled: boolean) => {
    const win = getMainWindow()
    if (win && !win.isDestroyed()) win.webContents.session.setSpellCheckerEnabled(Boolean(enabled))
    return true
  })

  ipcMain.handle('spellcheck:set-languages', (_event, languages: string[]) => {
    const win = getMainWindow()
    if (win && !win.isDestroyed() && Array.isArray(languages)) {
      win.webContents.session.setSpellCheckerLanguages(
        languages.filter((l): l is string => typeof l === 'string' && !!l.trim())
      )
    }
    return true
  })

  ipcMain.handle('spellcheck:add-word', (_event, word: string) => {
    const win = getMainWindow()
    const clean = typeof word === 'string' ? word.trim() : ''
    if (win && !win.isDestroyed() && clean) {
      return win.webContents.session.addWordToSpellCheckerDictionary(clean)
    }
    return false
  })
}
