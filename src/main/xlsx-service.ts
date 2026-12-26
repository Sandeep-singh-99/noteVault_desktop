import ExcelJS from 'exceljs'
import JSZip from 'jszip'
import { DOMParser, XMLSerializer } from '@xmldom/xmldom'
import { createWriteStream } from 'fs'
import { posix } from 'node:path'
import type {
  BorderEdge,
  CellFormat,
  ConditionalFormatting,
  DataValidation,
  PreservedSheetDrawing,
  RichTextRun,
  SheetTable,
  XlsxCell,
  XlsxSheet,
  XlsxWorkbook
} from '../renderer/src/components/xlsx-editor/xlsx-workbook'

function toArgb(hex?: string): string | undefined {
  if (!hex) return undefined
  const clean = hex.replace(/^#/, '').trim()
  if (/^[0-9a-f]{6}$/i.test(clean)) return `FF${clean.toUpperCase()}`
  if (/^[0-9a-f]{8}$/i.test(clean)) return clean.toUpperCase()
  return undefined
}

function fromArgb(argb?: string): string | undefined {
  if (!argb) return undefined
  const clean = argb.replace(/^#/, '').trim()
  if (clean.length === 8) return `#${clean.slice(2).toLowerCase()}`
  if (clean.length === 6) return `#${clean.toLowerCase()}`
  return undefined
}

function colIndexToLetter(index: number): string {
  let n = index
  let label = ''
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label
    n = Math.floor(n / 26) - 1
  }
  return label
}

function parseCellRef(ref: string): { row: number; col: number } | null {
  const match = /^\$?([A-Z]+)\$?(\d+)$/i.exec(ref.trim())
  if (!match) return null
  const letters = match[1].toUpperCase()
  let col = 0
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64)
  }
  const row = Number(match[2]) - 1
  if (row < 0 || col - 1 < 0) return null
  return { row, col: col - 1 }
}

function mapNumFmtToExcel(numFmt?: string): string | undefined {
  if (!numFmt || numFmt === 'general') return undefined
  if (numFmt === 'number') return '#,##0.00'
  if (numFmt === 'currency') return '$#,##0.00'
  if (numFmt === 'percent') return '0.00%'
  if (numFmt === 'date') return 'yyyy-mm-dd'
  if (numFmt === 'time') return 'hh:mm:ss'
  if (numFmt === 'fraction') return '# ?/?'
  if (numFmt === 'scientific') return '0.00E+00'
  if (numFmt === 'text') return '@'
  return numFmt
}

function mapExcelNumFmtToLocal(numFmt?: string): string | undefined {
  if (!numFmt || numFmt === 'General') return undefined
  if (numFmt === '#,##0.00') return 'number'
  if (numFmt === '$#,##0.00') return 'currency'
  if (numFmt === '0.00%') return 'percent'
  if (numFmt === 'yyyy-mm-dd') return 'date'
  if (numFmt === 'hh:mm:ss') return 'time'
  if (numFmt === '# ?/?') return 'fraction'
  if (numFmt === '0.00E+00') return 'scientific'
  if (numFmt === '@') return 'text'
  return numFmt
}

function applyFormatToExcelCell(cell: ExcelJS.Cell, fmt?: CellFormat): void {
  if (!fmt) return
  const font: Partial<ExcelJS.Font> = {
    name: fmt.fontName || 'Segoe UI',
    size: fmt.fontSize || 11
  }
  if (fmt.bold) font.bold = true
  if (fmt.italic) font.italic = true
  if (fmt.underline) font.underline = fmt.underline === 'double' ? 'double' : true
  if (fmt.strike) font.strike = true
  if (fmt.vertAlign) font.vertAlign = fmt.vertAlign
  const colorArgb = toArgb(fmt.color)
  if (colorArgb) font.color = { argb: colorArgb }
  cell.font = font

  if (fmt.align || fmt.vertical || fmt.wrapText || fmt.textRotation !== undefined || fmt.indent) {
    cell.alignment = {
      horizontal: fmt.align,
      vertical: fmt.vertical,
      wrapText: fmt.wrapText,
      textRotation: fmt.textRotation,
      indent: fmt.indent
    }
  }

  if (fmt.fillGradient && fmt.fillGradient.stops.length >= 2) {
    const stops = fmt.fillGradient.stops.map((s) => ({
      position: s.position,
      color: { argb: toArgb(s.color) || 'FFFFFFFF' }
    }))
    if (fmt.fillGradient.type === 'path') {
      cell.fill = {
        type: 'gradient',
        gradient: 'path',
        center: fmt.fillGradient.center ?? { left: 0.5, top: 0.5 },
        stops
      }
    } else {
      cell.fill = {
        type: 'gradient',
        gradient: 'angle',
        degree: fmt.fillGradient.degree ?? 0,
        stops
      }
    }
  } else {
    const fgArgb = toArgb(fmt.bg)
    const pattern = (fmt.fillPattern && fmt.fillPattern !== 'none' ? fmt.fillPattern : 'solid') as ExcelJS.FillPatterns
    if (fgArgb) {
      const bgArgb = toArgb(fmt.fillBgColor)
      cell.fill = {
        type: 'pattern',
        pattern,
        fgColor: { argb: fgArgb },
        ...(bgArgb ? { bgColor: { argb: bgArgb } } : {})
      }
    }
  }

  if (fmt.border) {
    const border: Partial<ExcelJS.Borders> = {}
    const mapEdge = (edge?: BorderEdge): Partial<ExcelJS.Border> | undefined => {
      if (!edge) return undefined
      const argb = toArgb(edge.color)
      return {
        style: edge.style as ExcelJS.BorderStyle,
        ...(argb ? { color: { argb } } : {})
      }
    }
    if (fmt.border.top) border.top = mapEdge(fmt.border.top)
    if (fmt.border.left) border.left = mapEdge(fmt.border.left)
    if (fmt.border.bottom) border.bottom = mapEdge(fmt.border.bottom)
    if (fmt.border.right) border.right = mapEdge(fmt.border.right)
    if (fmt.border.diagonal) {
      border.diagonal = {
        ...mapEdge(fmt.border.diagonal),
        up: fmt.border.diagonal.up,
        down: fmt.border.diagonal.down
      }
    }
    cell.border = border
  }

  const mappedFmt = mapNumFmtToExcel(fmt.numFmt)
  if (mappedFmt) cell.numFmt = mappedFmt

  if (fmt.locked !== undefined || fmt.hiddenFormula !== undefined) {
    cell.protection = {
      locked: fmt.locked ?? true,
      hidden: fmt.hiddenFormula ?? false
    }
  }
}

