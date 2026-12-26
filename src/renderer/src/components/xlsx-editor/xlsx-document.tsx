import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { Check, ChevronDown, Eraser, ExternalLink, Eye, FileSpreadsheet, Lock, Pencil, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { XlsxDialogs, type XlsxDialogType } from './xlsx-dialogs'
import { XlsxRibbon, type BorderPreset, type FormulaPreset, type FreezeMode } from './xlsx-ribbon'
import { rowLowerBound, sheetRowWindow, type SheetRow } from './xlsx-row-window'
import {
  FORMULA_CATALOG,
  autoFillCells,
  cellRef,
  colIndexToLetter,
  createSheet,
  createTemplateSheet,
  duplicateSheetRow,
  evaluateCell,
  evaluateConditionalStyle,
  exportRangeToMarkdown,
  exportSheetToCsv,
  formatCellDisplay,
  formatRangeRef,
  getMergeMaster,
  getSheetFreeze,
  importCsvToSheet,
  importMarkdownTable,
  mergeRange,
  parseRangeRef,
  parseCellRef,
  parseWorkbook,
  removeDuplicateRows,
  resolveListOptions,
  serializeWorkbook,
  spliceSheetCols,
  spliceSheetRows,
  textToColumns,
  unmergeRange,
  validateCellInput,
  type BorderEdge,
  type BorderStyle,
  type CellBorders,
  type CellFormat,
  type SheetChart,
  type SheetTemplateKey,
  type XlsxCell,
  type XlsxSheet,
  type XlsxWorkbook
} from './xlsx-workbook'

interface XlsxDocumentProps {
  noteId: string
  heading: ReactNode
  value: string
  readOnly?: boolean
  onChange: (value: string) => void
}

interface CellCoord {
  row: number
  col: number
}

function normalizeBounds(a: CellCoord, b: CellCoord) {
  return {
    minR: Math.min(a.row, b.row),
    maxR: Math.max(a.row, b.row),
    minC: Math.min(a.col, b.col),
    maxC: Math.max(a.col, b.col)
  }
}

function borderEdgeCss(edge?: BorderEdge): string | undefined {
  if (!edge) return undefined
  const width = edge.style === 'thick' ? '3px' : edge.style === 'medium' ? '2px' : '1px'
  const line =
    edge.style === 'dotted'
      ? 'dotted'
      : edge.style === 'dashDot' || edge.style === 'mediumDashed'
        ? 'dashed'
        : edge.style === 'double'
          ? 'double'
          : 'solid'
  return `${width} ${line} ${edge.color || '#334155'}`
}

export function XlsxDocument({
  noteId,
  heading,
  value,
  readOnly,
  onChange
}: XlsxDocumentProps): JSX.Element {
  const workbook = useMemo(() => parseWorkbook(value), [value])
  const visibleSheets = useMemo(
    () => workbook.sheets.filter((s) => (s.state ?? 'visible') === 'visible'),
    [workbook.sheets]
  )
  const hiddenSheets = useMemo(
    () => workbook.sheets.filter((s) => s.state === 'hidden' || s.state === 'veryHidden'),
    [workbook.sheets]
  )

  const [activeSheetId, setActiveSheetId] = useState<string>(
    visibleSheets[0]?.id ?? workbook.sheets[0]?.id ?? ''
  )
  const [anchorCell, setAnchorCell] = useState<CellCoord>({ row: 0, col: 0 })
  const [focusCell, setFocusCell] = useState<CellCoord>({ row: 0, col: 0 })
  const [selecting, setSelecting] = useState(false)
  const [editingRef, setEditingRef] = useState<string | null>(null)
  const [renamingSheetId, setRenamingSheetId] = useState<string | null>(null)
  const [findQuery, setFindQuery] = useState('')
  const [activeDialog, setActiveDialog] = useState<XlsxDialogType>(null)
  const [colFilters, setColFilters] = useState<Record<number, string>>({})
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set())
  const [formatPainterStyle, setFormatPainterStyle] = useState<CellFormat | null>(null)
  const [fillDragging, setFillDragging] = useState(false)
  const [formulaFocused, setFormulaFocused] = useState(false)
  const [dragSheetId, setDragSheetId] = useState<string | null>(null)
  const [history, setHistory] = useState<{ past: string[]; future: string[] }>({
    past: [],
    future: []
  })
  const gridRef = useRef<HTMLDivElement>(null)
  const [gridHeight, setGridHeight] = useState(440)
  const [scrollTop, setScrollTop] = useState(0)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const activeSheet =
    visibleSheets.find((s) => s.id === activeSheetId) ?? visibleSheets[0] ?? workbook.sheets[0]
  const activeRef = cellRef(anchorCell.row, anchorCell.col)
  const activeCell = activeSheet?.cells[activeRef]
  const bounds = normalizeBounds(anchorCell, focusCell)
  const isMultiSelect = bounds.minR !== bounds.maxR || bounds.minC !== bounds.maxC
  const selectionLabel = isMultiSelect ? formatRangeRef(bounds) : activeRef
  const effectiveReadOnly = Boolean(readOnly || activeSheet?.protection?.protected)
  const freeze = activeSheet ? getSheetFreeze(activeSheet) : { xSplit: 0, ySplit: 0 }
  const isFrozen = freeze.xSplit > 0 || freeze.ySplit > 0
  const isSplit = activeSheet?.views?.[0]?.state === 'split'
  const zoomScale = activeSheet?.views?.[0]?.zoomScale ?? 100
  const showGridLines =
    activeSheet?.properties?.showGridLines ?? activeSheet?.views?.[0]?.showGridLines ?? true

  useEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const observer = new ResizeObserver(() => setGridHeight(grid.clientHeight))
    observer.observe(grid)
    return () => observer.disconnect()
  }, [])

  const sheetRows = useMemo(() => {
    if (!activeSheet) return []
    const filters = activeSheet.autoFilter
      ? Object.entries(colFilters).filter(([, value]) => value)
      : []
    const rows: SheetRow[] = []
    let start = 0
    for (let index = 0; index < activeSheet.rows; index++) {
      const meta = activeSheet.rowMeta?.[index]
      if (
        meta?.hidden ||
        (index > 0 &&
          !filters.every(([col, value]) =>
            evaluateCell(
              cellRef(index, Number(col)),
              activeSheet,
              new Set(),
              workbook.definedNames,
              workbook.sheets
            )
              .toLowerCase()
              .includes(value.toLowerCase())
          ))
      )
        continue
      const end =
        start + Math.max(28, meta?.height ?? activeSheet.properties?.defaultRowHeight ?? 28)
      rows.push({ index, start, end })
      start = end
    }
    return rows
  }, [activeSheet, colFilters, workbook.definedNames])

  const isMergedSelection = useMemo(() => {
    if (!activeSheet) return false
    return !!getMergeMaster(anchorCell.row, anchorCell.col, activeSheet.merges)
  }, [activeSheet, anchorCell.row, anchorCell.col])

  const selectionSummary = useMemo(() => {
    if (!activeSheet) return { count: 0, sum: 0, avg: 0, min: 0, max: 0 }
    let count = 0
    let sum = 0
    let min = Infinity
    let max = -Infinity
    const recordVal = (val: string): void => {
      if (val === '') return
      const num = Number(val)
      if (!Number.isFinite(num)) return
      count++
      sum += num
      if (num < min) min = num
      if (num > max) max = num
    }
    const cellCount = (bounds.maxR - bounds.minR + 1) * (bounds.maxC - bounds.minC + 1)
    if (cellCount > 1000) {
      for (const ref of Object.keys(activeSheet.cells)) {
        const coord = parseCellRef(ref)
        if (!coord) continue
        if (
          coord.row < bounds.minR ||
          coord.row > bounds.maxR ||
          coord.col < bounds.minC ||
          coord.col > bounds.maxC
        ) {
          continue
        }
        recordVal(
          evaluateCell(ref, activeSheet, new Set(), workbook.definedNames, workbook.sheets)
        )
      }
    } else {
      for (let r = bounds.minR; r <= bounds.maxR; r++) {
        for (let c = bounds.minC; c <= bounds.maxC; c++) {
          recordVal(
            evaluateCell(
              cellRef(r, c),
              activeSheet,
              new Set(),
              workbook.definedNames,
              workbook.sheets
            )
          )
        }
      }
    }
    return {
      count,
      sum: Number(sum.toFixed(4)),
      avg: count ? Number((sum / count).toFixed(4)) : 0,
      min: count ? min : 0,
      max: count ? max : 0
    }
  }, [activeSheet, bounds.minR, bounds.maxR, bounds.minC, bounds.maxC, workbook.definedNames, workbook.sheets])

  function commitWorkbook(next: XlsxWorkbook): void {
    if (readOnly) return
    const serialized = serializeWorkbook(next)
    if (serialized === value) return
    const keepPast = value.length > 200_000 ? 14 : 39
    setHistory((prev) => ({
      past: [...prev.past.slice(-keepPast), value],
      future: []
    }))
    onChange(serialized)
  }

  function handleUndo(): void {
    if (readOnly || history.past.length === 0) return
    const previous = history.past[history.past.length - 1]
    setHistory((prev) => ({
      past: prev.past.slice(0, -1),
      future: [value, ...prev.future.slice(0, 39)]
    }))
    onChange(previous)
  }

  function handleRedo(): void {
    if (readOnly || history.future.length === 0) return
    const next = history.future[0]
    setHistory((prev) => ({
      past: [...prev.past.slice(-39), value],
      future: prev.future.slice(1)
    }))
    onChange(next)
  }

  function updateActiveSheet(updater: (sheet: XlsxSheet) => XlsxSheet): void {
    if (!activeSheet || effectiveReadOnly) return
    commitWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updater(s) : s))
    })
  }

  function updateCell(ref: string, updater: (prev?: XlsxCell) => XlsxCell | undefined): void {
    updateActiveSheet((sheet) => {
      const nextCells = { ...sheet.cells }
      const updated = updater(nextCells[ref])
      if (!updated) delete nextCells[ref]
      else nextCells[ref] = updated
      return { ...sheet, cells: nextCells }
    })
  }

  function setCellValue(ref: string, nextValue: string): void {
    const existing = activeSheet?.cells[ref]
    if (existing?.dataValidation) {
      const check = validateCellInput(
        nextValue,
        existing.dataValidation,
        activeSheet,
        workbook.definedNames,
        workbook.sheets
      )
      if (!check.valid && existing.dataValidation.showErrorMessage !== false) {
        toast.error(check.message || 'Data validation failed')
      }
    }
    updateActiveSheet((sheet) => {
      const prev = sheet.cells[ref]
      const nextCells = { ...sheet.cells }
      if (!nextValue && !prev?.f && !prev?.note && !prev?.dataValidation) {
        delete nextCells[ref]
      } else {
        const lower = nextValue.trim().toUpperCase()
        const isErr = /^#(N\/A|REF!|NAME\?|DIV\/0!|NULL!|VALUE!|NUM!)$/.test(lower)
        const isBool = lower === 'TRUE' || lower === 'FALSE'
        nextCells[ref] = {
          ...prev,
          v: nextValue,
          t: isErr ? 'error' : isBool ? 'boolean' : nextValue.startsWith('=') ? 'formula' : undefined,
          error: isErr ? lower : undefined
        }
      }
      return { ...sheet, cells: nextCells }
    })
  }

  function updateSelectionFormat(patch: Partial<CellFormat>): void {
    updateActiveSheet((sheet) => {
      const nextCells = { ...sheet.cells }
      for (let r = bounds.minR; r <= bounds.maxR; r++) {
        for (let c = bounds.minC; c <= bounds.maxC; c++) {
          const ref = cellRef(r, c)
          const existing = nextCells[ref] ?? { v: '' }
          nextCells[ref] = { ...existing, f: { ...existing.f, ...patch } }
        }
      }
      return { ...sheet, cells: nextCells }
    })
  }

  function applyBorderPreset(preset: BorderPreset, style: BorderStyle = 'thin'): void {
    updateActiveSheet((sheet) => {
      const nextCells = { ...sheet.cells }
      const edge: BorderEdge = { style, color: '#334155' }
      for (let r = bounds.minR; r <= bounds.maxR; r++) {
        for (let c = bounds.minC; c <= bounds.maxC; c++) {
          const ref = cellRef(r, c)
          const existing = nextCells[ref] ?? { v: '' }
          let border: CellBorders | undefined
          if (preset === 'all') {
            border = { top: edge, bottom: edge, left: edge, right: edge }
          } else if (preset === 'outer') {
            border = {
              ...(r === bounds.minR ? { top: edge } : {}),
              ...(r === bounds.maxR ? { bottom: edge } : {}),
              ...(c === bounds.minC ? { left: edge } : {}),
              ...(c === bounds.maxC ? { right: edge } : {})
            }
          } else if (preset === 'bottom') {
            border = { ...existing.f?.border, bottom: edge }
          } else if (preset === 'top') {
            border = { ...existing.f?.border, top: edge }
          }
          nextCells[ref] = {
            ...existing,
            f: { ...existing.f, border: preset === 'none' ? undefined : border }
          }
        }
      }
      return { ...sheet, cells: nextCells }
    })
  }

  function clearSelectionFormat(): void {
    updateActiveSheet((sheet) => {
      const nextCells = { ...sheet.cells }
      for (let r = bounds.minR; r <= bounds.maxR; r++) {
        for (let c = bounds.minC; c <= bounds.maxC; c++) {
          const ref = cellRef(r, c)
          const existing = nextCells[ref]
          if (!existing) continue
          if (!existing.v) delete nextCells[ref]
          else nextCells[ref] = { v: existing.v }
        }
      }
      return { ...sheet, cells: nextCells }
    })
  }

  function insertFormula(fnName: FormulaPreset): void {
    const presets: Partial<Record<FormulaPreset, string>> = {
      IF: `=IF(${activeRef}>0,"Yes","No")`,
      IFERROR: '=IFERROR(A1/B1,0)',
      ROUND: '=ROUND(A1,2)',
      ABS: '=ABS(A1)',
      TODAY: '=TODAY()',
      UPPER: '=UPPER(A1)',
      LOWER: '=LOWER(A1)',
      LEN: '=LEN(A1)',
      CONCAT: '=CONCAT(A1,B1)',
      TEXTJOIN: '=TEXTJOIN(", ",TRUE,A1:A5)',
      SUMIF: '=SUMIF(A1:A5,">0",B1:B5)',
      COUNTIF: '=COUNTIF(A1:A5,">0")',
      VLOOKUP: '=VLOOKUP(A1,B1:C5,2,FALSE)',
      XLOOKUP: '=XLOOKUP(A1,B1:B5,C1:C5,"Not found")'
    }
    if (presets[fnName]) {
      setCellValue(activeRef, presets[fnName])
      setEditingRef(activeRef)
      return
    }
    const range = isMultiSelect
      ? selectionLabel
      : anchorCell.row > 0
        ? `${colIndexToLetter(anchorCell.col)}1:${colIndexToLetter(anchorCell.col)}${anchorCell.row}`
        : 'A1:A5'
    const targetRef = isMultiSelect ? cellRef(bounds.maxR + 1, bounds.minC) : activeRef
    setCellValue(targetRef, `=${fnName}(${range})`)
    setEditingRef(targetRef)
  }

  function sortByColumn(dir: 'asc' | 'desc'): void {
    if (!activeSheet || effectiveReadOnly) return
    const colIdx = anchorCell.col
    updateActiveSheet((sheet) => {
      const dataRows: Record<number, XlsxCell>[] = []
      for (let r = 1; r < sheet.rows; r++) {
        const rowMap: Record<number, XlsxCell> = {}
        let hasAny = false
        for (let c = 0; c < sheet.cols; c++) {
          const cell = sheet.cells[cellRef(r, c)]
          if (cell) {
            rowMap[c] = cell
            hasAny = true
          }
        }
        if (hasAny) dataRows.push(rowMap)
      }
      dataRows.sort((a, b) => {
        const av = a[colIdx]?.v ?? ''
        const bv = b[colIdx]?.v ?? ''
        const an = Number(av)
        const bn = Number(bv)
        const cmp =
          av !== '' && bv !== '' && Number.isFinite(an) && Number.isFinite(bn)
            ? an - bn
            : av.localeCompare(bv)
        return dir === 'asc' ? cmp : -cmp
      })

      const nextCells: Record<string, XlsxCell> = {}
      for (let c = 0; c < sheet.cols; c++) {
        const headerCell = sheet.cells[cellRef(0, c)]
        if (headerCell) nextCells[cellRef(0, c)] = headerCell
      }
      dataRows.forEach((rowMap, idx) => {
        for (const [cStr, cell] of Object.entries(rowMap)) {
          nextCells[cellRef(idx + 1, Number(cStr))] = cell
        }
      })
      return { ...sheet, cells: nextCells }
    })
  }

  function handleFreezeMode(mode: FreezeMode): void {
    updateActiveSheet((sheet) => {
      const current = sheet.views?.[0] ?? {}
      if (mode === 'unfreeze') {
        return {
          ...sheet,
          freezeHeader: false,
          views: [{ ...current, state: 'normal', xSplit: 0, ySplit: 0 }]
        }
      }
      const xSplit = mode === 'first-col' ? 1 : mode === 'selection' ? anchorCell.col : 0
      const ySplit = mode === 'top-row' ? 1 : mode === 'selection' ? anchorCell.row : 0
      return {
        ...sheet,
        freezeHeader: ySplit >= 1,
        views: [{ ...current, state: 'frozen', xSplit, ySplit }]
      }
    })
  }

  function handleToggleSplit(): void {
    updateActiveSheet((sheet) => {
      const current = sheet.views?.[0] ?? {}
      if (current.state === 'split') {
        return { ...sheet, views: [{ ...current, state: 'normal', xSplit: 0, ySplit: 0 }] }
      }
      return {
        ...sheet,
        views: [
          {
            ...current,
            state: 'split',
            xSplit: Math.max(1, anchorCell.col),
            ySplit: Math.max(1, anchorCell.row),
            topLeftCell: activeRef
          }
        ]
      }
    })
  }

  function handleToggleMerge(): void {
    updateActiveSheet((sheet) => {
      if (isMergedSelection) return unmergeRange(sheet, bounds)
      return mergeRange(sheet, bounds)
    })
  }

  function handleToggleAutoFilter(): void {
    updateActiveSheet((sheet) => {
      if (sheet.autoFilter) {
        setColFilters({})
        return { ...sheet, autoFilter: undefined }
      }
      const range = isMultiSelect ? selectionLabel : `A1:${colIndexToLetter(sheet.cols - 1)}1`
      return { ...sheet, autoFilter: range }
    })
  }

  function handleGroupRow(delta: 1 | -1): void {
    updateActiveSheet((sheet) => {
      const nextRowMeta = { ...(sheet.rowMeta ?? {}) }
      for (let r = bounds.minR; r <= bounds.maxR; r++) {
        const prev = nextRowMeta[r] ?? {}
        const level = Math.max(0, Math.min(7, (prev.outlineLevel ?? 0) + delta))
        nextRowMeta[r] = { ...prev, outlineLevel: level }
      }
      return { ...sheet, rowMeta: nextRowMeta }
    })
  }

  function handleGroupCol(delta: 1 | -1): void {
    updateActiveSheet((sheet) => {
      const nextCols = { ...(sheet.columns ?? {}) }
      for (let c = bounds.minC; c <= bounds.maxC; c++) {
        const prev = nextCols[c] ?? {}
        const level = Math.max(0, Math.min(7, (prev.outlineLevel ?? 0) + delta))
        nextCols[c] = { ...prev, outlineLevel: level }
      }
      return { ...sheet, columns: nextCols }
    })
  }

  async function handleImportXlsx(streaming = false): Promise<void> {
    if (window.api?.xlsx?.importFile) {
      const res = await window.api.xlsx.importFile({ streaming })
      if (res.canceled) return
      if (!res.ok || !res.json) {
        toast.error(res.error || 'Failed to import .xlsx')
        return
      }
      commitWorkbook(parseWorkbook(res.json))
      toast.success(streaming ? 'Imported .xlsx (streaming)' : 'Imported .xlsx')
      return
    }
    fileInputRef.current?.click()
  }

  async function handleExportXlsx(streaming = false): Promise<void> {
    const rawBody = serializeWorkbook(workbook)
    if (window.api?.xlsx?.exportFile) {
      const res = await window.api.xlsx.exportFile({
        rawBody,
        defaultName: `${workbook.properties?.title || 'workbook'}.xlsx`,
        streaming
      })
      if (res.canceled) return
      if (!res.ok) {
        toast.error(res.error || 'Failed to export .xlsx')
        return
      }
      toast.success(streaming ? 'Exported .xlsx (streaming)' : 'Exported .xlsx')
      return
    }
    toast.info('Native .xlsx export requires desktop mode; exporting .csv instead')
    void handleExportCsv()
  }

  async function handleImportCsv(): Promise<void> {
    if (window.api?.xlsx?.importCsv) {
      const res = await window.api.xlsx.importCsv()
      if (res.canceled) return
      if (!res.ok || !res.json) {
        toast.error(res.error || 'Failed to import .csv')
        return
      }
      commitWorkbook(parseWorkbook(res.json))
      toast.success('Imported .csv')
      return
    }
    fileInputRef.current?.click()
  }

  async function handleExportCsv(): Promise<void> {
    if (!activeSheet) return
    if (window.api?.xlsx?.exportCsv) {
      const sheetIndex = workbook.sheets.findIndex((s) => s.id === activeSheet.id)
      const res = await window.api.xlsx.exportCsv({
        rawBody: serializeWorkbook(workbook),
        sheetIndex: Math.max(0, sheetIndex),
        defaultName: `${activeSheet.name || 'sheet'}.csv`
      })
      if (res.canceled) return
      if (!res.ok) {
        toast.error(res.error || 'Failed to export .csv')
        return
      }
      toast.success('Exported .csv')
      return
    }
    const csv = exportSheetToCsv(activeSheet, workbook.definedNames)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${activeSheet.name || 'sheet'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleBrowserFileInput(file: File): void {
    if (file.name.toLowerCase().endsWith('.csv')) {
      void file.text().then((text) => {
        const importedSheet = importCsvToSheet(text, file.name.replace(/\.csv$/i, ''))
        commitWorkbook({ ...workbook, sheets: [...workbook.sheets, importedSheet] })
        setActiveSheetId(importedSheet.id)
        toast.success('Imported CSV sheet')
      })
    } else if (file.name.toLowerCase().endsWith('.xlsx') && window.api?.xlsx?.importBuffer) {
      void file.arrayBuffer().then(async (buf) => {
        const res = await window.api!.xlsx!.importBuffer(new Uint8Array(buf))
        if (res.ok && res.json) {
          commitWorkbook(parseWorkbook(res.json))
          toast.success('Imported .xlsx')
        }
      })
    }
  }

  function handleImageSelected(file: File): void {
    const ext = file.type.includes('png') ? 'png' : file.type.includes('gif') ? 'gif' : 'jpeg'
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = String(reader.result ?? '')
      if (!base64) return
      const mediaId = crypto.randomUUID()
      commitWorkbook({
        ...workbook,
        media: [...(workbook.media ?? []), { id: mediaId, name: file.name, extension: ext, base64 }],
        sheets: workbook.sheets.map((s) =>
          s.id === activeSheet.id
            ? {
                ...s,
                images: [
                  ...(s.images ?? []),
                  {
                    id: crypto.randomUUID(),
                    imageId: mediaId,
                    tl: { col: anchorCell.col, row: anchorCell.row },
                    ext: { width: 200, height: 140 }
                  }
                ]
              }
            : s
        )
      })
    }
    reader.readAsDataURL(file)
  }

  function autoFitCol(colIdx: number): void {
    if (!activeSheet || effectiveReadOnly) return
    let maxLen = 4
    for (let r = 0; r < activeSheet.rows; r++) {
      const val = evaluateCell(
        cellRef(r, colIdx),
        activeSheet,
        new Set(),
        workbook.definedNames,
        workbook.sheets
      )
      if (val.length > maxLen) maxLen = val.length
    }
    const width = Math.max(64, Math.min(280, maxLen * 8 + 20))
    updateActiveSheet((sheet) => ({
      ...sheet,
      columns: { ...(sheet.columns ?? {}), [colIdx]: { ...(sheet.columns?.[colIdx] ?? {}), width } }
    }))
  }

  function handleRemoveDuplicates(): void {
    if (!activeSheet || effectiveReadOnly) return
    const { sheet, removed } = removeDuplicateRows(activeSheet, bounds)
    if (removed === 0) {
      toast.info('No duplicate rows found in selection')
      return
    }
    updateActiveSheet(() => sheet)
    toast.success(`Removed ${removed} duplicate row(s)`)
  }

  function handleTextToColumns(): void {
    if (!activeSheet || effectiveReadOnly) return
    updateActiveSheet((s) => textToColumns(s, anchorCell.col, bounds.minR, bounds.maxR, ','))
    toast.success('Split comma-delimited text into columns')
  }

  async function handleCopyMarkdown(): Promise<void> {
    if (!activeSheet) return
    const md = exportRangeToMarkdown(activeSheet, bounds, workbook.definedNames, workbook.sheets)
    await navigator.clipboard.writeText(md)
    toast.success('Copied selection as Markdown table')
  }

  async function handlePasteMarkdown(): Promise<void> {
    if (!activeSheet || effectiveReadOnly) return
    try {
      const text = await navigator.clipboard.readText()
      if (!text.includes('|')) {
        toast.error('Clipboard does not contain a Markdown table')
        return
      }
      updateActiveSheet((s) => importMarkdownTable(s, anchorCell.row, anchorCell.col, text))
      toast.success('Imported Markdown table')
    } catch {
      toast.error('Clipboard read not available')
    }
  }

  function handleInsertTemplate(key: SheetTemplateKey): void {
    if (readOnly) return
    const next = createTemplateSheet(key)
    commitWorkbook({ ...workbook, sheets: [...workbook.sheets, next] })
    setActiveSheetId(next.id)
    setAnchorCell({ row: 0, col: 0 })
    setFocusCell({ row: 0, col: 0 })
  }

  function duplicateSheet(id: string): void {
    if (readOnly) return
    const src = workbook.sheets.find((s) => s.id === id)
    if (!src) return
    const copy: XlsxSheet = {
      ...structuredClone(src),
      id: crypto.randomUUID(),
      name: `${src.name} (Copy)`
    }
    commitWorkbook({ ...workbook, sheets: [...workbook.sheets, copy] })
    setActiveSheetId(copy.id)
  }

  function reorderSheet(fromId: string, toId: string): void {
    if (readOnly || fromId === toId) return
    const fromIdx = workbook.sheets.findIndex((s) => s.id === fromId)
    const toIdx = workbook.sheets.findIndex((s) => s.id === toId)
    if (fromIdx < 0 || toIdx < 0) return
    const next = [...workbook.sheets]
    const [moved] = next.splice(fromIdx, 1)
    next.splice(toIdx, 0, moved)
    commitWorkbook({ ...workbook, sheets: next })
  }

  function startColResize(colIdx: number, startX: number): void {
    const initialW = activeSheet?.columns?.[colIdx]?.width ?? 104
    const onMove = (ev: MouseEvent) => {
      const nextW = Math.max(48, Math.min(420, initialW + (ev.clientX - startX)))
      updateActiveSheet((sheet) => ({
        ...sheet,
        columns: { ...(sheet.columns ?? {}), [colIdx]: { ...(sheet.columns?.[colIdx] ?? {}), width: nextW } }
      }))
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  function startRowResize(rowIdx: number, startY: number): void {
    const initialH = activeSheet?.rowMeta?.[rowIdx]?.height ?? activeSheet?.properties?.defaultRowHeight ?? 28
    const onMove = (ev: MouseEvent) => {
      const nextH = Math.max(22, Math.min(180, initialH + (ev.clientY - startY)))
      updateActiveSheet((sheet) => ({
        ...sheet,
        rowMeta: { ...(sheet.rowMeta ?? {}), [rowIdx]: { ...(sheet.rowMeta?.[rowIdx] ?? {}), height: nextH } }
      }))
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  function copySelection(): void {
    if (!activeSheet) return
    const rows: string[] = []
    for (let r = bounds.minR; r <= bounds.maxR; r++) {
      const cols: string[] = []
      for (let c = bounds.minC; c <= bounds.maxC; c++) {
        cols.push(evaluateCell(cellRef(r, c), activeSheet, new Set(), workbook.definedNames))
      }
      rows.push(cols.join('\t'))
    }
    void navigator.clipboard.writeText(rows.join('\n'))
  }

  async function pasteAtSelection(): Promise<void> {
    if (effectiveReadOnly || !activeSheet) return
    try {
      const text = await navigator.clipboard.readText()
      if (!text) return
      const lines = text.replace(/\r\n?/g, '\n').split('\n')
      updateActiveSheet((sheet) => {
        const nextCells = { ...sheet.cells }
        let neededRows = sheet.rows
        let neededCols = sheet.cols
        lines.forEach((line, rOffset) => {
          const cols = line.split('\t')
          cols.forEach((val, cOffset) => {
            const r = anchorCell.row + rOffset
            const c = anchorCell.col + cOffset
            if (r + 1 > neededRows) neededRows = r + 1
            if (c + 1 > neededCols) neededCols = c + 1
            const ref = cellRef(r, c)
            const existing = nextCells[ref]
            nextCells[ref] = { ...existing, v: val }
          })
        })
        return { ...sheet, rows: neededRows, cols: neededCols, cells: nextCells }
      })
    } catch {
      // Clipboard read not available.
    }
  }

  function addSheet(): void {
    if (readOnly) return
    const next = createSheet(`Sheet${workbook.sheets.length + 1}`)
    commitWorkbook({ ...workbook, sheets: [...workbook.sheets, next] })
    setActiveSheetId(next.id)
    setAnchorCell({ row: 0, col: 0 })
    setFocusCell({ row: 0, col: 0 })
  }

  function deleteSheet(id: string): void {
    if (readOnly || workbook.sheets.length <= 1) return
    const remaining = workbook.sheets.filter((s) => s.id !== id)
    commitWorkbook({ ...workbook, sheets: remaining })
    if (activeSheet?.id === id && remaining[0]) {
      setActiveSheetId(remaining[0].id)
    }
  }

  function renameSheet(id: string, name: string): void {
    const clean = name.trim()
    setRenamingSheetId(null)
    if (!clean || readOnly) return
    commitWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === id ? { ...s, name: clean } : s))
    })
  }

  function moveSelection(dRow: number, dCol: number): void {
    if (!activeSheet) return
    const next = {
      row: Math.max(0, Math.min(activeSheet.rows - 1, anchorCell.row + dRow)),
      col: Math.max(0, Math.min(activeSheet.cols - 1, anchorCell.col + dCol))
    }
    setAnchorCell(next)
    setFocusCell(next)
    const row = sheetRows[rowLowerBound(sheetRows, (item) => item.index >= next.row)]
    const grid = gridRef.current
    if (grid && row?.index === next.row && next.row >= freeze.ySplit) {
      const scale = zoomScale / 100
      const top = row.start * scale
      const bottom = (row.end + 28) * scale
      if (top < grid.scrollTop) grid.scrollTop = top
      else if (bottom > grid.scrollTop + grid.clientHeight)
        grid.scrollTop = bottom - grid.clientHeight
    }
  }

  function handleCellKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    row: number,
    col: number
  ): void {
    if (event.key === 'Enter') {
      event.preventDefault()
      setEditingRef(null)
      moveSelection(1, 0)
    } else if (event.key === 'Tab') {
      event.preventDefault()
      setEditingRef(null)
      moveSelection(0, event.shiftKey ? -1 : 1)
    } else if (event.key === 'Escape') {
      setEditingRef(null)
    } else if (event.key === 'F2' && !effectiveReadOnly) {
      event.preventDefault()
      setEditingRef(cellRef(row, col))
    } else if (event.key === 'F4' && editingRef) {
      event.preventDefault()
      const raw = activeCell?.v ?? ''
      if (raw.startsWith('=')) {
        const updated = raw.replace(/(\$?[A-Z]{1,3}\$?\d+)(?!.*\$?[A-Z]{1,3}\$?\d+)/i, (m) => {
          const parsed = parseCellRef(m)
          if (!parsed) return m
          const colL = colIndexToLetter(parsed.col)
          const rowN = parsed.row + 1
          if (m.startsWith('$') && m.includes(`$${rowN}`)) return `${colL}$${rowN}`
          if (!m.startsWith('$') && m.includes(`$${rowN}`)) return `$${colL}${rowN}`
          if (m.startsWith('$') && !m.includes(`$${rowN}`)) return `${colL}${rowN}`
          return `$${colL}$${rowN}`
        })
        setCellValue(editingRef, updated)
      }
    } else if (
      editingRef === null &&
      (event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight')
    ) {
      event.preventDefault()
      const step = event.ctrlKey || event.metaKey ? 10 : 1
      if (event.key === 'ArrowUp') moveSelection(-step, 0)
      if (event.key === 'ArrowDown') moveSelection(step, 0)
      if (event.key === 'ArrowLeft') moveSelection(0, -step)
      if (event.key === 'ArrowRight') moveSelection(0, step)
    } else if ((event.ctrlKey || event.metaKey) && editingRef === null) {
      const k = event.key.toLowerCase()
      if (k === 'z') {
        event.preventDefault()
        handleUndo()
      } else if (k === 'y') {
        event.preventDefault()
        handleRedo()
      } else if (k === 'c') {
        event.preventDefault()
        copySelection()
      } else if (k === 'v') {
        event.preventDefault()
        void pasteAtSelection()
      } else if (k === 'd' && !effectiveReadOnly) {
        event.preventDefault()
        const target =
          bounds.minR === bounds.maxR
            ? { ...bounds, maxR: Math.min(activeSheet.rows - 1, bounds.minR + 1) }
            : bounds
        updateActiveSheet((s) => autoFillCells(s, { ...bounds, maxR: bounds.minR }, target))
      } else if (k === 'r' && !effectiveReadOnly) {
        event.preventDefault()
        const target =
          bounds.minC === bounds.maxC
            ? { ...bounds, maxC: Math.min(activeSheet.cols - 1, bounds.minC + 1) }
            : bounds
        updateActiveSheet((s) => autoFillCells(s, { ...bounds, maxC: bounds.minC }, target))
      } else if (k === 'h' && !effectiveReadOnly) {
        event.preventDefault()
        setActiveDialog('find-replace')
      } else if (k === 'p') {
        event.preventDefault()
        window.print()
      }
    } else if (editingRef === null && event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      setEditingRef(cellRef(row, col))
    }
  }

  if (!activeSheet) return <></>
  const rowRanges = sheetRowWindow(
    sheetRows,
    scrollTop / (zoomScale / 100),
    gridHeight / (zoomScale / 100),
    freeze.ySplit,
    activeSheet.merges ?? [],
    editingRef ? parseCellRef(editingRef)?.row : undefined
  )
  const visibleRows = rowRanges.flatMap<SheetRow & { position: number } | { gap: number; key: string }>(
    ({ start, end }, rangeIndex) => [
      {
        gap: sheetRows[start].start - (sheetRows[(rowRanges[rangeIndex - 1]?.end ?? 0) - 1]?.end ?? 0),
        key: `gap-${start}`
      },
      ...sheetRows.slice(start, end).map((row, offset) => ({ ...row, position: start + offset }))
    ]
  )
  visibleRows.push({
    gap: (sheetRows.at(-1)?.end ?? 0) - (sheetRows[(rowRanges.at(-1)?.end ?? 0) - 1]?.end ?? 0),
    key: 'gap-end'
  })
  const spacer = (height: number, key: string): ReactNode =>
    height > 0 && (
      <tr key={key} className="vault-xlsx-row-spacer" aria-hidden="true">
        <td colSpan={activeSheet.cols + 1} style={{ height }} />
      </tr>
    )
  const findTerm = findQuery.trim().toLowerCase()
  const tableBoundsList = (activeSheet.tables ?? [])
    .map((t) => ({ table: t, bounds: parseRangeRef(t.ref) }))
    .filter((x): x is { table: NonNullable<XlsxSheet['tables']>[number]; bounds: NonNullable<ReturnType<typeof parseRangeRef>> } => !!x.bounds)

  const evalCache = new Map<string, string>()

  const colWidthAt = (c: number): number =>
    activeSheet.columns?.[c]?.hidden ? 0 : activeSheet.columns?.[c]?.width ?? 104
  const colOffsetPx = (col: number, colOff = 0): number => {
    const whole = Math.floor(Math.max(0, col))
    let x = 44
    for (let i = 0; i < whole; i++) x += colWidthAt(i)
    return x + (col - whole) * colWidthAt(whole) + colOff
  }
  const rowOffsetPx = (row: number, rowOff = 0): number => {
    const whole = Math.floor(Math.max(0, row))
    const r = sheetRows[Math.min(whole, sheetRows.length - 1)]
    if (!r) return 28 + row * 28 + rowOff
    return 28 + r.start + (row - whole) * (r.end - r.start) + rowOff
  }
  const contrastInk = (bg: string): string => {
    const hex = /^#([0-9a-f]{6})$/i.exec(bg.trim())
    if (!hex) return '#111827'
    const n = parseInt(hex[1], 16)
    const lum = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)
    return lum < 150 ? '#ffffff' : '#111827'
  }

  return (
    <article
      className="vault-xlsx-document"
      onMouseUp={() => {
        if (fillDragging && activeSheet && !effectiveReadOnly) {
          updateActiveSheet((s) => autoFillCells(s, { minR: anchorCell.row, maxR: anchorCell.row, minC: anchorCell.col, maxC: anchorCell.col }, bounds))
          setFillDragging(false)
        }
        if (selecting) setSelecting(false)
      }}
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleImageSelected(f)
          e.target.value = ''
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleBrowserFileInput(f)
          e.target.value = ''
        }}
      />

      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon" data-ext="xlsx">
            <FileSpreadsheet size={22} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>

        <div className="vault-pptx-header-cta flex items-center gap-2">
          {activeSheet.protection?.protected && (
            <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900">
              <Lock size={11} /> Protected
            </span>
          )}
          {window.api?.vault?.openNoteFile && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              title="Open .xlsx file in Excel"
              onClick={() => void window.api.vault.openNoteFile(noteId)}
            >
              <ExternalLink size={14} aria-hidden="true" />
              Open .xlsx
            </Button>
          )}
        </div>
      </header>

      <XlsxRibbon
        readOnly={effectiveReadOnly}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        isFrozen={isFrozen}
        isSplit={isSplit}
        isAutoFiltered={!!activeSheet.autoFilter}
        isProtected={!!activeSheet.protection?.protected}
        isMerged={isMergedSelection}
        isFormatPainterActive={formatPainterStyle !== null}
        zoomScale={zoomScale}
        findQuery={findQuery}
        activeFormat={activeCell?.f ?? {}}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onToggleFormatPainter={() =>
          setFormatPainterStyle((prev) => (prev ? null : { ...(activeCell?.f ?? {}) }))
        }
        onFormatChange={updateSelectionFormat}
        onApplyBorder={applyBorderPreset}
        onClearFormat={clearSelectionFormat}
        onInsertFormula={insertFormula}
        onSortColumn={sortByColumn}
        onFreezeMode={handleFreezeMode}
        onToggleSplit={handleToggleSplit}
        onToggleAutoFilter={handleToggleAutoFilter}
        onToggleMerge={handleToggleMerge}
        onZoomChange={(zoom) =>
          updateActiveSheet((s) => ({
            ...s,
            views: [{ ...(s.views?.[0] ?? { state: 'normal' }), zoomScale: zoom }]
          }))
        }
        onFindChange={setFindQuery}
        onAddRow={() => updateActiveSheet((s) => ({ ...s, rows: s.rows + 5 }))}
        onInsertRow={() => updateActiveSheet((s) => spliceSheetRows(s, anchorCell.row, 0, 1))}
        onDeleteRow={() => updateActiveSheet((s) => spliceSheetRows(s, anchorCell.row, 1, 0))}
        onDuplicateRow={() => updateActiveSheet((s) => duplicateSheetRow(s, anchorCell.row, 1))}
        onAddCol={() => updateActiveSheet((s) => ({ ...s, cols: s.cols + 2 }))}
        onInsertCol={() => updateActiveSheet((s) => spliceSheetCols(s, anchorCell.col, 0, 1))}
        onDeleteCol={() => updateActiveSheet((s) => spliceSheetCols(s, anchorCell.col, 1, 0))}
        onGroupRow={handleGroupRow}
        onGroupCol={handleGroupCol}
        onInsertImage={() => imageInputRef.current?.click()}
        onOpenDialog={setActiveDialog}
        onImportXlsx={(streaming) => void handleImportXlsx(streaming)}
        onExportXlsx={(streaming) => void handleExportXlsx(streaming)}
        onImportCsv={() => void handleImportCsv()}
        onExportCsv={() => void handleExportCsv()}
        onRemoveDuplicates={handleRemoveDuplicates}
        onTextToColumns={handleTextToColumns}
        onCopyMarkdown={() => void handleCopyMarkdown()}
        onPasteMarkdown={() => void handlePasteMarkdown()}
        onInsertTemplate={handleInsertTemplate}
        onPrintSheet={() => window.print()}
      />

      <div className="vault-xlsx-formula-bar relative">
        <span className="vault-xlsx-cell-badge">{selectionLabel}</span>
        <span className="vault-xlsx-fx" aria-hidden="true">
          fx
        </span>
        <input
          type="text"
          aria-label={`Formula or value for ${activeRef}`}
          placeholder="Enter value or formula (e.g. =SUM(A1:A4), =XLOOKUP(A1,B1:B5,C1:C5))"
          value={activeCell?.v ?? ''}
          readOnly={effectiveReadOnly}
          onFocus={() => setFormulaFocused(true)}
          onBlur={() => setTimeout(() => setFormulaFocused(false), 150)}
          onChange={(e) => setCellValue(activeRef, e.target.value)}
        />
        {formulaFocused &&
          (activeCell?.v ?? '').startsWith('=') &&
          (() => {
            const q = (activeCell?.v ?? '').slice(1).split(/[+\-*/(,]/).pop()?.trim().toUpperCase() ?? ''
            const matches = q
              ? FORMULA_CATALOG.filter((f) => f.name.startsWith(q)).slice(0, 6)
              : []
            if (matches.length === 0) return null
            return (
              <div className="absolute left-20 top-full z-30 mt-0.5 w-72 rounded border border-border bg-popover p-1 shadow-md">
                {matches.map((m) => (
                  <button
                    key={m.name}
                    type="button"
                    className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs hover:bg-accent"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      setCellValue(activeRef, `=${m.name}(`)
                    }}
                  >
                    <span className="font-semibold">{m.name}</span>
                    <span className="text-[10px] text-muted-foreground">{m.sig}</span>
                  </button>
                ))}
              </div>
            )
          })()}
      </div>

      <div
        className="vault-xlsx-grid-wrap relative"
        ref={gridRef}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
        dir={activeSheet.views?.[0]?.rightToLeft ? 'rtl' : 'ltr'}
      >
        <table
          className="vault-xlsx-grid"
          aria-rowcount={sheetRows.length + 1}
          data-no-gridlines={!showGridLines || undefined}
          style={zoomScale !== 100 ? { zoom: `${zoomScale}%` } : undefined}
        >
          <thead>
            <tr aria-rowindex={1}>
              <th className="vault-xlsx-corner" aria-hidden="true" />
              {Array.from({ length: activeSheet.cols }, (_, colIdx) => {
                const colMeta = activeSheet.columns?.[colIdx]
                if (colMeta?.hidden) return null
                const width = colMeta?.width ?? 104
                return (
                  <th
                    key={colIdx}
                    style={{ width: `${width}px`, minWidth: `${width}px` }}
                    data-selected-col={
                      colIdx >= bounds.minC && colIdx <= bounds.maxC ? true : undefined
                    }
                    data-split-col={isSplit && colIdx === freeze.xSplit ? true : undefined}
                  >
                    <div className="relative flex h-full items-center justify-center px-1">
                      <span>{colIndexToLetter(colIdx)}</span>
                      {!!colMeta?.outlineLevel && (
                        <button
                          type="button"
                          className="ml-1 text-[10px] opacity-70 hover:opacity-100"
                          title="Toggle column group"
                          onClick={() => {
                            const key = `c:${colIdx}`
                            setCollapsedGroups((prev) => {
                              const next = new Set(prev)
                              if (next.has(key)) next.delete(key)
                              else next.add(key)
                              return next
                            })
                          }}
                        >
                          {collapsedGroups.has(`c:${colIdx}`) ? '+' : '−'}
                        </button>
                      )}
                      {!effectiveReadOnly && (
                        <span
                          className="vault-xlsx-col-resizer"
                          title="Drag to resize · Double-click to auto-fit"
                          onDoubleClick={(e) => {
                            e.stopPropagation()
                            autoFitCol(colIdx)
                          }}
                          onMouseDown={(e) => {
                            e.stopPropagation()
                            startColResize(colIdx, e.clientX)
                          }}
                        />
                      )}
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((entry) => {
              if ('gap' in entry) return spacer(entry.gap, entry.key)
              const { index: rowIdx, start, end, position } = entry
              const rMeta = activeSheet.rowMeta?.[rowIdx]
              const rowHeight = end - start
              const isFrozenRow = rowIdx < freeze.ySplit

              return (
                <tr
                  key={rowIdx}
                  aria-rowindex={position + 2}
                  style={{ height: `${rowHeight}px` }}
                  data-frozen-row={isFrozenRow || undefined}
                  data-split-row={isSplit && rowIdx === freeze.ySplit ? true : undefined}
                >
                  <th
                    scope="row"
                    data-selected-row={
                      rowIdx >= bounds.minR && rowIdx <= bounds.maxR ? true : undefined
                    }
                  >
                    <div className="relative flex h-full items-center justify-center">
                      <span>{rowIdx + 1}</span>
                      {!!rMeta?.outlineLevel && (
                        <button
                          type="button"
                          className="ml-0.5 text-[10px] opacity-70 hover:opacity-100"
                          title="Toggle row group"
                          onClick={() => {
                            const key = `r:${rowIdx}`
                            setCollapsedGroups((prev) => {
                              const next = new Set(prev)
                              if (next.has(key)) next.delete(key)
                              else next.add(key)
                              return next
                            })
                          }}
                        >
                          {collapsedGroups.has(`r:${rowIdx}`) ? '+' : '−'}
                        </button>
                      )}
                      {!effectiveReadOnly && (
                        <span
                          className="vault-xlsx-row-resizer"
                          onMouseDown={(e) => {
                            e.stopPropagation()
                            startRowResize(rowIdx, e.clientY)
                          }}
                        />
                      )}
                    </div>
                  </th>
                  {Array.from({ length: activeSheet.cols }, (_, colIdx) => {
                    if (activeSheet.columns?.[colIdx]?.hidden) return null
                    const ref = cellRef(rowIdx, colIdx)
                    const mergeInfo = getMergeMaster(rowIdx, colIdx, activeSheet.merges)
                    if (mergeInfo && mergeInfo.masterRef !== ref) {
                      return null
                    }
                    const colSpan = mergeInfo
                      ? mergeInfo.bounds.maxC - mergeInfo.bounds.minC + 1
                      : undefined
                    const rowSpan = mergeInfo
                      ? rowLowerBound(sheetRows, (row) => row.index > mergeInfo.bounds.maxR) -
                        rowLowerBound(sheetRows, (row) => row.index >= mergeInfo.bounds.minR)
                      : undefined

                    const cell = activeSheet.cells[ref]
                    const isAnchor = anchorCell.row === rowIdx && anchorCell.col === colIdx
                    const inRange =
                      rowIdx >= bounds.minR &&
                      rowIdx <= bounds.maxR &&
                      colIdx >= bounds.minC &&
                      colIdx <= bounds.maxC
                    const isEditing = editingRef === ref
                    const evaluated = evaluateCell(
                      ref,
                      activeSheet,
                      new Set(),
                      workbook.definedNames,
                      workbook.sheets,
                      evalCache
                    )
                    const display = isEditing
                      ? (cell?.v ?? '')
                      : formatCellDisplay(evaluated, cell?.f, cell?.t)
                    const isMatch =
                      !!findTerm &&
                      (evaluated.toLowerCase().includes(findTerm) ||
                        (cell?.v ?? '').toLowerCase().includes(findTerm))

                    const cfResult = evaluateConditionalStyle(rowIdx, colIdx, evaluated, activeSheet)
                    const effFmt = { ...cell?.f, ...cfResult.style }

                    // Check table styling
                    const inTable = tableBoundsList.find(
                      (tb) =>
                        rowIdx >= tb.bounds.minR &&
                        rowIdx <= tb.bounds.maxR &&
                        colIdx >= tb.bounds.minC &&
                        colIdx <= tb.bounds.maxC
                    )
                    const isTableHeader = inTable && inTable.table.headerRow !== false && rowIdx === inTable.bounds.minR
                    const isTableStripe =
                      inTable &&
                      inTable.table.style?.showRowStripes !== false &&
                      rowIdx > inTable.bounds.minR &&
                      (rowIdx - inTable.bounds.minR) % 2 === 1

                    const tdStyle: CSSProperties = {
                      backgroundColor: effFmt.bg
                        ? effFmt.bg
                        : isTableHeader
                          ? 'light-dark(#e0e7ff, #28395b)'
                          : isTableStripe
                            ? 'light-dark(#f8fafc, #27292e)'
                            : undefined,
                      color: effFmt.bg ? contrastInk(effFmt.bg) : undefined,
                      borderTop: borderEdgeCss(effFmt.border?.top),
                      borderRight: borderEdgeCss(effFmt.border?.right),
                      borderBottom: borderEdgeCss(effFmt.border?.bottom),
                      borderLeft: borderEdgeCss(effFmt.border?.left)
                    }

                    const textStyle: CSSProperties = {
                      fontFamily: effFmt.fontName || undefined,
                      fontSize: effFmt.fontSize ? `${effFmt.fontSize}pt` : undefined,
                      fontWeight: effFmt.bold || isTableHeader ? 700 : undefined,
                      fontStyle: effFmt.italic ? 'italic' : undefined,
                      textDecoration:
                        effFmt.underline && effFmt.strike
                          ? 'underline line-through'
                          : effFmt.underline
                            ? 'underline'
                            : effFmt.strike
                              ? 'line-through'
                              : undefined,
                      textAlign: (effFmt.align === 'fill' ? 'left' : effFmt.align) ?? undefined,
                      color: effFmt.color || (cell?.t === 'error' ? '#dc2626' : undefined),
                      whiteSpace: effFmt.wrapText ? 'normal' : 'nowrap'
                    }

                    const listOptions = resolveListOptions(
                      cell?.dataValidation,
                      activeSheet,
                      workbook.definedNames,
                      workbook.sheets,
                      evalCache
                    )

                    return (
                      <td
                        key={colIdx}
                        colSpan={colSpan}
                        rowSpan={rowSpan}
                        data-selected={isAnchor || undefined}
                        data-in-range={inRange && isMultiSelect ? true : undefined}
                        data-match={isMatch || undefined}
                        data-frozen-col={colIdx < freeze.xSplit || undefined}
                        style={tdStyle}
                        onMouseDown={(e) => {
                          if (formatPainterStyle && !effectiveReadOnly) {
                            updateCell(ref, (prev) => ({ ...(prev ?? { v: '' }), f: formatPainterStyle }))
                            setFormatPainterStyle(null)
                          }
                          if (e.shiftKey) {
                            setFocusCell({ row: rowIdx, col: colIdx })
                          } else {
                            setAnchorCell({ row: rowIdx, col: colIdx })
                            setFocusCell({ row: rowIdx, col: colIdx })
                            setSelecting(true)
                          }
                          if (editingRef && editingRef !== ref) setEditingRef(null)
                        }}
                        onMouseEnter={() => {
                          if (selecting || fillDragging) setFocusCell({ row: rowIdx, col: colIdx })
                        }}
                        onDoubleClick={() => {
                          if (!effectiveReadOnly) setEditingRef(ref)
                        }}
                      >
                        {cfResult.dataBarPercent !== undefined && (
                          <div
                            className="pointer-events-none absolute inset-y-0.5 left-0.5 opacity-25"
                            style={{
                              width: `${cfResult.dataBarPercent}%`,
                              backgroundColor: cfResult.dataBarColor || '#6366f1'
                            }}
                          />
                        )}
                        {cell?.note && (
                          <span
                            className="vault-xlsx-comment-dot"
                            title={typeof cell.note === 'string' ? cell.note : cell.note.text}
                            onClick={(e) => {
                              e.stopPropagation()
                              setAnchorCell({ row: rowIdx, col: colIdx })
                              setActiveDialog('comment')
                            }}
                          />
                        )}
                        {!isEditing && cell?.t === 'richText' && cell.richText?.length ? (
                          <div className="truncate px-1.5 text-[13px]" style={textStyle}>
                            {cell.richText.map((run, i) => (
                              <span
                                key={i}
                                style={{
                                  fontSize: run.font?.size ? `${run.font.size}pt` : undefined,
                                  fontWeight: run.font?.bold ? 700 : undefined,
                                  fontStyle: run.font?.italic ? 'italic' : undefined,
                                  textDecoration: run.font?.underline ? 'underline' : undefined,
                                  color: run.font?.color || undefined
                                }}
                              >
                                {run.text}
                              </span>
                            ))}
                          </div>
                        ) : !isEditing && cell?.t === 'hyperlink' && cell.hyperlink ? (
                          /^(?:https?:|mailto:)/i.test(cell.hyperlink.hyperlink.trim()) ? (
                            <a
                              href={cell.hyperlink.hyperlink}
                              target="_blank"
                              rel="noreferrer"
                              title={cell.hyperlink.tooltip || cell.hyperlink.hyperlink}
                              className="block truncate px-1.5 text-[13px] text-blue-600 underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {cell.hyperlink.text || cell.hyperlink.hyperlink}
                            </a>
                          ) : (
                            <span
                              className="block truncate px-1.5 text-[13px] text-muted-foreground"
                              title={cell.hyperlink.tooltip || cell.hyperlink.hyperlink}
                            >
                              {cell.hyperlink.text || cell.hyperlink.hyperlink}
                            </span>
                          )
                        ) : listOptions ? (
                          <CellDropdown
                            cellRefLabel={ref}
                            value={cell?.v ?? ''}
                            options={listOptions}
                            readOnly={effectiveReadOnly}
                            textStyle={textStyle}
                            hasCustomBg={!!effFmt.bg}
                            onSelect={() => {
                              setAnchorCell({ row: rowIdx, col: colIdx })
                              setFocusCell({ row: rowIdx, col: colIdx })
                            }}
                            onChange={(nextVal) => setCellValue(ref, nextVal)}
                            onEditDropdown={() => {
                              setAnchorCell({ row: rowIdx, col: colIdx })
                              setFocusCell({ row: rowIdx, col: colIdx })
                              setActiveDialog('data-validation')
                            }}
                          />
                        ) : (
                          <input
                            type="text"
                            value={display}
                            readOnly={effectiveReadOnly}
                            style={textStyle}
                            aria-label={`Cell ${ref}`}
                            onChange={(e) => {
                              setEditingRef(ref)
                              setCellValue(ref, e.target.value)
                            }}
                            onBlur={() => {
                              if (editingRef === ref) setEditingRef(null)
                            }}
                            onKeyDown={(e) => handleCellKeyDown(e, rowIdx, colIdx)}
                          />
                        )}
                        {activeSheet.autoFilter && rowIdx === 0 && (
                          <input
                            type="text"
                            placeholder="Filter…"
                            aria-label={`Filter column ${colIndexToLetter(colIdx)}`}
                            value={colFilters[colIdx] ?? ''}
                            onChange={(e) =>
                              setColFilters((prev) => ({ ...prev, [colIdx]: e.target.value }))
                            }
                            onClick={(e) => e.stopPropagation()}
                            className="mt-0.5 block w-full border-t border-border bg-muted/40 px-1 text-[10px] outline-none"
                          />
                        )}
                        {isAnchor && !effectiveReadOnly && (
                          <span
                            title="Drag to auto-fill series or formulas"
                            onMouseDown={(e) => {
                              e.stopPropagation()
                              setFillDragging(true)
                            }}
                            className="absolute -bottom-1 -right-1 z-10 h-2.5 w-2.5 cursor-crosshair rounded-[1px] border border-background bg-primary"
                          />
                        )}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>

        {/* Floating Sheet Images */}
        {(activeSheet.images ?? []).map((img) => {
          const media = workbook.media?.find((m) => m.id === img.imageId)
          if (!media) return null
          const left = colOffsetPx(img.tl.col, img.tl.colOff)
          const top = rowOffsetPx(img.tl.row, img.tl.rowOff)
          const width = img.br
            ? Math.max(24, colOffsetPx(img.br.col, img.br.colOff) - left)
            : img.ext?.width ?? 200
          const height = img.br
            ? Math.max(24, rowOffsetPx(img.br.row, img.br.rowOff) - top)
            : img.ext?.height ?? 140
          return (
            <img
              key={img.id}
              src={media.base64}
              alt={media.name || 'Worksheet image'}
              className="pointer-events-none absolute rounded border border-border shadow-sm"
              style={{
                left: `${left}px`,
                top: `${top}px`,
                width: `${width}px`,
                height: `${height}px`,
                objectFit: 'contain'
              }}
            />
          )
        })}

        {/* Floating Sheet Charts */}
        {(activeSheet.charts ?? []).map((chart) => (
          <SheetChartCard
            key={chart.id}
            chart={chart}
            sheet={activeSheet}
            workbook={workbook}
            evalCache={evalCache}
            left={colOffsetPx(chart.col, chart.colOff)}
            top={rowOffsetPx(chart.row, chart.rowOff)}
            readOnly={effectiveReadOnly}
            onDelete={() =>
              updateActiveSheet((s) => ({
                ...s,
                charts: (s.charts ?? []).filter((c) => c.id !== chart.id)
              }))
            }
          />
        ))}
      </div>

      <div className="vault-xlsx-footer-bar">
        <div className="vault-xlsx-sheets" role="tablist" aria-label="Workbook sheets">
          {visibleSheets.map((sheet) => {
            const isCurrent = sheet.id === activeSheet.id
            const tabColor = sheet.properties?.tabColor
            return (
              <div
                key={sheet.id}
                className="vault-xlsx-sheet-tab"
                data-active={isCurrent || undefined}
                draggable={!readOnly}
                onDragStart={() => setDragSheetId(sheet.id)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragSheetId) reorderSheet(dragSheetId, sheet.id)
                  setDragSheetId(null)
                }}
                style={tabColor ? { borderBottom: `3px solid ${tabColor}` } : undefined}
              >
                {renamingSheetId === sheet.id ? (
                  <input
                    type="text"
                    autoFocus
                    defaultValue={sheet.name}
                    className="w-20 bg-transparent text-xs outline-none"
                    onBlur={(e) => renameSheet(sheet.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') renameSheet(sheet.id, e.currentTarget.value)
                      if (e.key === 'Escape') setRenamingSheetId(null)
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    onClick={() => {
                      setActiveSheetId(sheet.id)
                      setAnchorCell({ row: 0, col: 0 })
                      setFocusCell({ row: 0, col: 0 })
                      setEditingRef(null)
                    }}
                    onDoubleClick={() => {
                      if (!readOnly) setRenamingSheetId(sheet.id)
                    }}
                  >
                    {sheet.name}
                  </button>
                )}
                {!readOnly && visibleSheets.length > 1 && (
                  <button
                    type="button"
                    className="vault-xlsx-sheet-close"
                    aria-label={`Delete ${sheet.name}`}
                    onClick={() => deleteSheet(sheet.id)}
                  >
                    <X size={11} />
                  </button>
                )}
              </div>
            )
          })}
          {!readOnly && (
            <>
              <button
                type="button"
                className="vault-xlsx-sheet-add"
                title="Add sheet"
                aria-label="Add sheet"
                onClick={addSheet}
              >
                <Plus size={14} />
              </button>
              <button
                type="button"
                className="vault-xlsx-sheet-add px-1.5 text-[11px]"
                title="Duplicate active sheet"
                aria-label="Duplicate active sheet"
                onClick={() => duplicateSheet(activeSheet.id)}
              >
                Dup
              </button>
            </>
          )}
          {!readOnly && hiddenSheets.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" />
                }
              >
                <Eye size={12} /> Unhide ({hiddenSheets.length})
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {hiddenSheets.map((hs) => (
                  <DropdownMenuItem
                    key={hs.id}
                    onClick={() => {
                      commitWorkbook({
                        ...workbook,
                        sheets: workbook.sheets.map((s) =>
                          s.id === hs.id ? { ...s, state: 'visible' } : s
                        )
                      })
                      setActiveSheetId(hs.id)
                    }}
                  >
                    Unhide {hs.name} ({hs.state})
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        <div className="vault-xlsx-stats" aria-live="polite">
          {selectionSummary.count > 0 && (
            <>
              <span>Count: {selectionSummary.count}</span>
              <span>Min: {selectionSummary.min}</span>
              <span>Max: {selectionSummary.max}</span>
              <span>Avg: {selectionSummary.avg}</span>
              <span>Sum: {selectionSummary.sum}</span>
            </>
          )}
        </div>
      </div>

      <XlsxDialogs
        dialog={activeDialog}
        workbook={workbook}
        activeSheet={activeSheet}
        activeRef={activeRef}
        selectionLabel={selectionLabel}
        activeCell={activeCell}
        onClose={() => setActiveDialog(null)}
        onUpdateWorkbook={(updater) => commitWorkbook(updater(workbook))}
        onUpdateSheet={updateActiveSheet}
        onUpdateCell={updateCell}
      />
    </article>
  )
}

const CHIP_TONES = [
  'bg-blue-500/15 text-blue-800 dark:text-blue-200',
  'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200',
  'bg-amber-500/15 text-amber-800 dark:text-amber-200',
  'bg-purple-500/15 text-purple-800 dark:text-purple-200',
  'bg-rose-500/15 text-rose-800 dark:text-rose-200',
  'bg-slate-500/15 text-slate-800 dark:text-slate-200'
]

function chipToneFor(value: string, options: string[]): string {
  const idx = options.indexOf(value)
  if (idx < 0) return 'bg-muted/70 text-muted-foreground'
  return CHIP_TONES[idx % CHIP_TONES.length]
}

function CellDropdown({
  cellRefLabel,
  value,
  options,
  readOnly,
  textStyle,
  hasCustomBg,
  onSelect,
  onChange,
  onEditDropdown
}: {
  cellRefLabel: string
  value: string
  options: string[]
  readOnly: boolean
  textStyle: CSSProperties
  hasCustomBg: boolean
  onSelect: () => void
  onChange: (value: string) => void
  onEditDropdown: () => void
}): JSX.Element {
  const [query, setQuery] = useState('')
  const showSearch = options.length > 6
  const filtered = query.trim()
    ? options.filter((opt) => opt.toLowerCase().includes(query.trim().toLowerCase()))
    : options
  const chipClass = value && !hasCustomBg
    ? chipToneFor(value, options)
    : hasCustomBg
      ? 'bg-black/10 text-inherit'
      : 'bg-muted/60 text-muted-foreground'

  if (readOnly) {
    return (
      <div className="flex h-full w-full items-center px-1.5" style={textStyle}>
        <span className={`inline-flex max-w-full items-center truncate rounded-full px-2 py-0.5 text-xs font-medium ${chipClass}`}>
          {value || '—'}
        </span>
      </div>
    )
  }

  return (
    <DropdownMenu onOpenChange={(open) => { if (!open) setQuery('') }}>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label={`Dropdown for ${cellRefLabel}`}
            onMouseDown={(e) => {
              e.stopPropagation()
              onSelect()
            }}
            style={textStyle}
            className="flex h-full w-full items-center justify-between gap-1 px-1.5 text-left outline-none"
          />
        }
      >
        <span className={`inline-flex max-w-[calc(100%-16px)] items-center gap-1 truncate rounded-full px-2 py-0.5 text-xs font-medium transition-colors ${chipClass}`}>
          <span className="truncate">{value || 'Select…'}</span>
        </span>
        <ChevronDown size={13} className="shrink-0 opacity-60" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-56 p-1.5"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {showSearch && (
          <div className="mb-1 px-1">
            <input
              type="text"
              placeholder="Search options…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              className="h-7 w-full rounded-md border border-border bg-background px-2 text-xs outline-none focus:border-primary"
            />
          </div>
        )}
        <div className="max-h-56 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="px-2 py-3 text-center text-xs text-muted-foreground">No matching options</div>
          ) : (
            filtered.map((opt) => {
              const selected = opt === value
              return (
                <DropdownMenuItem
                  key={opt}
                  className="cursor-pointer justify-between gap-2 rounded-md px-1.5 py-1"
                  onClick={() => onChange(opt)}
                >
                  <span className={`inline-flex max-w-[170px] items-center truncate rounded-full px-2.5 py-0.5 text-xs font-medium ${chipToneFor(opt, options)}`}>
                    {opt}
                  </span>
                  {selected && <Check size={13} className="shrink-0 text-primary" aria-hidden="true" />}
                </DropdownMenuItem>
              )
            })
          )}
        </div>
        <DropdownMenuSeparator />
        {value && (
          <DropdownMenuItem className="cursor-pointer gap-2 text-xs" onClick={() => onChange('')}>
            <Eraser size={13} className="text-muted-foreground" aria-hidden="true" />
            <span>Clear selection</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className="cursor-pointer gap-2 text-xs" onClick={onEditDropdown}>
          <Pencil size={13} className="text-muted-foreground" aria-hidden="true" />
          <span>Edit dropdown…</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SheetChartCard({
  chart,
  sheet,
  workbook,
  evalCache,
  left,
  top,
  readOnly,
  onDelete
}: {
  chart: SheetChart
  sheet: XlsxSheet
  workbook: XlsxWorkbook
  evalCache: Map<string, string>
  left: number
  top: number
  readOnly: boolean
  onDelete: () => void
}): JSX.Element {
  const b = parseRangeRef(chart.range)
  let valCols: number[] = []
  let seriesLabels: string[] = []
  let rows: Array<{ label: string; values: number[] }> = []
  if (b) {
    const firstVal = b.maxC > b.minC ? b.minC + 1 : b.minC
    for (let c = firstVal; c <= b.maxC; c++) valCols.push(c)
    seriesLabels = valCols.map((c, si) => {
      if (chart.seriesNames?.[si]) return chart.seriesNames[si]
      const hdr =
        b.minR > 0
          ? evaluateCell(cellRef(b.minR - 1, c), sheet, new Set(), workbook.definedNames, workbook.sheets, evalCache)
          : ''
      return hdr || `Series ${si + 1}`
    })
    for (let r = b.minR; r <= b.maxR; r++) {
      const label =
        b.maxC > b.minC
          ? evaluateCell(cellRef(r, b.minC), sheet, new Set(), workbook.definedNames, workbook.sheets, evalCache)
          : String(r + 1)
      const values = valCols.map((c) => {
        const raw = evaluateCell(cellRef(r, c), sheet, new Set(), workbook.definedNames, workbook.sheets, evalCache)
        const num = Number(raw)
        return raw !== '' && Number.isFinite(num) ? num : NaN
      })
      if (values.some((v) => Number.isFinite(v))) {
        rows.push({ label: label || `#${r + 1}`, values: values.map((v) => (Number.isFinite(v) ? v : 0)) })
      }
    }
  }
  // Fall back to OOXML cached chart values (handles cross-sheet/non-adjacent/literal series)
  if (!rows.length && chart.series?.length) {
    valCols = chart.series.map((_, i) => i)
    seriesLabels = chart.series.map((s) => s.name)
    const count = Math.max(...chart.series.map((s) => s.values.length))
    rows = Array.from({ length: count }, (_, idx) => ({
      label: chart.labels?.[idx] || `#${idx + 1}`,
      values: chart.series!.map((s) => s.values[idx] ?? 0)
    }))
  }
  const items = rows.map((r) => ({ label: r.label, value: r.values[0] ?? 0 }))
  const maxVal = Math.max(1, ...rows.flatMap((r) => r.values.map((v) => Math.abs(v))))
  const totalVal = items.reduce((s, i) => s + Math.max(0, i.value), 0) || 1
  const colors = ['#405f90', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4']

  const formatAxisVal = (v: number): string => {
    const abs = Math.abs(v)
    if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`
    if (abs >= 1_000) return `${(v / 1_000).toFixed(0)}K`
    return String(Number(v.toFixed(1)))
  }

  return (
    <div
      className="absolute z-10 flex flex-col rounded-md border border-border bg-card p-3.5 shadow-md"
      style={{
        left: `${left}px`,
        top: `${top}px`,
        width: `${Math.max(380, chart.width ?? 380)}px`,
        minHeight: `${Math.max(260, chart.height ?? 260)}px`
      }}
    >
      <div className="mb-2 flex items-center justify-between text-sm font-semibold">
        <span className="truncate">{chart.title}</span>
        {!readOnly && (
          <button type="button" onClick={onDelete} aria-label="Delete chart" className="opacity-60 hover:opacity-100">
            <X size={14} />
          </button>
        )}
      </div>
      {items.length === 0 ? (
        <div className="flex flex-1 items-center justify-center py-8 text-center text-xs text-muted-foreground">
          No numeric data in {chart.range}
        </div>
      ) : chart.type === 'pie' ? (
        <div className="flex flex-1 items-center justify-center gap-4">
          <svg width="176" height="176" viewBox="0 0 32 32" className="shrink-0">
            {items.reduce<{ acc: number; nodes: JSX.Element[] }>(
              (state, item, idx) => {
                const pct = Math.max(0, item.value) / totalVal
                const start = state.acc * 2 * Math.PI
                const end = (state.acc + pct) * 2 * Math.PI
                const x1 = 16 + 14 * Math.cos(start)
                const y1 = 16 + 14 * Math.sin(start)
                const x2 = 16 + 14 * Math.cos(end)
                const y2 = 16 + 14 * Math.sin(end)
                const large = pct > 0.5 ? 1 : 0
                state.nodes.push(
                  <path
                    key={idx}
                    d={`M16,16 L${x1},${y1} A14,14 0 ${large},1 ${x2},${y2} Z`}
                    fill={colors[idx % colors.length]}
                  />
                )
                state.acc += pct
                return state
              },
              { acc: 0, nodes: [] }
            ).nodes}
          </svg>
          <div className="space-y-1.5 text-xs">
            {items.slice(0, 8).map((item, idx) => {
              const pct = ((Math.max(0, item.value) / totalVal) * 100).toFixed(1)
              return (
                <div key={idx} className="flex items-center gap-2">
                  <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colors[idx % colors.length] }} />
                  <span className="truncate max-w-[160px]">
                    {item.label}: {formatAxisVal(item.value)} ({pct}%)
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <>
          <svg className="min-h-[180px] w-full flex-1" viewBox="0 0 360 190" preserveAspectRatio="xMidYMid meet">
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = 158 - t * 136
              return (
                <g key={t}>
                  <line x1="42" y1={y} x2="348" y2={y} stroke="currentColor" strokeOpacity="0.12" strokeWidth="1" />
                  <text x="36" y={y + 3.5} textAnchor="end" fontSize="9.5" fill="currentColor" opacity="0.65">
                    {formatAxisVal(maxVal * t)}
                  </text>
                </g>
              )
            })}
            {chart.type === 'bar' ? (
              rows.map((row, idx) => {
                const groupW = 300 / rows.length
                const barCount = Math.max(1, valCols.length)
                const barW = Math.max(5, (groupW - 14) / barCount - 2)
                const gx = 46 + idx * groupW
                return (
                  <g key={idx}>
                    {row.values.map((val, si) => {
                      const h = (Math.abs(val) / maxVal) * 136
                      return (
                        <rect
                          key={si}
                          x={gx + 6 + si * (barW + 2)}
                          y={158 - h}
                          width={barW}
                          height={h}
                          rx="2"
                          fill={colors[si % colors.length]}
                        />
                      )
                    })}
                    <text x={gx + groupW / 2} y="176" textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.8">
                      {row.label.slice(0, 14)}
                    </text>
                  </g>
                )
              })
            ) : (
              valCols.map((_, si) => (
                <polyline
                  key={si}
                  fill="none"
                  stroke={colors[si % colors.length]}
                  strokeWidth="2.5"
                  points={rows
                    .map((row, idx) => {
                      const x = rows.length === 1 ? 195 : 52 + (idx * 288) / (rows.length - 1)
                      const y = 158 - (Math.abs(row.values[si] ?? 0) / maxVal) * 136
                      return `${x},${y}`
                    })
                    .join(' ')}
                />
              ))
            )}
          </svg>
          {valCols.length > 1 && (
            <div className="mt-2 flex flex-wrap justify-center gap-3 text-xs text-muted-foreground">
              {seriesLabels.map((lbl, si) => (
                <span key={si} className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: colors[si % colors.length] }} />
                  {lbl}
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
