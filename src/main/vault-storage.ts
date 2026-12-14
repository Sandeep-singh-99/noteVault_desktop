import { app, dialog, ipcMain, shell, type BrowserWindow } from 'electron'
import { existsSync, realpathSync } from 'fs'
import { lstat, mkdir, readdir, readFile, realpath, rm, rmdir, stat, writeFile } from 'fs/promises'
import { dirname, isAbsolute, join, normalize, relative, resolve, sep } from 'path'
import PptxGenJS from 'pptxgenjs'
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

export interface VaultNoteRecord {
  id: string
  title: string
  fileName?: string
  body: string
  folder: string | null
  tags: string[]
  updatedAt: number
  favorite?: boolean
  trashed?: boolean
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
  return { vaultPath, vaultName }
}

async function writeVaultConfig(config: VaultConfig): Promise<void> {
  const path = getConfigFilePath()
  await ensureDir(dirname(path))
  await replaceFile(path, (temporary) =>
    writeFile(temporary, JSON.stringify(config, null, 2), 'utf-8')
  )
}

function canonicalPath(p: string): string {
  try {
    return normalize(realpathSync(p))
  } catch {
    return normalize(resolve(p))
  }
}

async function vaultFilePath(root: string, file: string, internal = false): Promise<string> {
  const fullPath = resolve(root, file)
  const relativePath = relative(root, fullPath)
  const parts = relativePath.split(sep)
  if (
    isAbsolute(file) ||
    isAbsolute(relativePath) ||
    !parts[0] ||
    parts[0] === '..' ||
    (process.platform === 'win32' && relativePath.includes(':')) ||
    (!internal && parts[0].toLowerCase() === '.notevault')
  ) {
    throw new Error('A vault file path is outside its allowed location.')
  }
  let current = root
  for (const part of parts) {
    current = join(current, part)
    try {
      if ((await lstat(current)).isSymbolicLink())
        throw new Error('Vault files cannot use symbolic links.')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') break
      throw error
    }
  }
  return fullPath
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

export async function buildPptxBuffer(rawBody: string, fallbackTitle: string): Promise<Buffer> {
  const pres = new PptxGenJS()
  pres.layout = 'LAYOUT_16x9'
  pres.title = fallbackTitle

  let deck: {
    theme?: string
    showSlideNumbers?: boolean
    footerText?: string
    slides?: Array<{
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

  const defaultPalette = pptxThemes[deck.theme ?? 'light'] ?? pptxThemes.light
  const showSlideNumbers = deck.showSlideNumbers ?? true
  const slides =
    Array.isArray(deck.slides) && deck.slides.length > 0
      ? deck.slides
      : [{ layout: 'title', title: fallbackTitle, subtitle: 'Created in NoteVault' }]

  for (let idx = 0; idx < slides.length; idx++) {
    const item = slides[idx]
    const palette = (item.theme && pptxThemes[item.theme]) || defaultPalette
    const slide = pres.addSlide()
    const bgHex = cleanHex(item.bgColor, palette.bg)
    const bodyColor = cleanHex(item.textColor, palette.fg)
    slide.background = { color: bgHex }
    if (item.hidden) slide.hidden = true
    const titleText = (item.title ?? '').trim() || 'Untitled Slide'
    const align = item.align ?? 'left'
    const fontFace = item.fontFamily || 'Segoe UI'
    const bodyFontSize =
      item.fontSizePt ?? (item.fontSize === 'sm' ? 15 : item.fontSize === 'lg' ? 23 : 19)
    const bodyStyleOpts = {
      fontFace,
      fontSize: bodyFontSize,
      bold: Boolean(item.bold),
      italic: Boolean(item.italic),
      underline: item.underline ? ({ style: 'sng' } as const) : undefined
    }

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
      try {
        if (item.media.type === 'online') {
          slide.addMedia({ type: 'online', link: mediaSrc, x: 1.2, y: 1.55, w: 10.9, h: 5.0 })
        } else {
          const mediaType = item.media.type === 'audio' ? 'audio' : 'video'
          if (mediaSrc.startsWith('data:')) {
            const extMatch = mediaSrc.match(/^data:[^/]+\/([a-z0-9]+)/i)
            slide.addMedia({
              type: mediaType,
              data: mediaSrc,
              extn: extMatch?.[1] === 'mpeg' ? 'mp3' : extMatch?.[1],
              x: mediaType === 'audio' ? 4.2 : 1.2,
              y: mediaType === 'audio' ? 3.2 : 1.55,
              w: mediaType === 'audio' ? 4.9 : 10.9,
              h: mediaType === 'audio' ? 1.2 : 5.0
            })
          } else {
            slide.addMedia({
              type: mediaType,
              path: mediaSrc,
              x: mediaType === 'audio' ? 4.2 : 1.2,
              y: mediaType === 'audio' ? 3.2 : 1.55,
              w: mediaType === 'audio' ? 4.9 : 10.9,
              h: mediaType === 'audio' ? 1.2 : 5.0
            })
          }
        }
      } catch {
        // Ignore unsupported media sources during .pptx export.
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

    if (deck.footerText?.trim()) {
      slide.addText(deck.footerText.trim(), {
        x: 0.7,
        y: 6.95,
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
        x: 12.1,
        y: 6.95,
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
  return Buffer.isBuffer(out) ? out : Buffer.from(out as ArrayBuffer)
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
    const dirSegments = note.trashed ? ['.trash'] : getFolderSegments(note.folder, foldersById)
    const isPptx = !!note.fileName?.toLowerCase().endsWith('.pptx')
    const isXlsx = !!note.fileName?.toLowerCase().endsWith('.xlsx')
    const isDocx = !!note.fileName?.toLowerCase().endsWith('.docx')
    const isExcalidraw = !!note.fileName?.toLowerCase().endsWith('.excalidraw')
    const plainExtMatch = /\.(json|yaml|yml|sql|csv)$/i.exec(note.fileName ?? '')
    const rawBase = note.fileName
      ? note.fileName.replace(/\.(?:mdx|pptx|xlsx|docx|excalidraw|json|yaml|yml|sql|csv)$/i, '')
      : note.title || 'Untitled'
    const ext = isExcalidraw
      ? '.excalidraw'
      : isPptx
        ? '.pptx'
        : isXlsx
          ? '.xlsx'
          : isDocx
            ? '.docx'
            : plainExtMatch
              ? `.${plainExtMatch[1].toLowerCase()}`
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
      content = await buildPptxBuffer(noteBody, safeBase)
    } else if (isXlsx) {
      content = await buildXlsxBuffer(noteBody)
    } else if (isDocx) {
      content = await buildDocxBuffer(noteBody, safeBase)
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
  tags?: string[]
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
  const existing = await readStoredVault(vaultPath)
  const previousFiles = await Promise.all(
    (existing?.exportedFiles ?? []).map((file) => vaultFilePath(vaultPath, file))
  )
  const previousMeta = new Map<string, ExportedFileMeta>()
  existing?.notes.forEach((note, index) => {
    const meta = existing.exportedMeta?.[index]
    if (meta) previousMeta.set(note.id, meta)
  })
  const indexPath = await vaultFilePath(vaultPath, join('.notevault', 'vault.json'), true)
  const createdFiles: string[] = []
  const createdFolders: string[] = []
  try {
    await ensureDir(dirname(indexPath), createdFolders)
    const { exportedFiles, exportedMeta } = await syncNoteFilesToDisk(
      vaultPath,
      notes,
      folders,
      new Set(previousFiles.map(pathKey)),
      previousMeta,
      createdFiles,
      createdFolders
    )
    const payload: StoredVault = {
      version: 1,
      vaultName,
      notes,
      folders,
      tags: tags ?? existing?.tags,
      exportedFiles,
      exportedMeta,
      updatedAt: Date.now()
    }
    await replaceFile(indexPath, (temporary) =>
      writeFile(temporary, JSON.stringify(payload), 'utf-8')
    )
    const nextFiles = new Set(exportedFiles.map((file) => pathKey(resolve(vaultPath, file))))
    for (const file of previousFiles) {
      if (!nextFiles.has(pathKey(file))) await rm(file, { force: true }).catch(() => undefined)
    }
  } catch (error) {
    for (const file of createdFiles) await rm(file, { force: true }).catch(() => undefined)
    for (const directory of createdFolders.sort((a, b) => b.length - a.length)) {
      await rmdir(directory).catch(() => undefined)
    }
    throw error
  }
}

export function registerVaultIpc(getMainWindow: () => BrowserWindow | null): void {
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

  ipcMain.handle('vault:open-folder', async (_event, targetPath?: string) => {
    const config = await getVaultConfig()
    const dir = targetPath?.trim() || config.vaultPath
    if (!(await stat(dir)).isDirectory()) return 'Choose a folder to open.'
    return shell.openPath(dir)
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
    const config = await getVaultConfig()
    const stored = await readStoredVault(config.vaultPath)
    if (!stored) {
      return {
        exists: false,
        vaultPath: config.vaultPath,
        vaultName: config.vaultName,
        notes: [],
        folders: [],
        tags: []
      }
    }
    return {
      exists: true,
      vaultPath: config.vaultPath,
      vaultName: stored.vaultName || config.vaultName,
      notes: stored.notes,
      folders: stored.folders,
      tags: Array.isArray(stored.tags) ? stored.tags : []
    }
  })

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
          const config = {
            vaultPath: targetPath,
            vaultName:
              (!sameVault && existing?.vaultName) || payload.vaultName.trim() || DEFAULT_VAULT_NAME
          }
          if (existing && !sameVault) {
            await writeVaultConfig(config)
            return {
              ok: true,
              ...config,
              notes: existing.notes,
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
            payload.tags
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
}