function applyCellValueToExcel(cell: ExcelJS.Cell, cellInfo: XlsxCell): void {
  const raw = cellInfo.v ?? ''
  if (cellInfo.t === 'null' || (raw === '' && !cellInfo.hyperlink && !cellInfo.richText && !cellInfo.error)) {
    cell.value = null
  } else if (cellInfo.t === 'error' && cellInfo.error) {
    cell.value = { error: cellInfo.error as ExcelJS.CellErrorValue['error'] }
  } else if (cellInfo.t === 'richText' && cellInfo.richText?.length) {
    cell.value = {
      richText: cellInfo.richText.map((run) => ({
        text: run.text,
        font: run.font
          ? {
              name: run.font.name,
              size: run.font.size,
              bold: run.font.bold,
              italic: run.font.italic,
              underline: run.font.underline,
              strike: run.font.strike,
              vertAlign: run.font.vertAlign,
              color: run.font.color ? { argb: toArgb(run.font.color) || 'FF000000' } : undefined
            }
          : undefined
      }))
    }
  } else if (cellInfo.t === 'hyperlink' && cellInfo.hyperlink) {
    cell.value = {
      text: cellInfo.hyperlink.text || cellInfo.hyperlink.hyperlink,
      hyperlink: cellInfo.hyperlink.hyperlink,
      tooltip: cellInfo.hyperlink.tooltip
    }
  } else if (cellInfo.t === 'arrayFormula' && raw.startsWith('=')) {
    cell.value = {
      formula: raw.slice(1),
      shareType: 'array',
      ref: cellInfo.arrayRef || cell.address
    } as unknown as ExcelJS.CellValue
  } else if (cellInfo.t === 'sharedFormula' && cellInfo.sharedFormula) {
    cell.value = {
      sharedFormula: cellInfo.sharedFormula,
      ...(raw.startsWith('=') ? { formula: raw.slice(1) } : {})
    }
  } else if (raw.startsWith('=')) {
    cell.value = { formula: raw.slice(1) }
  } else if (cellInfo.t === 'boolean' || raw === 'TRUE' || raw === 'FALSE') {
    cell.value = raw.toUpperCase() === 'TRUE'
  } else if (cellInfo.t === 'date') {
    const d = new Date(raw)
    cell.value = Number.isNaN(d.getTime()) ? raw : d
  } else if (raw !== '' && !Number.isNaN(Number(raw)) && cellInfo.f?.numFmt !== 'text') {
    cell.value = Number(raw)
  } else {
    cell.value = raw
  }

  if (cellInfo.note) {
    if (typeof cellInfo.note === 'string') {
      cell.note = cellInfo.note
    } else {
      cell.note = {
        texts: [{ text: cellInfo.note.text }],
        ...(cellInfo.note.author ? { margins: undefined } : {})
      }
    }
  }

  if (cellInfo.dataValidation) {
    cell.dataValidation = {
      type: cellInfo.dataValidation.type,
      operator: cellInfo.dataValidation.operator,
      formulae: cellInfo.dataValidation.formulae,
      allowBlank: cellInfo.dataValidation.allowBlank,
      showInputMessage: cellInfo.dataValidation.showInputMessage,
      promptTitle: cellInfo.dataValidation.promptTitle,
      prompt: cellInfo.dataValidation.prompt,
      showErrorMessage: cellInfo.dataValidation.showErrorMessage,
      errorStyle: cellInfo.dataValidation.errorStyle,
      errorTitle: cellInfo.dataValidation.errorTitle,
      error: cellInfo.dataValidation.error
    }
  }
}

function safeParseWorkbook(rawBody: string): Partial<XlsxWorkbook> {
  try {
    return JSON.parse(rawBody) as Partial<XlsxWorkbook>
  } catch {
    return {}
  }
}

