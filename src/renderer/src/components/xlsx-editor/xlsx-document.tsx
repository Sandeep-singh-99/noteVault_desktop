import {
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { ExternalLink, FileSpreadsheet, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { XlsxRibbon, type FormulaPreset } from './xlsx-ribbon'
import {
  cellRef,
  colIndexToLetter,
  createSheet,
  evaluateCell,
  exportSheetToCsv,
  formatCellDisplay,
  parseWorkbook,
  serializeWorkbook,
  type CellFormat,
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

function normalizeBounds(
  a: CellCoord,
  b: CellCoord
): {
  minR: number
  maxR: number
  minC: number
  maxC: number
} {
  return {
    minR: Math.min(a.row, b.row),
    maxR: Math.max(a.row, b.row),
    minC: Math.min(a.col, b.col),
    maxC: Math.max(a.col, b.col)
  }
}

export function XlsxDocument({
  noteId,
  heading,
  value,
  readOnly,
  onChange
}: XlsxDocumentProps): JSX.Element {
  const workbook = useMemo(() => parseWorkbook(value), [value])
  const [activeSheetId, setActiveSheetId] = useState<string>(workbook.sheets[0]?.id ?? '')
  const [anchorCell, setAnchorCell] = useState<CellCoord>({ row: 0, col: 0 })
  const [focusCell, setFocusCell] = useState<CellCoord>({ row: 0, col: 0 })
  const [selecting, setSelecting] = useState(false)
  const [editingRef, setEditingRef] = useState<string | null>(null)
  const [renamingSheetId, setRenamingSheetId] = useState<string | null>(null)
  const [findQuery, setFindQuery] = useState('')
  const [history, setHistory] = useState<{ past: string[]; future: string[] }>({
    past: [],
    future: []
  })
  const gridRef = useRef<HTMLDivElement>(null)

  const activeSheet = workbook.sheets.find((s) => s.id === activeSheetId) ?? workbook.sheets[0]
  const activeRef = cellRef(anchorCell.row, anchorCell.col)
  const activeCell = activeSheet?.cells[activeRef]
  const bounds = normalizeBounds(anchorCell, focusCell)
  const isMultiSelect = bounds.minR !== bounds.maxR || bounds.minC !== bounds.maxC
  const selectionLabel = isMultiSelect
    ? `${cellRef(bounds.minR, bounds.minC)}:${cellRef(bounds.maxR, bounds.maxC)}`
    : activeRef

  const selectionSummary = useMemo(() => {
    if (!activeSheet) return { count: 0, sum: 0, avg: 0 }
    const nums: number[] = []
    for (let r = bounds.minR; r <= bounds.maxR; r++) {
      for (let c = bounds.minC; c <= bounds.maxC; c++) {
        const val = evaluateCell(cellRef(r, c), activeSheet)
        const num = Number(val)
        if (val !== '' && Number.isFinite(num)) nums.push(num)
      }
    }
    const sum = nums.reduce((a, b) => a + b, 0)
    return {
      count: nums.length,
      sum: Number(sum.toFixed(4)),
      avg: nums.length ? Number((sum / nums.length).toFixed(4)) : 0
    }
  }, [activeSheet, bounds.minR, bounds.maxR, bounds.minC, bounds.maxC])

  function commitWorkbook(next: XlsxWorkbook): void {
    if (readOnly) return
    const serialized = serializeWorkbook(next)
    if (serialized === value) return
    setHistory((prev) => ({
      past: [...prev.past.slice(-39), value],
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
    if (!activeSheet || readOnly) return
    commitWorkbook({
      ...workbook,
      sheets: workbook.sheets.map((s) => (s.id === activeSheet.id ? updater(s) : s))
    })
  }

  function setCellValue(ref: string, nextValue: string): void {
    updateActiveSheet((sheet) => {
      const existing = sheet.cells[ref]
      const nextCells = { ...sheet.cells }
      if (!nextValue && !existing?.f) {
        delete nextCells[ref]
      } else {
        nextCells[ref] = { ...existing, v: nextValue }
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
    if (fnName === 'IF') {
      setCellValue(activeRef, `=IF(${activeRef}>0,"Yes","No")`)
      setEditingRef(activeRef)
      return
    }
    if (fnName === 'ROUND') {
      setCellValue(activeRef, '=ROUND(A1,2)')
      setEditingRef(activeRef)
      return
    }
    if (fnName === 'UPPER') {
      setCellValue(activeRef, '=UPPER(A1)')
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
    if (!activeSheet || readOnly) return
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

  function exportCsv(): void {
    if (!activeSheet) return
    const csv = exportSheetToCsv(activeSheet)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${activeSheet.name || 'sheet'}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  function copySelection(): void {
    if (!activeSheet) return
    const rows: string[] = []
    for (let r = bounds.minR; r <= bounds.maxR; r++) {
      const cols: string[] = []
      for (let c = bounds.minC; c <= bounds.maxC; c++) {
        cols.push(evaluateCell(cellRef(r, c), activeSheet))
      }
      rows.push(cols.join('\t'))
    }
    void navigator.clipboard.writeText(rows.join('\n'))
  }

  async function pasteAtSelection(): Promise<void> {
    if (readOnly || !activeSheet) return
    try {
      const text = await navigator.clipboard.readText()
      if (!text) return
      const lines = text.replace(/\r\n?/g, '\n').split('\n')
      updateActiveSheet((sheet) => {
        const nextCells = { ...sheet.cells }
        lines.forEach((line, rOffset) => {
          const cols = line.split('\t')
          cols.forEach((val, cOffset) => {
            const r = anchorCell.row + rOffset
            const c = anchorCell.col + cOffset
            if (r < sheet.rows && c < sheet.cols) {
              const ref = cellRef(r, c)
              const existing = nextCells[ref]
              nextCells[ref] = { ...existing, v: val }
            }
          })
        })
        return { ...sheet, cells: nextCells }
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
    } else if (
      editingRef === null &&
      (event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight')
    ) {
      event.preventDefault()
      if (event.key === 'ArrowUp') moveSelection(-1, 0)
      if (event.key === 'ArrowDown') moveSelection(1, 0)
      if (event.key === 'ArrowLeft') moveSelection(0, -1)
      if (event.key === 'ArrowRight') moveSelection(0, 1)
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
      }
    } else if (editingRef === null && event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      setEditingRef(cellRef(row, col))
    }
  }

  if (!activeSheet) return <></>
  const findTerm = findQuery.trim().toLowerCase()

  return (
    <article
      className="vault-xlsx-document"
      onMouseUp={() => {
        if (selecting) setSelecting(false)
      }}
    >
      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon">
            <FileSpreadsheet size={22} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>

        <div className="vault-pptx-header-cta">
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
        readOnly={readOnly}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        freezeHeader={!!activeSheet.freezeHeader}
        findQuery={findQuery}
        activeFormat={activeCell?.f ?? {}}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onFormatChange={updateSelectionFormat}
        onClearFormat={clearSelectionFormat}
        onInsertFormula={insertFormula}
        onSortColumn={sortByColumn}
        onToggleFreeze={() =>
          updateActiveSheet((sheet) => ({ ...sheet, freezeHeader: !sheet.freezeHeader }))
        }
        onFindChange={setFindQuery}
        onExportCsv={exportCsv}
        onAddRow={() => updateActiveSheet((sheet) => ({ ...sheet, rows: sheet.rows + 5 }))}
        onAddCol={() => updateActiveSheet((sheet) => ({ ...sheet, cols: sheet.cols + 2 }))}
      />

      <div className="vault-xlsx-formula-bar">
        <span className="vault-xlsx-cell-badge">{selectionLabel}</span>
        <span className="vault-xlsx-fx" aria-hidden="true">
          fx
        </span>
        <input
          type="text"
          aria-label={`Formula or value for ${activeRef}`}
          placeholder="Enter value or formula (e.g. =SUM(A1:A4), =IF(B2>100,1,0))"
          value={activeCell?.v ?? ''}
          readOnly={readOnly}
          onChange={(e) => setCellValue(activeRef, e.target.value)}
        />
      </div>

      <div className="vault-xlsx-grid-wrap" ref={gridRef}>
        <table className="vault-xlsx-grid">
          <thead>
            <tr>
              <th className="vault-xlsx-corner" aria-hidden="true" />
              {Array.from({ length: activeSheet.cols }, (_, colIdx) => (
                <th
                  key={colIdx}
                  data-selected-col={
                    colIdx >= bounds.minC && colIdx <= bounds.maxC ? true : undefined
                  }
                >
                  {colIndexToLetter(colIdx)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: activeSheet.rows }, (_, rowIdx) => (
              <tr
                key={rowIdx}
                data-frozen-row={rowIdx === 0 && activeSheet.freezeHeader ? true : undefined}
              >
                <th
                  scope="row"
                  data-selected-row={
                    rowIdx >= bounds.minR && rowIdx <= bounds.maxR ? true : undefined
                  }
                >
                  {rowIdx + 1}
                </th>
                {Array.from({ length: activeSheet.cols }, (_, colIdx) => {
                  const ref = cellRef(rowIdx, colIdx)
                  const cell = activeSheet.cells[ref]
                  const isAnchor = anchorCell.row === rowIdx && anchorCell.col === colIdx
                  const inRange =
                    rowIdx >= bounds.minR &&
                    rowIdx <= bounds.maxR &&
                    colIdx >= bounds.minC &&
                    colIdx <= bounds.maxC
                  const isEditing = editingRef === ref
                  const evaluated = evaluateCell(ref, activeSheet)
                  const display = isEditing
                    ? (cell?.v ?? '')
                    : formatCellDisplay(evaluated, cell?.f)
                  const isMatch =
                    !!findTerm &&
                    (evaluated.toLowerCase().includes(findTerm) ||
                      (cell?.v ?? '').toLowerCase().includes(findTerm))
                  const style: CSSProperties = {
                    fontWeight: cell?.f?.bold ? 700 : undefined,
                    fontStyle: cell?.f?.italic ? 'italic' : undefined,
                    textAlign: cell?.f?.align ?? undefined,
                    color: cell?.f?.color || undefined
                  }
                  return (
                    <td
                      key={colIdx}
                      data-selected={isAnchor || undefined}
                      data-in-range={inRange && isMultiSelect ? true : undefined}
                      data-match={isMatch || undefined}
                      style={cell?.f?.bg ? { backgroundColor: cell.f.bg } : undefined}
                      onMouseDown={(e) => {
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
                        if (selecting) setFocusCell({ row: rowIdx, col: colIdx })
                      }}
                      onDoubleClick={() => {
                        if (!readOnly) setEditingRef(ref)
                      }}
                    >
                      <input
                        type="text"
                        value={display}
                        readOnly={readOnly}
                        style={style}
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
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="vault-xlsx-footer-bar">
        <div className="vault-xlsx-sheets" role="tablist" aria-label="Workbook sheets">
          {workbook.sheets.map((sheet) => {
            const isCurrent = sheet.id === activeSheet.id
            return (
              <div
                key={sheet.id}
                className="vault-xlsx-sheet-tab"
                data-active={isCurrent || undefined}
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
                {!readOnly && workbook.sheets.length > 1 && (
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
            <button
              type="button"
              className="vault-xlsx-sheet-add"
              title="Add sheet"
              aria-label="Add sheet"
              onClick={addSheet}
            >
              <Plus size={14} />
            </button>
          )}
        </div>

        <div className="vault-xlsx-stats" aria-live="polite">
          {selectionSummary.count > 0 && (
            <>
              <span>Count: {selectionSummary.count}</span>
              <span>Avg: {selectionSummary.avg}</span>
              <span>Sum: {selectionSummary.sum}</span>
            </>
          )}
        </div>
      </div>
    </article>
  )
}
