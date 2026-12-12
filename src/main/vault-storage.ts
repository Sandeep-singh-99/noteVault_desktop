import { app, dialog, ipcMain, shell, type BrowserWindow } from 'electron'
import { existsSync, realpathSync } from 'fs'
import { mkdir, readFile, rm, stat, writeFile } from 'fs/promises'
import { dirname, join, normalize, resolve } from 'path'
import PptxGenJS from 'pptxgenjs'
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

async function ensureDir(dirPath: string): Promise<void> {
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

async function readJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, 'utf-8')
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export async function getVaultConfig(): Promise<VaultConfig> {
  const saved = await readJsonFile<Partial<VaultConfig>>(getConfigFilePath())
  let vaultPath =
    typeof saved?.vaultPath === 'string' && saved.vaultPath.trim()
      ? normalize(saved.vaultPath.trim())
      : ''
  if (!vaultPath || !(await canEnsureDir(vaultPath))) {
    vaultPath = await resolveDefaultVaultPath()
  }
  const vaultName =
    typeof saved?.vaultName === 'string' && saved.vaultName.trim()
      ? saved.vaultName.trim()
      : DEFAULT_VAULT_NAME
  return { vaultPath, vaultName }
}

async function writeVaultConfig(config: VaultConfig): Promise<VaultConfig> {
  const targetPath = normalize(config.vaultPath.trim()) || (await resolveDefaultVaultPath())
  await ensureDir(targetPath)
  const normalized: VaultConfig = {
    vaultPath: targetPath,
    vaultName: config.vaultName.trim() || DEFAULT_VAULT_NAME
  }
  await ensureDir(dirname(getConfigFilePath()))
  await writeFile(getConfigFilePath(), JSON.stringify(normalized, null, 2), 'utf-8')
  return normalized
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
    const candidate = canonicalPath(join(config.vaultPath, rel))
    if (isWin ? candidate.toLowerCase() === target.toLowerCase() : candidate === target) {
      return note.id
    }
  }
  return null
}

async function readStoredVault(vaultPath: string): Promise<StoredVault | null> {
  const data = await readJsonFile<StoredVault>(join(vaultPath, '.notevault', 'vault.json'))
  if (!data || !Array.isArray(data.notes) || !Array.isArray(data.folders)) return null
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
  previousFiles: string[],
  previousMeta: ExportedFileMeta[]
): Promise<{ exportedFiles: string[]; exportedMeta: ExportedFileMeta[] }> {
  const foldersById = new Map(folders.map((folder) => [folder.id, folder]))
  const prevMetaByNoteId = new Map<string, ExportedFileMeta>()
  // Match by note index only when note count aligns; otherwise fall back to full sync
  const canSkipUnchanged = previousMeta.length === notes.length
  if (canSkipUnchanged) {
    notes.forEach((note, idx) => {
      if (previousMeta[idx]) prevMetaByNoteId.set(note.id, previousMeta[idx])
    })
  }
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

    const fullPath = join(vaultPath, candidateRel)
    const prev = prevMetaByNoteId.get(note.id)
    if (
      canSkipUnchanged &&
      prev &&
      prev.path === candidateRel &&
      typeof note.updatedAt === 'number' &&
      prev.updatedAt === note.updatedAt &&
      existsSync(fullPath)
    ) {
      continue
    }
    await ensureDir(dirname(fullPath))
    const noteTitle = (note.title ?? '').trim()
    const noteBody = note.body ?? ''
    if (isPptx) {
      const buffer = await buildPptxBuffer(noteBody, safeBase)
      await writeFile(fullPath, buffer)
    } else if (isXlsx) {
      const buffer = await buildXlsxBuffer(noteBody)
      await writeFile(fullPath, buffer)
    } else if (isDocx) {
      const buffer = await buildDocxBuffer(noteBody, safeBase)
      await writeFile(fullPath, buffer)
    } else if (isExcalidraw) {
      const content =
        noteBody.trim() ||
        JSON.stringify({
          type: 'excalidraw',
          version: 2,
          source: 'notevault',
          elements: [],
          appState: { viewBackgroundColor: '#ffffff', gridSize: 20 },
          files: {}
        })
      await writeFile(fullPath, content, 'utf-8')
    } else {
      const content = note.fileName
        ? noteBody
        : noteTitle
          ? `# ${noteTitle}\n\n${noteBody}`
          : noteBody
      await writeFile(fullPath, content, 'utf-8')
    }
  }

  for (const prevRel of previousFiles) {
    if (!usedPaths.has(prevRel.toLowerCase())) {
      await rm(join(vaultPath, prevRel), { force: true }).catch(() => undefined)
    }
  }

  return { exportedFiles: nextFiles, exportedMeta: nextMeta }
}