export async function buildExcelJSWorkbook(rawBody: string): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook()
  const parsed = safeParseWorkbook(rawBody)

  if (parsed.properties) {
    const p = parsed.properties
    if (p.creator) workbook.creator = p.creator
    if (p.lastModifiedBy) workbook.lastModifiedBy = p.lastModifiedBy
    if (p.created) workbook.created = new Date(p.created)
    if (p.modified) workbook.modified = new Date(p.modified)
    if (p.lastPrinted) workbook.lastPrinted = new Date(p.lastPrinted)
    if (p.title) workbook.title = p.title
    if (p.subject) workbook.subject = p.subject
    if (p.keywords) workbook.keywords = p.keywords
    if (p.category) workbook.category = p.category
    if (p.description) workbook.description = p.description
    if (p.company) workbook.company = p.company
    if (p.manager) workbook.manager = p.manager
  }

  if (parsed.views?.length) {
    workbook.views = parsed.views.map((v) => ({
      x: v.x ?? 0,
      y: v.y ?? 0,
      width: v.width ?? 10000,
      height: v.height ?? 20000,
      firstSheet: v.firstSheet ?? 0,
      activeTab: v.activeTab ?? 0,
      visibility: v.visibility ?? 'visible'
    }))
  }

  if (parsed.calcProperties) {
    workbook.calcProperties = { fullCalcOnLoad: Boolean(parsed.calcProperties.fullCalcOnLoad) }
  }

  const imageIdMap = new Map<string, number>()
  if (parsed.media?.length) {
    for (const item of parsed.media) {
      const numericId = workbook.addImage({
        base64: item.base64,
        extension: item.extension
      })
      imageIdMap.set(item.id, numericId)
    }
  }

  const sheets: Partial<XlsxSheet>[] =
    Array.isArray(parsed.sheets) && parsed.sheets.length > 0
      ? parsed.sheets
      : [{ name: 'Sheet1', cells: {} }]

  for (let idx = 0; idx < sheets.length; idx++) {
    const sheetData = sheets[idx]
    const tabColorArgb = toArgb(sheetData.properties?.tabColor)
    const views: Partial<ExcelJS.WorksheetView>[] = []

    if (sheetData.views?.length) {
      for (const v of sheetData.views) {
        views.push({
          state: v.state ?? 'normal',
          xSplit: v.xSplit,
          ySplit: v.ySplit,
          topLeftCell: v.topLeftCell,
          activePane: v.activePane,
          showGridLines: v.showGridLines ?? sheetData.properties?.showGridLines ?? true,
          zoomScale: v.zoomScale ?? 100,
          rightToLeft: v.rightToLeft
        })
      }
    } else if (sheetData.freezeHeader) {
      views.push({ state: 'frozen', ySplit: 1, showGridLines: true })
    } else if (sheetData.properties?.showGridLines === false) {
      views.push({ state: 'normal', showGridLines: false })
    }

    const sheet = workbook.addWorksheet(sheetData.name?.trim() || `Sheet${idx + 1}`, {
      state: sheetData.state ?? 'visible',
      properties: {
        ...(tabColorArgb ? { tabColor: { argb: tabColorArgb } } : {}),
        ...(sheetData.properties?.defaultRowHeight ? { defaultRowHeight: sheetData.properties.defaultRowHeight } : {}),
        ...(sheetData.properties?.defaultColWidth ? { defaultColWidth: sheetData.properties.defaultColWidth } : {}),
        ...(sheetData.properties?.dyDescent !== undefined ? { dyDescent: sheetData.properties.dyDescent } : {}),
        ...(sheetData.properties?.outlineLevelCol !== undefined ? { outlineLevelCol: sheetData.properties.outlineLevelCol } : {}),
        ...(sheetData.properties?.outlineLevelRow !== undefined ? { outlineLevelRow: sheetData.properties.outlineLevelRow } : {})
      },
      views: views.length ? views : undefined,
      pageSetup: sheetData.pageSetup
        ? {
            paperSize: sheetData.pageSetup.paperSize,
            orientation: sheetData.pageSetup.orientation,
            fitToPage: sheetData.pageSetup.fitToPage,
            fitToWidth: sheetData.pageSetup.fitToWidth,
            fitToHeight: sheetData.pageSetup.fitToHeight,
            scale: sheetData.pageSetup.scale,
            horizontalCentered: sheetData.pageSetup.horizontalCentered,
            verticalCentered: sheetData.pageSetup.verticalCentered,
            printArea: sheetData.pageSetup.printArea,
            showGridLines: sheetData.pageSetup.showGridLines,
            showRowColHeaders: sheetData.pageSetup.showRowColHeaders,
            margins: sheetData.pageSetup.margins
          }
        : undefined,
      headerFooter: sheetData.headerFooter
    })

    if (sheetData.columns) {
      for (const [colIdxStr, colMeta] of Object.entries(sheetData.columns)) {
        const colNum = Number(colIdxStr) + 1
        if (colNum < 1) continue
        const col = sheet.getColumn(colNum)
        if (colMeta.width) col.width = Math.max(4, Math.round((colMeta.width / 7.5) * 100) / 100)
        if (colMeta.hidden) col.hidden = true
        if (colMeta.outlineLevel !== undefined) col.outlineLevel = colMeta.outlineLevel
        if (colMeta.key) col.key = colMeta.key
      }
    }

    if (sheetData.rowMeta) {
      for (const [rowIdxStr, rMeta] of Object.entries(sheetData.rowMeta)) {
        const rowNum = Number(rowIdxStr) + 1
        if (rowNum < 1) continue
        const row = sheet.getRow(rowNum)
        if (rMeta.height) row.height = Math.round(rMeta.height * 0.75)
        if (rMeta.hidden) row.hidden = true
        if (rMeta.outlineLevel !== undefined) row.outlineLevel = rMeta.outlineLevel
      }
    }

    const cells = sheetData.cells ?? {}
    for (const [ref, cellInfo] of Object.entries(cells)) {
      if (!/^[A-Z]+\d+$/i.test(ref)) continue
      const cell = sheet.getCell(ref.toUpperCase())
      applyCellValueToExcel(cell, cellInfo)
      applyFormatToExcelCell(cell, cellInfo.f)
    }

    if (sheetData.merges?.length) {
      for (const range of sheetData.merges) {
        try {
          sheet.mergeCells(range)
        } catch {
          // Ignore overlapping or invalid merge ranges
        }
      }
    }

    if (sheetData.autoFilter) {
      sheet.autoFilter = sheetData.autoFilter
    }

    if (sheetData.tables?.length) {
      for (const tbl of sheetData.tables) {
        try {
          sheet.addTable({
            name: tbl.name.replace(/[^A-Za-z0-9_]/g, '_') || 'Table1',
            displayName: tbl.displayName || tbl.name,
            ref: tbl.ref,
            headerRow: tbl.headerRow ?? true,
            totalsRow: tbl.totalsRow ?? false,
            style: tbl.style as ExcelJS.TableStyleProperties,
            columns: tbl.columns.map((c) => ({
              name: c.name,
              totalsRowLabel: c.totalsRowLabel,
              totalsRowFunction: c.totalsRowFunction,
              filterButton: c.filterButton ?? true
            })),
            rows: []
          })
        } catch {
          // Ignore malformed table definitions
        }
      }
    }

    if (sheetData.conditionalFormattings?.length) {
      for (const cf of sheetData.conditionalFormattings) {
        sheet.addConditionalFormatting({
          ref: cf.ref,
          rules: cf.rules.map((r) => {
            if (r.type === 'dataBar') {
              return { type: 'dataBar', priority: r.priority ?? 1 } as ExcelJS.ConditionalFormattingRule
            }
            if (r.type === 'colorScale') {
              return { type: 'colorScale', priority: r.priority ?? 1 } as ExcelJS.ConditionalFormattingRule
            }
            const style: Partial<ExcelJS.Style> = {}
            if (r.style?.bg) {
              style.fill = {
                type: 'pattern',
                pattern: 'solid',
                bgColor: { argb: toArgb(r.style.bg) || 'FFFEF08A' }
              }
            }
            if (r.style?.color || r.style?.bold) {
              style.font = {
                bold: r.style.bold,
                color: r.style.color ? { argb: toArgb(r.style.color) } : undefined
              }
            }
            return {
              type: r.type as 'cellIs' | 'containsText' | 'expression' | 'top10' | 'aboveAverage',
              operator: r.operator as ExcelJS.CellIsOperators,
              formulae: r.formulae,
              text: r.text,
              priority: r.priority ?? 1,
              style
            } as ExcelJS.ConditionalFormattingRule
          })
        })
      }
    }

    if (sheetData.images?.length && !sheetData.preservedDrawing) {
      for (const img of sheetData.images) {
        const excelImgId = imageIdMap.get(img.imageId)
        if (excelImgId === undefined) continue
        if (img.br) {
          sheet.addImage(excelImgId, {
            tl: img.tl,
            br: img.br
          } as ExcelJS.ImageRange)
        } else {
          sheet.addImage(excelImgId, {
            tl: img.tl,
            ext: img.ext ?? { width: 220, height: 150 }
          })
        }
      }
    }

    if (sheetData.protection?.protected) {
      await sheet.protect(sheetData.protection.password ?? '', {
        selectLockedCells: sheetData.protection.selectLockedCells ?? true,
        selectUnlockedCells: sheetData.protection.selectUnlockedCells ?? true,
        formatCells: sheetData.protection.formatCells ?? false,
        formatColumns: sheetData.protection.formatColumns ?? false,
        formatRows: sheetData.protection.formatRows ?? false,
        insertColumns: sheetData.protection.insertColumns ?? false,
        insertRows: sheetData.protection.insertRows ?? false,
        insertHyperlinks: sheetData.protection.insertHyperlinks ?? false,
        deleteColumns: sheetData.protection.deleteColumns ?? false,
        deleteRows: sheetData.protection.deleteRows ?? false,
        sort: sheetData.protection.sort ?? false,
        autoFilter: sheetData.protection.autoFilter ?? false,
        pivotTables: sheetData.protection.pivotTables ?? false
      })
    }
  }

  if (parsed.definedNames?.length) {
    for (const dn of parsed.definedNames) {
      if (!dn.name || !dn.ranges.length) continue
      for (const range of dn.ranges) {
        workbook.definedNames.add(range, dn.name)
      }
    }
  }

  return workbook
}

const DRAWING_REL_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing'
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'

function findZipFile(zip: JSZip, targetPath: string): JSZip.JSZipObject | null {
  const clean = targetPath.replace(/^\/+/, '')
  const direct = zip.file(clean)
  if (direct) return direct
  const lower = clean.toLowerCase()
  const key = Object.keys(zip.files).find((k) => k.toLowerCase() === lower)
  return key ? zip.file(key) : null
}

function getRelId(el: Element): string {
  const direct = el.getAttributeNS(REL_NS, 'id') || el.getAttribute('r:id')
  if (direct) return direct
  for (const attr of Array.from(el.attributes)) {
    if (attr.localName === 'id' && attr.value) return attr.value
  }
  return ''
}

function extractChartCacheValues(container: Element | undefined): string[] {
  if (!container) return []
  const pts = Array.from(container.getElementsByTagNameNS('*', 'pt'))
  if (pts.length) {
    return pts
      .sort((a, b) => (Number(a.getAttribute('idx')) || 0) - (Number(b.getAttribute('idx')) || 0))
      .map((pt) => pt.getElementsByTagNameNS('*', 'v')[0]?.textContent?.trim() ?? '')
  }
  return Array.from(container.getElementsByTagNameNS('*', 'v')).map((v) => v.textContent?.trim() ?? '')
}

async function zipSheetPaths(zip: JSZip): Promise<Array<{ name: string; path: string }>> {
  const wbText = await findZipFile(zip, 'xl/workbook.xml')?.async('string')
  const relsText = await findZipFile(zip, 'xl/_rels/workbook.xml.rels')?.async('string')
  if (!wbText || !relsText) return []
  const parser = new DOMParser()
  const wbDoc = parser.parseFromString(wbText, 'application/xml')
  const relsDoc = parser.parseFromString(relsText, 'application/xml')
  const relMap = new Map<string, string>()
  for (const rel of Array.from(relsDoc.getElementsByTagNameNS('*', 'Relationship'))) {
    const id = rel.getAttribute('Id')
    const target = rel.getAttribute('Target')
    if (id && target) relMap.set(id, posix.resolve('/xl', target).slice(1))
  }
  const out: Array<{ name: string; path: string }> = []
  for (const s of Array.from(wbDoc.getElementsByTagNameNS('*', 'sheet'))) {
    const name = s.getAttribute('name') || ''
    const rid = getRelId(s)
    const path = relMap.get(rid)
    if (name && path) out.push({ name, path })
  }
  return out
}

