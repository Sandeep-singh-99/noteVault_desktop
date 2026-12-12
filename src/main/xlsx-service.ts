import ExcelJS from 'exceljs'
import { createWriteStream } from 'fs'
import type {
  BorderEdge,
  CellFormat,
  ConditionalFormatting,
  DataValidation,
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
  if (numFmt === '$#,##0.00' || numFmt.includes('$')) return 'currency'
  if (numFmt === '0.00%' || numFmt.endsWith('%')) return 'percent'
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
        if (colMeta.width) col.width = Math.max(4, Math.round(colMeta.width / 7.5))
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

    if (sheetData.images?.length) {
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

export async function buildXlsxBuffer(rawBody: string): Promise<Buffer> {
  const workbook = await buildExcelJSWorkbook(rawBody)
  const out = await workbook.xlsx.writeBuffer()
  return Buffer.isBuffer(out) ? out : Buffer.from(out)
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
    ws.eachRow({ includeEmpty: false }, (row, rowNum) => {
      if (row.height || row.hidden || row.outlineLevel) {
        rowMeta[rowNum - 1] = {
          ...(row.height ? { height: Math.round(row.height / 0.75) } : {}),
          ...(row.hidden ? { hidden: true } : {}),
          ...(row.outlineLevel ? { outlineLevel: row.outlineLevel } : {})
        }
      }
    })

    const tables: SheetTable[] = []
    const wsTables = (ws as unknown as { tables?: Record<string, { table?: { name: string; displayName?: string; ref: string; headerRow?: boolean; totalsRow?: boolean; columns?: Array<{ name: string; totalsRowFunction?: string; filterButton?: boolean }> } }> }).tables
    if (wsTables) {
      for (const tblWrapper of Object.values(wsTables)) {
        const t = tblWrapper.table
        if (!t) continue
        tables.push({
          id: crypto.randomUUID(),
          name: t.name,
          displayName: t.displayName,
          ref: t.ref,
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
        tl: { col: number; row: number }
        br?: { col: number; row: number }
        ext?: { width: number; height: number }
      }
      images.push({
        id: crypto.randomUUID(),
        imageId: mediaId,
        tl: { col: rangeObj.tl.col, row: rangeObj.tl.row },
        br: rangeObj.br ? { col: rangeObj.br.col, row: rangeObj.br.row } : undefined,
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
      rows: Math.min(200, maxRow + 5),
      cols: Math.min(50, maxCol + 2),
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
  return excelJSWorkbookToJson(wb)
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
      rows: Math.min(200, maxRow + 5),
      cols: Math.min(50, maxCol + 2),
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