let vaultWriteQueue: Promise<void> = Promise.resolve()

function enqueueVaultWrite(task: () => Promise<void>): Promise<void> {
  const run = vaultWriteQueue.then(task, task)
  vaultWriteQueue = run.catch(() => undefined)
  return run
}

async function saveVaultToPath(
  vaultPath: string,
  vaultName: string,
  notes: VaultNoteRecord[],
  folders: VaultFolderRecord[],
  tags?: string[]
): Promise<void> {
  return enqueueVaultWrite(async () => {
    const existing = await readStoredVault(vaultPath)
    const previousFiles = existing?.exportedFiles ?? []
    const previousMeta = existing?.exportedMeta ?? []
    await ensureDir(join(vaultPath, '.notevault'))
    const { exportedFiles, exportedMeta } = await syncNoteFilesToDisk(
      vaultPath,
      notes,
      folders,
      previousFiles,
      previousMeta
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
    await writeFile(
      join(vaultPath, '.notevault', 'vault.json'),
      JSON.stringify(payload, null, 2),
      'utf-8'
    )
  })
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
    await ensureDir(dir)
    return shell.openPath(dir)
  })

  ipcMain.handle('vault:open-note-file', async (_event, noteId: string) => {
    const config = await getVaultConfig()
    const stored = await readStoredVault(config.vaultPath)
    if (!stored) return ''
    const index = stored.notes.findIndex((n) => n.id === noteId)
    const rel = index >= 0 ? stored.exportedFiles?.[index] : undefined
    if (!rel) return shell.openPath(config.vaultPath)
    return shell.openPath(join(config.vaultPath, rel))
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
    async (
      _event,
      payload: {
        notes: VaultNoteRecord[]
        folders: VaultFolderRecord[]
        tags?: string[]
        vaultName?: string
      }
    ) => {
      try {
        const config = await getVaultConfig()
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
          vaultPath: (await getVaultConfig()).vaultPath,
          error: error instanceof Error ? error.message : 'Failed to save vault'
        }
      }
    }
  )

  ipcMain.handle(
    'vault:change-location',
    async (
      _event,
      payload: {
        nextPath: string
        vaultName: string
        notes: VaultNoteRecord[]
        folders: VaultFolderRecord[]
        tags?: string[]
      }
    ) => {
      try {
        const requestedPath = payload.nextPath.trim()
        const oneDriveDefault = normalize(join(app.getPath('documents'), 'NoteVault'))
        let targetPath = requestedPath || (await resolveDefaultVaultPath())
        if (
          normalize(targetPath).toLowerCase() === oneDriveDefault.toLowerCase() &&
          !(await canEnsureDir(targetPath))
        ) {
          targetPath = await resolveDefaultVaultPath()
        }
        const config = await writeVaultConfig({
          vaultPath: targetPath,
          vaultName: payload.vaultName
        })
        const existing = await readStoredVault(config.vaultPath)
        if (existing) {
          return {
            ok: true,
            vaultPath: config.vaultPath,
            vaultName: payload.vaultName.trim() || existing.vaultName || config.vaultName,
            notes: existing.notes,
            folders: existing.folders,
            tags: Array.isArray(existing.tags) ? existing.tags : [],
            loadedExisting: true
          }
        }
        await saveVaultToPath(
          config.vaultPath,
          config.vaultName,
          payload.notes,
          payload.folders,
          payload.tags
        )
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
          vaultPath: payload.nextPath,
          vaultName: payload.vaultName,
          notes: payload.notes,
          folders: payload.folders,
          tags: payload.tags ?? [],
          loadedExisting: false,
          error: error instanceof Error ? error.message : 'Failed to save vault location'
        }
      }
    }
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
    async (_event, payload: { rawBody: string; defaultName?: string }) => {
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
        const buffer = await buildDocxBuffer(payload.rawBody, payload.defaultName || 'Document')
        await writeFile(res.filePath, buffer)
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