function relsPathFor(partPath: string): string {
  return posix.join(posix.dirname(partPath), '_rels', `${posix.basename(partPath)}.rels`)
}

async function extractPreservedDrawings(
  buffer: Buffer
): Promise<Map<string, { preserved: PreservedSheetDrawing; charts: NonNullable<XlsxSheet['charts']> }>> {
  const result = new Map<
    string,
    { preserved: PreservedSheetDrawing; charts: NonNullable<XlsxSheet['charts']> }
  >()
  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(buffer)
  } catch {
    return result
  }
  const ctText = await findZipFile(zip, '[Content_Types].xml')?.async('string')
  const ctMap: Record<string, string> = {}
  if (ctText) {
    const ctDoc = new DOMParser().parseFromString(ctText, 'application/xml')
    for (const ov of Array.from(ctDoc.getElementsByTagNameNS('*', 'Override'))) {
      const pn = ov.getAttribute('PartName')?.replace(/^\//, '')
      const ct = ov.getAttribute('ContentType')
      if (pn && ct) ctMap[pn] = ct
    }
  }
  const sheets = await zipSheetPaths(zip)
  const parser = new DOMParser()
  for (const { name, path } of sheets) {
    const sText = await findZipFile(zip, path)?.async('string')
    const srText = await findZipFile(zip, relsPathFor(path))?.async('string')
    if (!sText || !srText) continue
    const sDoc = parser.parseFromString(sText, 'application/xml')
    const drawEl = sDoc.getElementsByTagNameNS('*', 'drawing')[0]
    if (!drawEl) continue
    const drawRid = getRelId(drawEl)
    if (!drawRid) continue
    const srDoc = parser.parseFromString(srText, 'application/xml')
    let drawingPath = ''
    for (const rel of Array.from(srDoc.getElementsByTagNameNS('*', 'Relationship'))) {
      if (rel.getAttribute('Id') === drawRid) {
        const target = rel.getAttribute('Target')
        if (target) drawingPath = posix.resolve('/' + posix.dirname(path), target).slice(1)
        break
      }
    }
    if (!drawingPath) continue
    const drawingXml = await findZipFile(zip, drawingPath)?.async('string')
    if (!drawingXml) continue
    const drawingRelsXml = await findZipFile(zip, relsPathFor(drawingPath))?.async('string')
    const files: Record<string, { data: string; binary?: boolean }> = {}
    const contentTypes: Record<string, string> = {}
    if (ctMap[drawingPath]) contentTypes[drawingPath] = ctMap[drawingPath]

    const visited = new Set<string>()
    async function collectDeps(ownerPath: string, relsXml?: string): Promise<void> {
      if (!relsXml || visited.has(ownerPath)) return
      visited.add(ownerPath)
      const rDoc = parser.parseFromString(relsXml, 'application/xml')
      for (const rel of Array.from(rDoc.getElementsByTagNameNS('*', 'Relationship'))) {
        if (rel.getAttribute('TargetMode') === 'External') continue
        const target = rel.getAttribute('Target')
        if (!target) continue
        const depPath = posix.resolve('/' + posix.dirname(ownerPath), target).slice(1)
        const entry = findZipFile(zip, depPath)
        if (!entry || files[depPath]) continue
        const isXml = /\.(xml|rels)$/i.test(depPath)
        files[depPath] = isXml
          ? { data: await entry.async('string') }
          : { data: (await entry.async('nodebuffer')).toString('base64'), binary: true }
        if (ctMap[depPath]) contentTypes[depPath] = ctMap[depPath]
        if (isXml) {
          const nestedRelsPath = relsPathFor(depPath)
          const nestedRels = await findZipFile(zip, nestedRelsPath)?.async('string')
          if (nestedRels) {
            files[nestedRelsPath] = { data: nestedRels }
            await collectDeps(depPath, nestedRels)
          }
        }
      }
    }
    await collectDeps(drawingPath, drawingRelsXml)

    // Extract lightweight chart previews (including cached values) so imported Excel charts render in NoteVault
    const charts: NonNullable<XlsxSheet['charts']> = []
    if (drawingRelsXml) {
      const drDoc = parser.parseFromString(drawingRelsXml, 'application/xml')
      const drawRels = new Map<string, string>()
      for (const rel of Array.from(drDoc.getElementsByTagNameNS('*', 'Relationship'))) {
        const id = rel.getAttribute('Id')
        const target = rel.getAttribute('Target')
        if (id && target) drawRels.set(id, posix.resolve('/' + posix.dirname(drawingPath), target).slice(1))
      }
      const dDoc = parser.parseFromString(drawingXml, 'application/xml')
      const anchors = [
        ...Array.from(dDoc.getElementsByTagNameNS('*', 'twoCellAnchor')),
        ...Array.from(dDoc.getElementsByTagNameNS('*', 'oneCellAnchor')),
        ...Array.from(dDoc.getElementsByTagNameNS('*', 'absoluteAnchor'))
      ]
      for (const anchor of anchors) {
        const chartRef = anchor.getElementsByTagNameNS('*', 'chart')[0]
        if (!chartRef) continue
        const cRid = getRelId(chartRef)
        const chartPath = drawRels.get(cRid)
        const chartXml = chartPath ? files[chartPath]?.data : undefined
        if (!chartXml) continue
        const cDoc = parser.parseFromString(chartXml, 'application/xml')
        const chartType =
          cDoc.getElementsByTagNameNS('*', 'pieChart').length ||
          cDoc.getElementsByTagNameNS('*', 'pie3DChart').length ||
          cDoc.getElementsByTagNameNS('*', 'doughnutChart').length ||
          cDoc.getElementsByTagNameNS('*', 'ofPieChart').length
            ? 'pie'
            : cDoc.getElementsByTagNameNS('*', 'lineChart').length ||
                cDoc.getElementsByTagNameNS('*', 'line3DChart').length ||
                cDoc.getElementsByTagNameNS('*', 'areaChart').length ||
                cDoc.getElementsByTagNameNS('*', 'area3DChart').length
              ? 'line'
              : 'bar'
        const titleEl = cDoc.getElementsByTagNameNS('*', 'title')[0]
        const title = titleEl
          ? Array.from(titleEl.getElementsByTagNameNS('*', 't'))
              .map((t) => t.textContent || '')
              .join('')
              .trim()
          : 'Chart'
        const sers = Array.from(cDoc.getElementsByTagNameNS('*', 'ser'))
        const stripSheet = (f: string) =>
          f
            .trim()
            .replace(/^\((.*)\)$/, '$1')
            .replace(/^.*!/, '')
            .replace(/\$/g, '')
            .trim()
        const catEl = (sers[0] ?? cDoc).getElementsByTagNameNS('*', 'cat')[0]
        const catF = catEl?.getElementsByTagNameNS('*', 'f')[0]?.textContent || ''
        const valRanges = sers
          .map((ser) => stripSheet(ser.getElementsByTagNameNS('*', 'val')[0]?.getElementsByTagNameNS('*', 'f')[0]?.textContent || ''))
          .filter(Boolean)
        const cachedLabels = extractChartCacheValues(catEl)
        const cachedSeries = sers
          .map((ser, si) => {
            const tx = ser.getElementsByTagNameNS('*', 'tx')[0]
            const sName =
              tx?.getElementsByTagNameNS('*', 'v')[0]?.textContent?.trim() ||
              Array.from(tx?.getElementsByTagNameNS('*', 't') ?? [])
                .map((t) => t.textContent || '')
                .join('')
                .trim() ||
              `Series ${si + 1}`
            const vals = extractChartCacheValues(ser.getElementsByTagNameNS('*', 'val')[0]).map((v) => {
              const n = Number(v)
              return Number.isFinite(n) ? n : 0
            })
            return { name: sName, values: vals }
          })
          .filter((s) => s.values.length > 0)
        const seriesNames = cachedSeries.length
          ? cachedSeries.map((s) => s.name)
          : sers
              .map((ser) => {
                const tx = ser.getElementsByTagNameNS('*', 'tx')[0]
                return (
                  tx?.getElementsByTagNameNS('*', 'v')[0]?.textContent?.trim() ||
                  Array.from(tx?.getElementsByTagNameNS('*', 't') ?? [])
                    .map((t) => t.textContent || '')
                    .join('')
                    .trim()
                )
              })
              .filter(Boolean)
        const catR = stripSheet(catF)
        const firstValR = valRanges[0] || ''
        const lastValR = valRanges[valRanges.length - 1] || firstValR
        const startCell = catR.split(':')[0] || firstValR.split(':')[0] || ''
        const endCell = lastValR.split(':')[1] || lastValR.split(':')[0] || catR.split(':')[1] || ''
        const range = startCell && endCell ? `${startCell}:${endCell}` : startCell || firstValR
        const fromEl = anchor.getElementsByTagNameNS('*', 'from')[0]
        const toEl = anchor.getElementsByTagNameNS('*', 'to')[0]
        const extEl = anchor.getElementsByTagNameNS('*', 'ext')[0]
        const intVal = (el: Element | undefined, tag: string) =>
          Number(el?.getElementsByTagNameNS('*', tag)[0]?.textContent) || 0
        const fromCol = intVal(fromEl, 'col')
        const fromRow = intVal(fromEl, 'row')
        const fromColOff = Math.round(intVal(fromEl, 'colOff') / 9525)
        const fromRowOff = Math.round(intVal(fromEl, 'rowOff') / 9525)
        const toCol = intVal(toEl, 'col')
        const toRow = intVal(toEl, 'row')
        const toColOff = Math.round(intVal(toEl, 'colOff') / 9525)
        const toRowOff = Math.round(intVal(toEl, 'rowOff') / 9525)
        const extW = Math.round((Number(extEl?.getAttribute('cx')) || 0) / 9525)
        const extH = Math.round((Number(extEl?.getAttribute('cy')) || 0) / 9525)
        const width = toEl
          ? Math.max(220, (toCol - fromCol) * 104 + (toColOff - fromColOff))
          : Math.max(220, extW || 360)
        const height = toEl
          ? Math.max(160, (toRow - fromRow) * 28 + (toRowOff - fromRowOff))
          : Math.max(160, extH || 240)
        if (range || cachedSeries.length) {
          charts.push({
            id: crypto.randomUUID(),
            type: chartType,
            title: title || 'Chart',
            range,
            col: fromCol,
            row: fromRow,
            ...(fromColOff ? { colOff: fromColOff } : {}),
            ...(fromRowOff ? { rowOff: fromRowOff } : {}),
            width,
            height,
            ...(seriesNames.length ? { seriesNames } : {}),
            ...(cachedLabels.length ? { labels: cachedLabels } : {}),
            ...(cachedSeries.length ? { series: cachedSeries } : {})
          })
        }
      }
    }

    result.set(name, { preserved: { drawingXml, drawingRelsXml, files, contentTypes }, charts })
  }
  return result
}

async function applyPreservedDrawings(buffer: Buffer, sheets: XlsxSheet[]): Promise<Buffer> {
  const withDrawings = sheets.filter((s) => s.preservedDrawing)
  if (!withDrawings.length) return buffer
  const zip = await JSZip.loadAsync(buffer)
  const outSheets = await zipSheetPaths(zip)
  const parser = new DOMParser()
  const serializer = new XMLSerializer()

  const ctFile = zip.file('[Content_Types].xml')
  const ctDoc = ctFile ? parser.parseFromString(await ctFile.async('string'), 'application/xml') : undefined
  const ctRoot = ctDoc?.documentElement
  const existingOverrides = new Set<string>()
  const existingDefaults = new Set<string>()
  if (ctRoot) {
    for (const ov of Array.from(ctRoot.getElementsByTagName('Override'))) {
      const pn = ov.getAttribute('PartName')
      if (pn) existingOverrides.add(pn)
    }
    for (const df of Array.from(ctRoot.getElementsByTagName('Default'))) {
      const ext = df.getAttribute('Extension')?.toLowerCase()
      if (ext) existingDefaults.add(ext)
    }
  }

  let drawCounter = 1
  while (zip.file(`xl/drawings/drawing${drawCounter}.xml`)) drawCounter++

  const ensureContentType = (partPath: string, contentType?: string, isBinary?: boolean): void => {
    if (!ctDoc || !ctRoot) return
    if (contentType) {
      const pn = '/' + partPath.replace(/^\//, '')
      if (!existingOverrides.has(pn)) {
        const el = ctDoc.createElement('Override')
        el.setAttribute('PartName', pn)
        el.setAttribute('ContentType', contentType)
        ctRoot.appendChild(el)
        existingOverrides.add(pn)
      }
    } else if (isBinary) {
      const ext = posix.extname(partPath).replace(/^\./, '').toLowerCase()
      if (ext && !existingDefaults.has(ext)) {
        const mime =
          ext === 'png' ? 'image/png' : ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'gif' ? 'image/gif' : undefined
        if (mime) {
          const el = ctDoc.createElement('Default')
          el.setAttribute('Extension', ext)
          el.setAttribute('ContentType', mime)
          ctRoot.appendChild(el)
          existingDefaults.add(ext)
        }
      }
    }
  }

  for (const sheetData of withDrawings) {
    const pd = sheetData.preservedDrawing!
    const target = outSheets.find((s) => s.name === sheetData.name)
    if (!target) continue
    const drawingPath = `xl/drawings/drawing${drawCounter++}.xml`
    const drawContentType =
      Object.entries(pd.contentTypes).find(([k]) => /drawings\/drawing\d*\.xml$/i.test(k))?.[1] ||
      'application/vnd.openxmlformats-officedocument.drawing+xml'
    zip.file(drawingPath, pd.drawingXml)
    ensureContentType(drawingPath, drawContentType)

    const remap = new Map<string, string>()
    for (const [origPath, entry] of Object.entries(pd.files)) {
      if (origPath.endsWith('.rels')) continue
      let dest = origPath
      if (zip.file(dest)) {
        const ext = posix.extname(origPath)
        const base = posix.basename(origPath, ext)
        const dir = posix.dirname(origPath)
        let n = 1
        while (zip.file(posix.join(dir, `${base}_nv${n}${ext}`))) n++
        dest = posix.join(dir, `${base}_nv${n}${ext}`)
        remap.set(origPath, dest)
      }
      zip.file(dest, entry.binary ? Buffer.from(entry.data, 'base64') : entry.data)
      ensureContentType(dest, pd.contentTypes[origPath], entry.binary)
    }

    const rewriteRels = (ownerOrigPath: string, ownerDestPath: string, relsXml: string): string => {
      if (!remap.size) return relsXml
      const rDoc = parser.parseFromString(relsXml, 'application/xml')
      for (const rel of Array.from(rDoc.getElementsByTagName('Relationship'))) {
        if (rel.getAttribute('TargetMode') === 'External') continue
        const t = rel.getAttribute('Target')
        if (!t) continue
        const abs = posix.resolve('/' + posix.dirname(ownerOrigPath), t).slice(1)
        const nextAbs = remap.get(abs)
        if (nextAbs) rel.setAttribute('Target', posix.relative(posix.dirname(ownerDestPath), nextAbs))
      }
      return serializer.serializeToString(rDoc)
    }

    for (const [origPath, entry] of Object.entries(pd.files)) {
      if (!origPath.endsWith('.rels')) continue
      const ownerPath = origPath.replace(/\/_rels\/([^/]+)\.rels$/, '/$1')
      const ownerDest = remap.get(ownerPath) ?? ownerPath
      zip.file(relsPathFor(ownerDest), rewriteRels(ownerPath, ownerDest, entry.data))
    }

    if (pd.drawingRelsXml) {
      zip.file(relsPathFor(drawingPath), rewriteRels(drawingPath, drawingPath, pd.drawingRelsXml))
    }

    const srPath = relsPathFor(target.path)
    const srExisting = await zip.file(srPath)?.async('string')
    const srDoc = parser.parseFromString(
      srExisting ||
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>',
      'application/xml'
    )
    const srRoot = srDoc.documentElement
    const rels = Array.from(srRoot.getElementsByTagName('Relationship'))
    const existingDrawRel = rels.find((r) => r.getAttribute('Type') === DRAWING_REL_TYPE)
    const drawRid = existingDrawRel?.getAttribute('Id') || 'rIdNvDraw'
    if (existingDrawRel) {
      existingDrawRel.setAttribute('Target', posix.relative(posix.dirname(target.path), drawingPath))
    } else {
      const el = srDoc.createElement('Relationship')
      el.setAttribute('Id', drawRid)
      el.setAttribute('Type', DRAWING_REL_TYPE)
      el.setAttribute('Target', posix.relative(posix.dirname(target.path), drawingPath))
      srRoot.appendChild(el)
    }
    zip.file(srPath, serializer.serializeToString(srDoc))

    let sXml = await zip.file(target.path)?.async('string')
    if (sXml) {
      sXml = sXml.replace(/<drawing\b[^>]*\/>/g, '').replace(/<drawing\b[^>]*>[\s\S]*?<\/drawing>/g, '')
      if (!/xmlns:r=/.test(sXml)) {
        sXml = sXml.replace(/<worksheet\b/, `<worksheet xmlns:r="${REL_NS}"`)
      }
      const tag = `<drawing r:id="${drawRid}"/>`
      const anchorRe = /<(?:legacyDrawing|legacyDrawingHF|picture|oleObjects|controls|webPublishItems|tableParts|extLst)\b|<\/worksheet>/
      sXml = anchorRe.test(sXml) ? sXml.replace(anchorRe, (m) => tag + m) : sXml
      zip.file(target.path, sXml)
    }
  }

  if (ctDoc) {
    zip.file('[Content_Types].xml', serializer.serializeToString(ctDoc))
  }
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' })
}

export async function buildXlsxBuffer(rawBody: string): Promise<Buffer> {
  const workbook = await buildExcelJSWorkbook(rawBody)
  const out = await workbook.xlsx.writeBuffer()
  const base = Buffer.isBuffer(out) ? out : Buffer.from(out)
  const parsed = safeParseWorkbook(rawBody)
  return parsed.sheets?.some((s) => s.preservedDrawing)
    ? applyPreservedDrawings(base, parsed.sheets)
    : base
}

export async function exportXlsxStreaming(rawBody: string, filePath: string): Promise<void> {
  const parsed = safeParseWorkbook(rawBody)
  const stream = createWriteStream(filePath)
  const writer = new ExcelJS.stream.xlsx.WorkbookWriter({
    stream,
    useStyles: true,
    useSharedStrings: true
  })

  const sheets: Partial<XlsxSheet>[] = parsed.sheets?.length
    ? parsed.sheets
    : [{ name: 'Sheet1', rows: 25, cols: 10, cells: {} }]
  for (let i = 0; i < sheets.length; i++) {
    const s = sheets[i]
    const ws = writer.addWorksheet(s.name || `Sheet${i + 1}`, {
      state: s.state ?? 'visible'
    })
    const maxR = s.rows ?? 25
    const maxC = s.cols ?? 10
    for (let r = 0; r < maxR; r++) {
      const rowValues: unknown[] = []
      let hasData = false
      for (let c = 0; c < maxC; c++) {
        const ref = `${colIndexToLetter(c)}${r + 1}`
        const cellInfo = s.cells?.[ref]
        if (cellInfo) {
          hasData = true
          const raw = cellInfo.v ?? ''
          if (raw.startsWith('=')) rowValues.push({ formula: raw.slice(1) })
          else if (raw !== '' && !Number.isNaN(Number(raw))) rowValues.push(Number(raw))
          else rowValues.push(raw)
        } else {
          rowValues.push(null)
        }
      }
      if (hasData) {
        const row = ws.addRow(rowValues)
        for (let c = 0; c < maxC; c++) {
          const ref = `${colIndexToLetter(c)}${r + 1}`
          const cellInfo = s.cells?.[ref]
          if (cellInfo?.f) {
            applyFormatToExcelCell(row.getCell(c + 1), cellInfo.f)
          }
        }
        row.commit()
      }
    }
    ws.commit()
  }
  await writer.commit()
}

export function excelJSWorkbookToJson(workbook: ExcelJS.Workbook): string {
  const sheets: XlsxSheet[] = []
  const media: NonNullable<XlsxWorkbook['media']> = []
  const mediaMap = new Map<number, string>()

  const wbModelMedia = (workbook as unknown as { model?: { media?: Array<{ index?: number; name?: string; extension?: string; buffer?: Buffer }> } }).model?.media
  if (Array.isArray(wbModelMedia)) {
    for (const m of wbModelMedia) {
      if (m.index !== undefined && m.buffer) {
        const ext = (m.extension === 'jpeg' || m.extension === 'jpg' ? 'jpeg' : m.extension === 'gif' ? 'gif' : 'png') as 'png' | 'jpeg' | 'gif'
        const id = crypto.randomUUID()
        mediaMap.set(m.index, id)
        media.push({
          id,
          name: m.name,
          extension: ext,
          base64: `data:image/${ext};base64,${Buffer.from(m.buffer).toString('base64')}`
        })
      }
    }
  }

  workbook.eachSheet((ws) => {
    const cells: Record<string, XlsxCell> = {}
    let maxRow = Math.max(25, ws.rowCount || 0)
    let maxCol = Math.max(10, ws.columnCount || 0)

    ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      if (rowNumber > maxRow) maxRow = rowNumber
      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        if (colNumber > maxCol) maxCol = colNumber
        const ref = cell.address.toUpperCase()
        const outCell: XlsxCell = { v: '' }

        const val = cell.value
        if (val === null || val === undefined) {
          outCell.t = 'null'
          outCell.v = ''
        } else if (typeof val === 'number') {
          outCell.t = 'number'
          outCell.v = String(val)
        } else if (typeof val === 'boolean') {
          outCell.t = 'boolean'
          outCell.v = val ? 'TRUE' : 'FALSE'
        } else if (val instanceof Date) {
          outCell.t = 'date'
          outCell.v = val.toISOString().slice(0, 10)
        } else if (typeof val === 'object') {
          if ('richText' in val && Array.isArray(val.richText)) {
            outCell.t = 'richText'
            outCell.richText = val.richText.map((r) => ({
              text: r.text,
              font: r.font
                ? {
                    name: r.font.name,
                    size: r.font.size,
                    bold: r.font.bold,
                    italic: r.font.italic,
                    underline: Boolean(r.font.underline),
                    strike: r.font.strike,
                    color: fromArgb(r.font.color?.argb)
                  }
                : undefined
            })) as RichTextRun[]
            outCell.v = outCell.richText.map((r) => r.text).join('')
          } else if ('hyperlink' in val) {
            outCell.t = 'hyperlink'
            outCell.hyperlink = {
              text: String(val.text ?? val.hyperlink),
              hyperlink: String(val.hyperlink),
              tooltip: val.tooltip
            }
            outCell.v = outCell.hyperlink.text
          } else if ('formula' in val || 'sharedFormula' in val) {
            const fVal = val as ExcelJS.CellFormulaValue & ExcelJS.CellSharedFormulaValue
            outCell.t = fVal.sharedFormula ? 'sharedFormula' : 'formula'
            outCell.sharedFormula = fVal.sharedFormula
            if (fVal.result !== undefined && fVal.result !== null && typeof fVal.result !== 'object') {
              outCell.cached = String(fVal.result)
            } else if (fVal.result instanceof Date) {
              outCell.cached = fVal.result.toISOString().slice(0, 10)
            }
            outCell.v = fVal.formula ? `=${fVal.formula}` : String(fVal.result ?? '')
          } else if ('error' in val) {
            outCell.t = 'error'
            outCell.error = String(val.error)
            outCell.v = outCell.error
          } else {
            outCell.v = String(cell.text ?? '')
          }
        } else {
          outCell.t = 'string'
          outCell.v = String(val)
        }

        const fmt: CellFormat = {}
        if (cell.font) {
          if (cell.font.name) fmt.fontName = cell.font.name
          if (cell.font.size) fmt.fontSize = cell.font.size
          if (cell.font.bold) fmt.bold = true
          if (cell.font.italic) fmt.italic = true
          if (cell.font.underline) fmt.underline = cell.font.underline === 'double' ? 'double' : true
          if (cell.font.strike) fmt.strike = true
          if (cell.font.vertAlign) fmt.vertAlign = cell.font.vertAlign
          const cHex = fromArgb(cell.font.color?.argb)
          if (cHex) fmt.color = cHex
        }
        if (cell.alignment) {
          if (cell.alignment.horizontal) fmt.align = cell.alignment.horizontal as CellFormat['align']
          if (cell.alignment.vertical) fmt.vertical = cell.alignment.vertical as CellFormat['vertical']
          if (cell.alignment.wrapText) fmt.wrapText = true
          if (cell.alignment.textRotation !== undefined) fmt.textRotation = Number(cell.alignment.textRotation)
          if (cell.alignment.indent) fmt.indent = cell.alignment.indent
        }
        if (cell.fill && cell.fill.type === 'pattern') {
          const bgHex = fromArgb(cell.fill.fgColor?.argb)
          if (bgHex) fmt.bg = bgHex
          if (cell.fill.pattern && cell.fill.pattern !== 'solid') fmt.fillPattern = cell.fill.pattern
        }
        const mappedFmt = mapExcelNumFmtToLocal(cell.numFmt)
        if (mappedFmt) fmt.numFmt = mappedFmt
        if (cell.border) {
          const edge = (e?: Partial<ExcelJS.Border>): BorderEdge | undefined =>
            e?.style
              ? {
                  style: e.style as BorderEdge['style'],
                  ...(fromArgb(e.color?.argb) ? { color: fromArgb(e.color?.argb) } : {})
                }
              : undefined
          const top = edge(cell.border.top)
          const left = edge(cell.border.left)
          const bottom = edge(cell.border.bottom)
          const right = edge(cell.border.right)
          const diag = edge(cell.border.diagonal)
          if (top || left || bottom || right || diag) {
            fmt.border = {
              ...(top ? { top } : {}),
              ...(left ? { left } : {}),
              ...(bottom ? { bottom } : {}),
              ...(right ? { right } : {}),
              ...(diag
                ? {
                    diagonal: {
                      ...diag,
                      ...(cell.border.diagonal?.up ? { up: true } : {}),
                      ...(cell.border.diagonal?.down ? { down: true } : {})
                    }
                  }
                : {})
            }
          }
        }

        if (Object.keys(fmt).length > 0) outCell.f = fmt

        if (cell.note) {
          outCell.note =
            typeof cell.note === 'string'
              ? cell.note
              : { text: cell.note.texts?.map((t) => t.text).join('') ?? '' }
        }
        if (cell.dataValidation?.type) {
          outCell.dataValidation = {
            type: cell.dataValidation.type as DataValidation['type'],
            operator: cell.dataValidation.operator as DataValidation['operator'],
            formulae: (cell.dataValidation.formulae ?? []).map(String),
            allowBlank: cell.dataValidation.allowBlank,
            showInputMessage: cell.dataValidation.showInputMessage,
            promptTitle: cell.dataValidation.promptTitle,
            prompt: cell.dataValidation.prompt,
            showErrorMessage: cell.dataValidation.showErrorMessage,
            errorTitle: cell.dataValidation.errorTitle,
            error: cell.dataValidation.error
          }
        }

        cells[ref] = outCell
      })
    })

    const merges = (ws.model.merges ?? []).filter((m): m is string => typeof m === 'string')
    const views = ws.views?.map((v) => {
      const viewObj = v as unknown as {
        state?: 'normal' | 'frozen' | 'split'
        xSplit?: number
        ySplit?: number
        topLeftCell?: string
        showGridLines?: boolean
        zoomScale?: number
        rightToLeft?: boolean
      }
      return {
        state: viewObj.state,
        xSplit: viewObj.xSplit,
        ySplit: viewObj.ySplit,
        topLeftCell: viewObj.topLeftCell,
        showGridLines: viewObj.showGridLines,
        zoomScale: viewObj.zoomScale,
        rightToLeft: viewObj.rightToLeft
      }
    })

    const columns: XlsxSheet['columns'] = {}
    ws.columns?.forEach((col, idx) => {
      if (col.width || col.hidden || col.outlineLevel) {
        columns[idx] = {
          ...(col.width ? { width: Math.round(col.width * 7.5) } : {}),
          ...(col.hidden ? { hidden: true } : {}),
          ...(col.outlineLevel ? { outlineLevel: col.outlineLevel } : {})
        }
      }
    })

    const rowMeta: XlsxSheet['rowMeta'] = {}
    ws.eachRow({ includeEmpty: true }, (row, rowNum) => {
      if (row.height || row.hidden || row.outlineLevel) {
        rowMeta[rowNum - 1] = {
          ...(row.height ? { height: Math.round(row.height / 0.75) } : {}),
          ...(row.hidden ? { hidden: true } : {}),
          ...(row.outlineLevel ? { outlineLevel: row.outlineLevel } : {})
        }
      }
    })

    const tables: SheetTable[] = []
    const wsTables = (ws as unknown as { tables?: Record<string, { table?: { name: string; displayName?: string; ref?: string; tableRef?: string; headerRow?: boolean; totalsRow?: boolean; columns?: Array<{ name: string; totalsRowFunction?: string; filterButton?: boolean }> } }> }).tables
    if (wsTables) {
      for (const tblWrapper of Object.values(wsTables)) {
        const t = tblWrapper.table
        const ref = t?.tableRef || t?.ref
        if (!t || typeof ref !== 'string' || !ref.trim()) continue
        tables.push({
          id: crypto.randomUUID(),
          name: t.name,
          displayName: t.displayName,
          ref,
          headerRow: t.headerRow,
          totalsRow: t.totalsRow,
          columns: (t.columns ?? []).map((c) => ({
            name: c.name,
            totalsRowFunction: c.totalsRowFunction as SheetTable['columns'][number]['totalsRowFunction'],
            filterButton: c.filterButton
          }))
        })
      }
    }

    const images: XlsxSheet['images'] = []
    for (const img of ws.getImages()) {
      const mediaId = mediaMap.get(Number(img.imageId))
      if (!mediaId) continue
      const rangeObj = img.range as unknown as {
        tl: { col: number; row: number; nativeCol?: number; nativeRow?: number; nativeColOff?: number; nativeRowOff?: number }
        br?: { col: number; row: number; nativeCol?: number; nativeRow?: number; nativeColOff?: number; nativeRowOff?: number }
        ext?: { width: number; height: number }
      }
      const toPt = (a: typeof rangeObj.tl) => ({
        col: a.nativeCol ?? Math.floor(a.col),
        row: a.nativeRow ?? Math.floor(a.row),
        ...(a.nativeColOff ? { colOff: Math.round(a.nativeColOff / 9525) } : {}),
        ...(a.nativeRowOff ? { rowOff: Math.round(a.nativeRowOff / 9525) } : {})
      })
      images.push({
        id: crypto.randomUUID(),
        imageId: mediaId,
        tl: toPt(rangeObj.tl),
        br: rangeObj.br ? toPt(rangeObj.br) : undefined,
        ext: rangeObj.ext
      })
    }

    const cfs: ConditionalFormatting[] = []
    const rawCfs = (ws as unknown as { conditionalFormattings?: Array<{ ref: string; rules: Array<Record<string, unknown>> }> }).conditionalFormattings
    if (Array.isArray(rawCfs)) {
      for (const cf of rawCfs) {
        cfs.push({
          id: crypto.randomUUID(),
          ref: cf.ref,
          rules: (cf.rules ?? []).map((r) => ({
            type: (r.type as ConditionalFormatting['rules'][number]['type']) || 'cellIs',
            operator: r.operator as ConditionalFormatting['rules'][number]['operator'],
            formulae: Array.isArray(r.formulae) ? r.formulae.map(String) : undefined,
            text: typeof r.text === 'string' ? r.text : undefined
          }))
        })
      }
    }

    sheets.push({
      id: crypto.randomUUID(),
      name: ws.name,
      rows: Math.max(25, maxRow + 5),
      cols: Math.max(10, maxCol + 2),
      state: ws.state ?? 'visible',
      freezeHeader: views?.[0]?.state === 'frozen' && (views[0].ySplit ?? 0) >= 1,
      properties: {
        tabColor: fromArgb(ws.properties?.tabColor?.argb),
        defaultRowHeight: ws.properties?.defaultRowHeight,
        defaultColWidth: ws.properties?.defaultColWidth,
        showGridLines: views?.[0]?.showGridLines ?? true
      },
      views: views?.length ? views : undefined,
      autoFilter: typeof ws.autoFilter === 'string' ? ws.autoFilter : undefined,
      columns: Object.keys(columns).length ? columns : undefined,
      rowMeta: Object.keys(rowMeta).length ? rowMeta : undefined,
      merges: merges.length ? merges : undefined,
      tables: tables.length ? tables : undefined,
      conditionalFormattings: cfs.length ? cfs : undefined,
      images: images.length ? images : undefined,
      cells
    })
  })

  const out: XlsxWorkbook = {
    version: 1,
    properties: {
      creator: workbook.creator,
      lastModifiedBy: workbook.lastModifiedBy,
      created: workbook.created?.toISOString(),
      modified: workbook.modified?.toISOString(),
      title: workbook.title,
      subject: workbook.subject,
      keywords: workbook.keywords,
      category: workbook.category,
      description: workbook.description,
      company: workbook.company,
      manager: workbook.manager
    },
    media: media.length ? media : undefined,
    sheets: sheets.length ? sheets : [{ id: crypto.randomUUID(), name: 'Sheet1', rows: 25, cols: 10, cells: {} }]
  }

  return JSON.stringify(out)
}

export async function importXlsxFromBuffer(buffer: Buffer): Promise<string> {
  const wb = new ExcelJS.Workbook()
  await wb.xlsx.load(buffer as unknown as ArrayBuffer)
  const json = await excelJSWorkbookToJson(wb)
  const preserved = await extractPreservedDrawings(buffer)
  if (!preserved.size) return json
  const parsed = JSON.parse(json) as XlsxWorkbook
  for (const sheet of parsed.sheets) {
    const entry = preserved.get(sheet.name)
    if (!entry) continue
    sheet.preservedDrawing = entry.preserved
    if (entry.charts.length && !sheet.charts?.length) {
      sheet.charts = entry.charts
      for (const c of entry.charts) {
        sheet.rows = Math.max(sheet.rows, Math.ceil(c.row + (c.height ?? 280) / 28) + 2)
        sheet.cols = Math.max(sheet.cols, Math.ceil(c.col + (c.width ?? 300) / 104) + 1)
      }
    }
    for (const img of sheet.images ?? []) {
      const endR = img.br?.row ?? img.tl.row + 5
      const endC = img.br?.col ?? img.tl.col + 3
      sheet.rows = Math.max(sheet.rows, Math.ceil(endR) + 2)
      sheet.cols = Math.max(sheet.cols, Math.ceil(endC) + 1)
    }
  }
  return JSON.stringify(parsed)
}

export async function importXlsxStreaming(filePath: string): Promise<string> {
  const reader = new ExcelJS.stream.xlsx.WorkbookReader(filePath, {})
  const sheets: XlsxSheet[] = []
  let sheetIdx = 0
  for await (const worksheetReader of reader) {
    sheetIdx++
    const cells: Record<string, XlsxCell> = {}
    let maxRow = 25
    let maxCol = 10
    for await (const row of worksheetReader) {
      if (row.number > maxRow) maxRow = row.number
      row.eachCell({ includeEmpty: false }, (cell, colNumber) => {
        if (colNumber > maxCol) maxCol = colNumber
        const ref = `${colIndexToLetter(colNumber - 1)}${row.number}`
        const val = cell.value
        cells[ref] = {
          v: val === null || val === undefined ? '' : typeof val === 'object' && 'result' in val ? String(val.result ?? '') : String(val)
        }
      })
    }
    sheets.push({
      id: crypto.randomUUID(),
      name: (worksheetReader as unknown as { name?: string }).name || `Sheet${sheetIdx}`,
      rows: Math.max(25, maxRow + 5),
      cols: Math.max(10, maxCol + 2),
      cells
    })
  }
  return JSON.stringify({
    version: 1,
    sheets: sheets.length ? sheets : [{ id: crypto.randomUUID(), name: 'Sheet1', rows: 25, cols: 10, cells: {} }]
  } satisfies XlsxWorkbook)
}

export async function exportCsvFromWorkbook(rawBody: string, filePath: string, sheetIndex = 0): Promise<void> {
  const wb = await buildExcelJSWorkbook(rawBody)
  await wb.csv.writeFile(filePath, { sheetId: wb.worksheets[sheetIndex]?.id })
}

export async function importCsvToWorkbookJson(filePath: string): Promise<string> {
  const wb = new ExcelJS.Workbook()
  await wb.csv.readFile(filePath)
  return excelJSWorkbookToJson(wb)
}

export { parseCellRef }
