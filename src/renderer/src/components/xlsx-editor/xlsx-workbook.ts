import { colIndexToLetter, letterToColIndex, parseCellRef } from '../../../../shared/xlsx-ref'
export { colIndexToLetter, letterToColIndex, parseCellRef }

export type CellAlign = 'left' | 'center' | 'right' | 'fill' | 'justify'
export type CellVerticalAlign = 'top' | 'middle' | 'bottom'
export type CellNumFmt =
  | 'general'
  | 'number'
  | 'currency'
  | 'percent'
  | 'date'
  | 'time'
  | 'fraction'
  | 'scientific'
  | 'text'
  | (string & {})

export type BorderStyle =
  | 'thin'
  | 'dotted'
  | 'dashDot'
  | 'hair'
  | 'dashDotDot'
  | 'slantDashDot'
  | 'mediumDashed'
  | 'mediumDashDotDot'
  | 'mediumDashDot'
  | 'medium'
  | 'double'
  | 'thick'

export interface BorderEdge {
  style: BorderStyle
  color?: string
}

export interface CellBorders {
  top?: BorderEdge
  left?: BorderEdge
  bottom?: BorderEdge
  right?: BorderEdge
  diagonal?: BorderEdge & { up?: boolean; down?: boolean }
}

export type FillPatternType =
  | 'none'
  | 'solid'
  | 'darkGray'
  | 'mediumGray'
  | 'lightGray'
  | 'gray125'
  | 'gray0625'
  | 'darkHorizontal'
  | 'darkVertical'
  | 'darkDown'
  | 'darkUp'
  | 'darkGrid'
  | 'darkTrellis'
  | 'lightHorizontal'
  | 'lightVertical'
  | 'lightDown'
  | 'lightUp'
  | 'lightGrid'
  | 'lightTrellis'

export interface GradientStop {
  position: number
  color: string
}

export interface CellGradientFill {
  type: 'angle' | 'path'
  degree?: number
  center?: { left: number; top: number }
  stops: GradientStop[]
}

export interface CellFormat {
  fontName?: string
  fontSize?: number
  bold?: boolean
  italic?: boolean
  underline?: boolean | 'single' | 'double'
  strike?: boolean
  vertAlign?: 'superscript' | 'subscript'
  align?: CellAlign
  vertical?: CellVerticalAlign
  wrapText?: boolean
  textRotation?: number
  indent?: number
  bg?: string
  fillPattern?: FillPatternType
  fillBgColor?: string
  fillGradient?: CellGradientFill
  color?: string
  numFmt?: CellNumFmt
  border?: CellBorders
  locked?: boolean
  hiddenFormula?: boolean
}

export interface RichTextRun {
  text: string
  font?: {
    name?: string
    size?: number
    bold?: boolean
    italic?: boolean
    underline?: boolean
    strike?: boolean
    color?: string
    vertAlign?: 'superscript' | 'subscript'
  }
}

export interface CellHyperlink {
  text: string
  hyperlink: string
  tooltip?: string
}

export interface CellNote {
  text: string
  author?: string
}

export type DataValidationType = 'list' | 'whole' | 'decimal' | 'textLength' | 'date' | 'custom'
export type DataValidationOperator =
  | 'between'
  | 'notBetween'
  | 'equal'
  | 'notEqual'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterThanOrEqual'
  | 'lessThanOrEqual'

export interface DataValidation {
  type: DataValidationType
  operator?: DataValidationOperator
  formulae: string[]
  allowBlank?: boolean
  showInputMessage?: boolean
  promptTitle?: string
  prompt?: string
  showErrorMessage?: boolean
  errorStyle?: 'stop' | 'warning' | 'information'
  errorTitle?: string
  error?: string
}

export type CellValueType =
  | 'null'
  | 'number'
  | 'string'
  | 'date'
  | 'boolean'
  | 'hyperlink'
  | 'formula'
  | 'sharedFormula'
  | 'arrayFormula'
  | 'richText'
  | 'error'

export interface XlsxCell {
  v: string
  t?: CellValueType
  f?: CellFormat
  cached?: string
  hyperlink?: CellHyperlink
  richText?: RichTextRun[]
  sharedFormula?: string
  arrayRef?: string
  error?: string
  note?: string | CellNote
  dataValidation?: DataValidation
}

export type WorksheetState = 'visible' | 'hidden' | 'veryHidden'

export interface WorksheetProperties {
  tabColor?: string
  defaultRowHeight?: number
  defaultColWidth?: number
  dyDescent?: number
  outlineLevelCol?: number
  outlineLevelRow?: number
  showGridLines?: boolean
}

export interface PageMargins {
  left: number
  right: number
  top: number
  bottom: number
  header: number
  footer: number
}

export interface PageSetup {
  paperSize?: number
  orientation?: 'portrait' | 'landscape'
  fitToPage?: boolean
  fitToWidth?: number
  fitToHeight?: number
  scale?: number
  horizontalCentered?: boolean
  verticalCentered?: boolean
  printArea?: string
  showGridLines?: boolean
  showRowColHeaders?: boolean
  margins?: PageMargins
}

export interface HeaderFooter {
  differentFirst?: boolean
  differentOddEven?: boolean
  oddHeader?: string
  oddFooter?: string
  evenHeader?: string
  evenFooter?: string
  firstHeader?: string
  firstFooter?: string
}

export interface WorksheetView {
  state?: 'normal' | 'frozen' | 'split'
  xSplit?: number
  ySplit?: number
  topLeftCell?: string
  activePane?: 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'
  showGridLines?: boolean
  zoomScale?: number
  rightToLeft?: boolean
}

export interface ColumnMeta {
  width?: number
  hidden?: boolean
  outlineLevel?: number
  key?: string
  header?: string
}

export interface RowMeta {
  height?: number
  hidden?: boolean
  outlineLevel?: number
}

export interface SheetTableColumn {
  name: string
  totalsRowLabel?: string
  totalsRowFunction?: 'none' | 'average' | 'countNums' | 'count' | 'max' | 'min' | 'sum'
  filterButton?: boolean
}

export interface SheetTable {
  id: string
  name: string
  displayName?: string
  ref: string
  headerRow?: boolean
  totalsRow?: boolean
  style?: {
    theme?: string
    showFirstColumn?: boolean
    showLastColumn?: boolean
    showRowStripes?: boolean
    showColumnStripes?: boolean
  }
  columns: SheetTableColumn[]
}

export type ConditionalFormattingType =
  | 'cellIs'
  | 'expression'
  | 'containsText'
  | 'top10'
  | 'aboveAverage'
  | 'colorScale'
  | 'dataBar'

export interface ConditionalFormattingRule {
  type: ConditionalFormattingType
  operator?: 'greaterThan' | 'lessThan' | 'equal' | 'notEqual' | 'between' | 'containsText'
  formulae?: string[]
  text?: string
  priority?: number
  percent?: boolean
  bottom?: boolean
  rank?: number
  color?: string
  style?: CellFormat
}

export interface ConditionalFormatting {
  id: string
  ref: string
  rules: ConditionalFormattingRule[]
}

export interface SheetImage {
  id: string
  imageId: string
  tl: { col: number; row: number; colOff?: number; rowOff?: number }
  br?: { col: number; row: number; colOff?: number; rowOff?: number }
  ext?: { width: number; height: number }
}

export interface SheetChart {
  id: string
  type: 'bar' | 'line' | 'pie'
  title: string
  range: string
  row: number
  col: number
  colOff?: number
  rowOff?: number
  width?: number
  height?: number
  seriesNames?: string[]
  labels?: string[]
  series?: Array<{ name: string; values: number[] }>
}

export interface SheetProtection {
  protected: boolean
  password?: string
  selectLockedCells?: boolean
  selectUnlockedCells?: boolean
  formatCells?: boolean
  formatColumns?: boolean
  formatRows?: boolean
  insertColumns?: boolean
  insertRows?: boolean
  insertHyperlinks?: boolean
  deleteColumns?: boolean
  deleteRows?: boolean
  sort?: boolean
  autoFilter?: boolean
  pivotTables?: boolean
}

export interface PreservedSheetDrawing {
  drawingXml: string
  drawingRelsXml?: string
  files: Record<string, { data: string; binary?: boolean }>
  contentTypes: Record<string, string>
}

export interface XlsxSheet {
  id: string
  name: string
  rows: number
  cols: number
  freezeHeader?: boolean
  state?: WorksheetState
  properties?: WorksheetProperties
  pageSetup?: PageSetup
  headerFooter?: HeaderFooter
  views?: WorksheetView[]
  autoFilter?: string
  columns?: Record<number, ColumnMeta>
  rowMeta?: Record<number, RowMeta>
  merges?: string[]
  tables?: SheetTable[]
  conditionalFormattings?: ConditionalFormatting[]
  images?: SheetImage[]
  charts?: SheetChart[]
  preservedDrawing?: PreservedSheetDrawing
  protection?: SheetProtection
  cells: Record<string, XlsxCell>
}

export interface WorkbookProperties {
  creator?: string
  lastModifiedBy?: string
  created?: string
  modified?: string
  lastPrinted?: string
  title?: string
  subject?: string
  keywords?: string
  category?: string
  description?: string
  company?: string
  manager?: string
}

export interface WorkbookView {
  x?: number
  y?: number
  width?: number
  height?: number
  firstSheet?: number
  activeTab?: number
  visibility?: 'visible' | 'hidden' | 'veryHidden'
}

export interface DefinedName {
  name: string
  ranges: string[]
}

export interface WorkbookMedia {
  id: string
  name?: string
  extension: 'png' | 'jpeg' | 'gif'
  base64: string
}

export interface XlsxWorkbook {
  version: 1
  properties?: WorkbookProperties
  views?: WorkbookView[]
  calcProperties?: { fullCalcOnLoad?: boolean }
  definedNames?: DefinedName[]
  media?: WorkbookMedia[]
  sheets: XlsxSheet[]
}

export function cellRef(row: number, col: number): string {
  return `${colIndexToLetter(col)}${row + 1}`
}

export interface RangeBounds {
  minR: number
  maxR: number
  minC: number
  maxC: number
}

export function parseRangeRef(rangeStr: string | undefined): RangeBounds | null {
  if (typeof rangeStr !== 'string' || !rangeStr.trim()) return null
  const parts = rangeStr.split(':').map((s) => s.trim().toUpperCase())
  if (parts.length === 1) {
    const single = parseCellRef(parts[0])
    if (!single) return null
    return { minR: single.row, maxR: single.row, minC: single.col, maxC: single.col }
  }
  if (parts.length !== 2) return null
  const start = parseCellRef(parts[0])
  const end = parseCellRef(parts[1])
  if (!start || !end) return null
  return {
    minR: Math.min(start.row, end.row),
    maxR: Math.max(start.row, end.row),
    minC: Math.min(start.col, end.col),
    maxC: Math.max(start.col, end.col)
  }
}

export function formatRangeRef(bounds: RangeBounds): string {
  const start = cellRef(bounds.minR, bounds.minC)
  const end = cellRef(bounds.maxR, bounds.maxC)
  return start === end ? start : `${start}:${end}`
}

export function expandRange(rangeStr: string): string[] {
  const bounds = parseRangeRef(rangeStr)
  if (!bounds) return [rangeStr.trim().toUpperCase()]
  const refs: string[] = []
  for (let r = bounds.minR; r <= bounds.maxR; r++) {
    for (let c = bounds.minC; c <= bounds.maxC; c++) {
      refs.push(cellRef(r, c))
    }
  }
  return refs
}

export function getMergeMaster(
  row: number,
  col: number,
  merges?: string[]
): { masterRef: string; bounds: RangeBounds } | null {
  if (!merges || merges.length === 0) return null
  for (const m of merges) {
    const b = parseRangeRef(m)
    if (!b) continue
    if (row >= b.minR && row <= b.maxR && col >= b.minC && col <= b.maxC) {
      return { masterRef: cellRef(b.minR, b.minC), bounds: b }
    }
  }
  return null
}

export function mergeRange(sheet: XlsxSheet, bounds: RangeBounds): XlsxSheet {
  if (bounds.minR === bounds.maxR && bounds.minC === bounds.maxC) return sheet
  const rangeStr = formatRangeRef(bounds)
  const existing = (sheet.merges ?? []).filter((m) => {
    const b = parseRangeRef(m)
    if (!b) return false
    const overlaps =
      b.minR <= bounds.maxR &&
      b.maxR >= bounds.minR &&
      b.minC <= bounds.maxC &&
      b.maxC >= bounds.minC
    return !overlaps
  })
  return { ...sheet, merges: [...existing, rangeStr] }
}

export function unmergeRange(sheet: XlsxSheet, bounds: RangeBounds): XlsxSheet {
  if (!sheet.merges?.length) return sheet
  const remaining = sheet.merges.filter((m) => {
    const b = parseRangeRef(m)
    if (!b) return false
    const overlaps =
      b.minR <= bounds.maxR &&
      b.maxR >= bounds.minR &&
      b.minC <= bounds.maxC &&
      b.maxC >= bounds.minC
    return !overlaps
  })
  return { ...sheet, merges: remaining }
}

function shiftRef(ref: string, rowDelta: number, colDelta: number, minRow: number, minCol: number): string | null {
  const parsed = parseCellRef(ref)
  if (!parsed) return null
  const nextR = parsed.row >= minRow ? parsed.row + rowDelta : parsed.row
  const nextC = parsed.col >= minCol ? parsed.col + colDelta : parsed.col
  if (nextR < 0 || nextC < 0) return null
  return cellRef(nextR, nextC)
}

export function spliceSheetRows(sheet: XlsxSheet, startRow: number, deleteCount: number, insertCount: number): XlsxSheet {
  const delta = insertCount - deleteCount
  const nextCells: Record<string, XlsxCell> = {}
  for (const [ref, cell] of Object.entries(sheet.cells)) {
    const pos = parseCellRef(ref)
    if (!pos) continue
    if (pos.row < startRow) {
      nextCells[ref] = cell
    } else if (pos.row >= startRow + deleteCount) {
      const target = cellRef(pos.row + delta, pos.col)
      nextCells[target] = cell
    }
  }
  const nextRowMeta: Record<number, RowMeta> = {}
  if (sheet.rowMeta) {
    for (const [rStr, meta] of Object.entries(sheet.rowMeta)) {
      const r = Number(rStr)
      if (r < startRow) nextRowMeta[r] = meta
      else if (r >= startRow + deleteCount) nextRowMeta[r + delta] = meta
    }
  }
  const nextMerges = (sheet.merges ?? [])
    .map((m) => {
      const b = parseRangeRef(m)
      if (!b) return null
      const s = shiftRef(cellRef(b.minR, b.minC), delta, 0, startRow, 0)
      const e = shiftRef(cellRef(b.maxR, b.maxC), delta, 0, startRow, 0)
      if (!s || !e) return null
      return s === e ? null : `${s}:${e}`
    })
    .filter((x): x is string => Boolean(x))

  return {
    ...sheet,
    rows: Math.max(10, sheet.rows + delta),
    cells: nextCells,
    rowMeta: Object.keys(nextRowMeta).length ? nextRowMeta : undefined,
    merges: nextMerges.length ? nextMerges : undefined
  }
}

export function spliceSheetCols(sheet: XlsxSheet, startCol: number, deleteCount: number, insertCount: number): XlsxSheet {
  const delta = insertCount - deleteCount
  const nextCells: Record<string, XlsxCell> = {}
  for (const [ref, cell] of Object.entries(sheet.cells)) {
    const pos = parseCellRef(ref)
    if (!pos) continue
    if (pos.col < startCol) {
      nextCells[ref] = cell
    } else if (pos.col >= startCol + deleteCount) {
      const target = cellRef(pos.row, pos.col + delta)
      nextCells[target] = cell
    }
  }
  const nextCols: Record<number, ColumnMeta> = {}
  if (sheet.columns) {
    for (const [cStr, meta] of Object.entries(sheet.columns)) {
      const c = Number(cStr)
      if (c < startCol) nextCols[c] = meta
      else if (c >= startCol + deleteCount) nextCols[c + delta] = meta
    }
  }
  const nextMerges = (sheet.merges ?? [])
    .map((m) => {
      const b = parseRangeRef(m)
      if (!b) return null
      const s = shiftRef(cellRef(b.minR, b.minC), 0, delta, 0, startCol)
      const e = shiftRef(cellRef(b.maxR, b.maxC), 0, delta, 0, startCol)
      if (!s || !e) return null
      return s === e ? null : `${s}:${e}`
    })
    .filter((x): x is string => Boolean(x))

  return {
    ...sheet,
    cols: Math.max(5, sheet.cols + delta),
    cells: nextCells,
    columns: Object.keys(nextCols).length ? nextCols : undefined,
    merges: nextMerges.length ? nextMerges : undefined
  }
}

export function duplicateSheetRow(sheet: XlsxSheet, rowIndex: number, count = 1): XlsxSheet {
  let next = spliceSheetRows(sheet, rowIndex + 1, 0, count)
  const nextCells = { ...next.cells }
  for (let i = 1; i <= count; i++) {
    for (let c = 0; c < next.cols; c++) {
      const src = sheet.cells[cellRef(rowIndex, c)]
      if (src) {
        nextCells[cellRef(rowIndex + i, c)] = structuredClone(src)
      }
    }
  }
  next = { ...next, cells: nextCells }
  if (sheet.rowMeta?.[rowIndex]) {
    const nextRowMeta = { ...(next.rowMeta ?? {}) }
    for (let i = 1; i <= count; i++) {
      nextRowMeta[rowIndex + i] = { ...sheet.rowMeta[rowIndex] }
    }
    next = { ...next, rowMeta: nextRowMeta }
  }
  return next
}

function evalArithmetic(expr: string): number {
  const tokens = expr.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[^\s]/gi) ?? []
  const precedence: Record<string, number> = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3 }
  let index = 0

  function parse(minimum: number): number {
    const token = tokens[index++]
    let value: number
    if (token === '+' || token === '-') {
      value = (token === '-' ? -1 : 1) * parse(4)
    } else if (token === '(') {
      value = parse(1)
      if (tokens[index++] !== ')') throw new Error('Missing closing parenthesis')
    } else if (token && /^(?:\d|\.\d)/.test(token)) {
      value = Number(token)
    } else {
      throw new Error('Invalid expression')
    }

    while (index < tokens.length && (precedence[tokens[index]] ?? 0) >= minimum) {
      const operator = tokens[index++]
      const right = parse(precedence[operator] + (operator === '^' ? 0 : 1))
      switch (operator) {
        case '+':
          value += right
          break
        case '-':
          value -= right
          break
        case '*':
          value *= right
          break
        case '/':
          value /= right
          break
        case '^':
          value **= right
          break
      }
    }
    return value
  }

  const result = parse(1)
  if (index !== tokens.length || !Number.isFinite(result)) throw new Error('Invalid expression')
  return result
}

export const FORMULA_CATALOG: Array<{ name: string; sig: string }> = [
  { name: 'SUM', sig: 'SUM(range)' },
  { name: 'AVERAGE', sig: 'AVERAGE(range)' },
  { name: 'MIN', sig: 'MIN(range)' },
  { name: 'MAX', sig: 'MAX(range)' },
  { name: 'COUNT', sig: 'COUNT(range)' },
  { name: 'COUNTA', sig: 'COUNTA(range)' },
  { name: 'SUMIF', sig: 'SUMIF(range, criteria, [sum_range])' },
  { name: 'COUNTIF', sig: 'COUNTIF(range, criteria)' },
  { name: 'COUNTIFS', sig: 'COUNTIFS(range1, criteria1, ...)' },
  { name: 'SUMIFS', sig: 'SUMIFS(sum_range, range1, criteria1, ...)' },
  { name: 'AVERAGEIF', sig: 'AVERAGEIF(range, criteria, [avg_range])' },
  { name: 'IF', sig: 'IF(cond, true_val, false_val)' },
  { name: 'IFERROR', sig: 'IFERROR(value, fallback)' },
  { name: 'AND', sig: 'AND(cond1, cond2, ...)' },
  { name: 'OR', sig: 'OR(cond1, cond2, ...)' },
  { name: 'NOT', sig: 'NOT(cond)' },
  { name: 'VLOOKUP', sig: 'VLOOKUP(key, range, col_idx, [exact])' },
  { name: 'XLOOKUP', sig: 'XLOOKUP(key, lookup_range, return_range, [not_found])' },
  { name: 'INDEX', sig: 'INDEX(range, row_num, [col_num])' },
  { name: 'MATCH', sig: 'MATCH(key, range, [match_type])' },
  { name: 'ROUND', sig: 'ROUND(number, digits)' },
  { name: 'ABS', sig: 'ABS(number)' },
  { name: 'UPPER', sig: 'UPPER(text)' },
  { name: 'LOWER', sig: 'LOWER(text)' },
  { name: 'TRIM', sig: 'TRIM(text)' },
  { name: 'LEN', sig: 'LEN(text)' },
  { name: 'LEFT', sig: 'LEFT(text, count)' },
  { name: 'RIGHT', sig: 'RIGHT(text, count)' },
  { name: 'MID', sig: 'MID(text, start, count)' },
  { name: 'CONCAT', sig: 'CONCAT(a, b, ...)' },
  { name: 'TEXTJOIN', sig: 'TEXTJOIN(delim, ignore_empty, ...)' },
  { name: 'SUBSTITUTE', sig: 'SUBSTITUTE(text, old, new)' },
  { name: 'TODAY', sig: 'TODAY()' },
  { name: 'NOW', sig: 'NOW()' },
  { name: 'DATE', sig: 'DATE(year, month, day)' },
  { name: 'YEAR', sig: 'YEAR(date)' },
  { name: 'MONTH', sig: 'MONTH(date)' },
  { name: 'DAY', sig: 'DAY(date)' },
  { name: 'DATEDIF', sig: 'DATEDIF(start, end, unit)' }
]

function resolveSheetToken(
  token: string,
  currentSheet: XlsxSheet,
  allSheets?: XlsxSheet[]
): { targetSheet: XlsxSheet; refPart: string } {
  const match = /^(?:'([^']+)'|([A-Za-z0-9_.]+))!(.+)$/.exec(token.trim())
  if (!match) return { targetSheet: currentSheet, refPart: token.trim() }
  const sheetName = (match[1] ?? match[2] ?? '').trim().toLowerCase()
  const found = allSheets?.find((s) => s.name.toLowerCase() === sheetName)
  return { targetSheet: found ?? currentSheet, refPart: match[3].trim() }
}

function splitTopArgs(raw: string): string[] {
  const args: string[] = []
  let cur = ''
  let depth = 0
  let inQuote = false
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]
    if (ch === '"') {
      inQuote = !inQuote
      cur += ch
    } else if (!inQuote && ch === '(') {
      depth++
      cur += ch
    } else if (!inQuote && ch === ')') {
      depth = Math.max(0, depth - 1)
      cur += ch
    } else if (!inQuote && depth === 0 && ch === ',') {
      args.push(cur.trim())
      cur = ''
    } else {
      cur += ch
    }
  }
  if (cur.trim() !== '' || args.length > 0) args.push(cur.trim())
  return args
}

function matchesCriteria(val: string, criteria: string): boolean {
  const c = criteria.replace(/^"|"$/g, '').trim()
  const cmp = /^(>=|<=|!=|<>|>|<|=)(.+)$/.exec(c)
  if (cmp) {
    const op = cmp[1]
    const target = cmp[2].trim()
    const vNum = Number(val)
    const tNum = Number(target)
    const both = val !== '' && target !== '' && Number.isFinite(vNum) && Number.isFinite(tNum)
    if (op === '=') return both ? vNum === tNum : val.toLowerCase() === target.toLowerCase()
    if (op === '!=' || op === '<>') return both ? vNum !== tNum : val.toLowerCase() !== target.toLowerCase()
    if (op === '>') return both && vNum > tNum
    if (op === '<') return both && vNum < tNum
    if (op === '>=') return both && vNum >= tNum
    if (op === '<=') return both && vNum <= tNum
  }
  if (c.includes('*') || c.includes('?')) {
    const regex = new RegExp(
      '^' + c.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$',
      'i'
    )
    return regex.test(val)
  }
  const vNum = Number(val)
  const cNum = Number(c)
  if (val !== '' && c !== '' && Number.isFinite(vNum) && Number.isFinite(cNum)) return vNum === cNum
  return val.toLowerCase() === c.toLowerCase()
}

function evalCondition(
  condRaw: string,
  sheet: XlsxSheet,
  visited: Set<string>,
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[],
  cache?: Map<string, string>
): boolean {
  const s = condRaw.trim()
  let depth = 0
  let inQuote = false
  let opIdx = -1
  let opStr = ''
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (ch === '"') inQuote = !inQuote
    else if (!inQuote && ch === '(') depth++
    else if (!inQuote && ch === ')') depth = Math.max(0, depth - 1)
    else if (!inQuote && depth === 0) {
      const two = s.slice(i, i + 2)
      if (two === '>=' || two === '<=' || two === '!=' || two === '<>') {
        opIdx = i
        opStr = two
        break
      }
      if (ch === '=' || ch === '>' || ch === '<') {
        opIdx = i
        opStr = ch
        break
      }
    }
  }
  if (opIdx < 0) {
    const v = evaluateFormulaExpr(s, sheet, visited, definedNames, allSheets, cache)
    return v !== '' && v !== '0' && v.toLowerCase() !== 'false'
  }
  const left = evaluateFormulaExpr(s.slice(0, opIdx), sheet, visited, definedNames, allSheets, cache)
  const right = evaluateFormulaExpr(s.slice(opIdx + opStr.length), sheet, visited, definedNames, allSheets, cache)
  const lNum = Number(left)
  const rNum = Number(right)
  const bothNums = left !== '' && right !== '' && Number.isFinite(lNum) && Number.isFinite(rNum)
  if (opStr === '=') return bothNums ? lNum === rNum : left === right
  if (opStr === '!=' || opStr === '<>') return bothNums ? lNum !== rNum : left !== right
  if (opStr === '>') return lNum > rNum
  if (opStr === '<') return lNum < rNum
  if (opStr === '>=') return lNum >= rNum
  if (opStr === '<=') return lNum <= rNum
  return false
}

function evalRangeValues(
  rangeToken: string,
  sheet: XlsxSheet,
  visited: Set<string>,
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[],
  cache?: Map<string, string>
): string[] {
  const { targetSheet, refPart } = resolveSheetToken(rangeToken, sheet, allSheets)
  return expandRange(refPart).map((r) =>
    parseCellRef(r) ? evaluateCell(r, targetSheet, visited, definedNames, allSheets, cache) : r
  )
}

function evalFunctionCall(
  fn: string,
  argsRaw: string,
  sheet: XlsxSheet,
  visited: Set<string>,
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[],
  cache?: Map<string, string>
): string {
  const args = argsRaw.trim() ? splitTopArgs(argsRaw) : []
  const valAt = (i: number): string =>
    args[i] !== undefined
      ? evaluateFormulaExpr(args[i], sheet, visited, definedNames, allSheets, cache)
      : ''

  switch (fn) {
    case 'IF': {
      const passed = evalCondition(args[0] ?? '', sheet, visited, definedNames, allSheets, cache)
      return valAt(passed ? 1 : 2)
    }
    case 'IFERROR': {
      try {
        const v = valAt(0)
        return v.startsWith('#') ? valAt(1) : v
      } catch {
        return valAt(1)
      }
    }
    case 'AND':
      return args.every((a) => evalCondition(a, sheet, visited, definedNames, allSheets, cache))
        ? 'TRUE'
        : 'FALSE'
    case 'OR':
      return args.some((a) => evalCondition(a, sheet, visited, definedNames, allSheets, cache))
        ? 'TRUE'
        : 'FALSE'
    case 'NOT':
      return evalCondition(args[0] ?? '', sheet, visited, definedNames, allSheets, cache)
        ? 'FALSE'
        : 'TRUE'
    case 'ABS': {
      const n = Number(valAt(0))
      return String(Math.abs(Number.isFinite(n) ? n : 0))
    }
    case 'ROUND': {
      const n = Number(valAt(0))
      const d = Number(valAt(1)) || 0
      return String(Number((Number.isFinite(n) ? n : 0).toFixed(Math.max(0, d))))
    }
    case 'UPPER':
      return valAt(0).toUpperCase()
    case 'LOWER':
      return valAt(0).toLowerCase()
    case 'TRIM':
      return valAt(0).trim().replace(/\s+/g, ' ')
    case 'LEN':
      return String(valAt(0).length)
    case 'LEFT':
      return valAt(0).slice(0, Math.max(0, Number(valAt(1)) || 1))
    case 'RIGHT': {
      const s = valAt(0)
      const n = Math.max(0, Number(valAt(1)) || 1)
      return n === 0 ? '' : s.slice(-n)
    }
    case 'MID': {
      const s = valAt(0)
      const start = Math.max(1, Number(valAt(1)) || 1) - 1
      const count = Math.max(0, Number(valAt(2)) || 0)
      return s.slice(start, start + count)
    }
    case 'CONCAT':
      return args
        .flatMap((a) =>
          a.includes(':')
            ? evalRangeValues(a, sheet, visited, definedNames, allSheets, cache)
            : [evaluateFormulaExpr(a, sheet, visited, definedNames, allSheets, cache)]
        )
        .join('')
    case 'TEXTJOIN': {
      const delim = valAt(0)
      const ignoreEmpty = valAt(1).toLowerCase() !== 'false' && valAt(1) !== '0'
      const items = args.slice(2).flatMap((a) =>
        a.includes(':')
          ? evalRangeValues(a, sheet, visited, definedNames, allSheets, cache)
          : [evaluateFormulaExpr(a, sheet, visited, definedNames, allSheets, cache)]
      )
      return (ignoreEmpty ? items.filter((v) => v !== '') : items).join(delim)
    }
    case 'SUBSTITUTE': {
      const text = valAt(0)
      const oldStr = valAt(1)
      const newStr = valAt(2)
      return oldStr ? text.split(oldStr).join(newStr) : text
    }
    case 'TODAY': {
      const d = new Date()
      const pad = (n: number) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    }
    case 'NOW': {
      const d = new Date()
      const pad = (n: number) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
    case 'DATE': {
      const y = Number(valAt(0))
      const m = Number(valAt(1))
      const d = Number(valAt(2))
      const dt = new Date(Date.UTC(y, m - 1, d))
      return Number.isNaN(dt.getTime()) ? '#ERR!' : dt.toISOString().slice(0, 10)
    }
    case 'YEAR':
    case 'MONTH':
    case 'DAY': {
      const dt = new Date(valAt(0))
      if (Number.isNaN(dt.getTime())) return '#ERR!'
      if (fn === 'YEAR') return String(dt.getUTCFullYear())
      if (fn === 'MONTH') return String(dt.getUTCMonth() + 1)
      return String(dt.getUTCDate())
    }
    case 'DATEDIF': {
      const s = new Date(valAt(0))
      const e = new Date(valAt(1))
      const unit = valAt(2).toUpperCase()
      if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return '#ERR!'
      if (unit === 'D') return String(Math.floor((e.getTime() - s.getTime()) / 86_400_000))
      if (unit === 'M') {
        return String((e.getUTCFullYear() - s.getUTCFullYear()) * 12 + (e.getUTCMonth() - s.getUTCMonth()))
      }
      if (unit === 'Y') return String(e.getUTCFullYear() - s.getUTCFullYear())
      return '#ERR!'
    }
    case 'SUMIF':
    case 'COUNTIF':
    case 'AVERAGEIF': {
      const condVals = evalRangeValues(args[0] ?? '', sheet, visited, definedNames, allSheets, cache)
      const crit = valAt(1)
      const targetVals =
        fn !== 'COUNTIF' && args[2]
          ? evalRangeValues(args[2], sheet, visited, definedNames, allSheets, cache)
          : condVals
      const matched: number[] = []
      let count = 0
      condVals.forEach((v, idx) => {
        if (matchesCriteria(v, crit)) {
          count++
          const n = Number(targetVals[idx] ?? '')
          if ((targetVals[idx] ?? '') !== '' && Number.isFinite(n)) matched.push(n)
        }
      })
      if (fn === 'COUNTIF') return String(count)
      if (matched.length === 0) return '0'
      const sum = matched.reduce((a, b) => a + b, 0)
      return fn === 'SUMIF' ? String(sum) : String(sum / matched.length)
    }
    case 'COUNTIFS':
    case 'SUMIFS': {
      const isSum = fn === 'SUMIFS'
      const sumVals = isSum
        ? evalRangeValues(args[0] ?? '', sheet, visited, definedNames, allSheets, cache)
        : []
      const pairStart = isSum ? 1 : 0
      const pairs: Array<{ vals: string[]; crit: string }> = []
      for (let i = pairStart; i + 1 < args.length; i += 2) {
        pairs.push({
          vals: evalRangeValues(args[i], sheet, visited, definedNames, allSheets, cache),
          crit: valAt(i + 1)
        })
      }
      if (!pairs.length) return '0'
      const len = isSum ? sumVals.length : pairs[0].vals.length
      let count = 0
      let sum = 0
      for (let idx = 0; idx < len; idx++) {
        if (pairs.every((p) => matchesCriteria(p.vals[idx] ?? '', p.crit))) {
          count++
          if (isSum) {
            const raw = sumVals[idx] ?? ''
            const n = Number(raw)
            if (raw !== '' && Number.isFinite(n)) sum += n
          }
        }
      }
      return String(isSum ? sum : count)
    }
    case 'VLOOKUP': {
      const key = valAt(0)
      const { targetSheet, refPart } = resolveSheetToken(args[1] ?? '', sheet, allSheets)
      const bounds = parseRangeRef(refPart)
      const colOffset = (Number(valAt(2)) || 1) - 1
      const exact = args[3] === undefined ? true : valAt(3).toLowerCase() !== 'true' && valAt(3) !== '1'
      if (!bounds || colOffset < 0 || bounds.minC + colOffset > bounds.maxC) return '#REF!'
      let approxRow = -1
      const keyNum = Number(key)
      for (let r = bounds.minR; r <= bounds.maxR; r++) {
        const candidate = evaluateCell(cellRef(r, bounds.minC), targetSheet, visited, definedNames, allSheets, cache)
        if (exact) {
          if (candidate.toLowerCase() === key.toLowerCase()) {
            return evaluateCell(cellRef(r, bounds.minC + colOffset), targetSheet, visited, definedNames, allSheets, cache)
          }
        } else if (candidate !== '' && Number.isFinite(Number(candidate)) && Number(candidate) <= keyNum) {
          approxRow = r
        }
      }
      if (!exact && approxRow >= 0) {
        return evaluateCell(cellRef(approxRow, bounds.minC + colOffset), targetSheet, visited, definedNames, allSheets, cache)
      }
      return '#N/A'
    }
    case 'XLOOKUP': {
      const key = valAt(0)
      const lookupVals = evalRangeValues(args[1] ?? '', sheet, visited, definedNames, allSheets, cache)
      const returnVals = evalRangeValues(args[2] ?? '', sheet, visited, definedNames, allSheets, cache)
      const notFound = args[3] !== undefined ? valAt(3) : '#N/A'
      const idx = lookupVals.findIndex((v) => v.toLowerCase() === key.toLowerCase())
      return idx >= 0 ? (returnVals[idx] ?? '') : notFound
    }
    case 'INDEX': {
      const { targetSheet, refPart } = resolveSheetToken(args[0] ?? '', sheet, allSheets)
      const bounds = parseRangeRef(refPart)
      if (!bounds) return '#REF!'
      const rOff = Math.max(1, Number(valAt(1)) || 1) - 1
      const cOff = Math.max(1, Number(valAt(2)) || 1) - 1
      const r = bounds.minR + rOff
      const c = bounds.minC + cOff
      if (r > bounds.maxR || c > bounds.maxC) return '#REF!'
      return evaluateCell(cellRef(r, c), targetSheet, visited, definedNames, allSheets, cache)
    }
    case 'MATCH': {
      const key = valAt(0)
      const vals = evalRangeValues(args[1] ?? '', sheet, visited, definedNames, allSheets, cache)
      const idx = vals.findIndex((v) => v.toLowerCase() === key.toLowerCase())
      return idx >= 0 ? String(idx + 1) : '#N/A'
    }
    case 'COUNTA': {
      const vals = args.flatMap((a) =>
        a.includes(':')
          ? evalRangeValues(a, sheet, visited, definedNames, allSheets, cache)
          : [evaluateFormulaExpr(a, sheet, visited, definedNames, allSheets, cache)]
      )
      return String(vals.filter((v) => v !== '').length)
    }
    case 'SUM':
    case 'AVERAGE':
    case 'AVG':
    case 'MIN':
    case 'MAX':
    case 'COUNT': {
      const vals = args.flatMap((a) =>
        a.includes(':') || resolveSheetToken(a, sheet, allSheets).refPart.includes(':')
          ? evalRangeValues(a, sheet, visited, definedNames, allSheets, cache)
          : [evaluateFormulaExpr(a, sheet, visited, definedNames, allSheets, cache)]
      )
      const nums = vals.map(Number).filter((_, i) => vals[i] !== '' && Number.isFinite(Number(vals[i])))
      if (fn === 'COUNT') return String(nums.length)
      if (nums.length === 0) return '0'
      if (fn === 'SUM') return String(nums.reduce((a, b) => a + b, 0))
      if (fn === 'AVERAGE' || fn === 'AVG') return String(nums.reduce((a, b) => a + b, 0) / nums.length)
      if (fn === 'MIN') return String(Math.min(...nums))
      return String(Math.max(...nums))
    }
    default:
      return '#NAME?'
  }
}

function evaluateFormulaExpr(
  expr: string,
  sheet: XlsxSheet,
  visited: Set<string>,
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[],
  cache?: Map<string, string>
): string {
  const trimmed = expr.trim()
  if (/^".*"$/.test(trimmed)) return trimmed.slice(1, -1)
  if (/^(?:TRUE|FALSE)$/i.test(trimmed)) return trimmed.toUpperCase()
  const topFn = /^([A-Z_][A-Z0-9_]*)\s*\(([\s\S]*)\)$/i.exec(trimmed)
  if (topFn) {
    // Verify the outer parens wrap the entire expression.
    let depth = 0
    let inQuote = false
    let wrapsAll = true
    const startIdx = trimmed.indexOf('(')
    for (let i = startIdx; i < trimmed.length; i++) {
      const ch = trimmed[i]
      if (ch === '"') inQuote = !inQuote
      else if (!inQuote && ch === '(') depth++
      else if (!inQuote && ch === ')') {
        depth--
        if (depth === 0 && i < trimmed.length - 1) {
          wrapsAll = false
          break
        }
      }
    }
    if (wrapsAll) {
      return evalFunctionCall(topFn[1].toUpperCase(), topFn[2], sheet, visited, definedNames, allSheets, cache)
    }
  }

  // Evaluate nested function calls inside arithmetic expressions.
  let expanded = trimmed
  for (let pass = 0; pass < 8; pass++) {
    const next = expanded.replace(
      /\b([A-Z_][A-Z0-9_]*)\s*\(([^()]*)\)/gi,
      (_m, fnName: string, inner: string) => {
        const res = evalFunctionCall(fnName.toUpperCase(), inner, sheet, visited, definedNames, allSheets, cache)
        return res === '' ? '0' : Number.isFinite(Number(res)) ? res : `"${res}"`
      }
    )
    if (next === expanded) break
    expanded = next
  }

  const singleCross = resolveSheetToken(expanded, sheet, allSheets)
  if (parseCellRef(singleCross.refPart) && !/[+\-*/^()]/.test(singleCross.refPart)) {
    return evaluateCell(singleCross.refPart, singleCross.targetSheet, visited, definedNames, allSheets, cache)
  }

  // Resolve cross-sheet cell references then local cell references.
  const withCrossRefs = expanded.replace(
    /(?:'([^']+)'|([A-Za-z0-9_.]+))!(\$?[A-Z]{1,3}\$?\d+)\b/gi,
    (_m, qName?: string, plainName?: string, cellId?: string) => {
      const name = (qName ?? plainName ?? '').trim().toLowerCase()
      const target = allSheets?.find((s) => s.name.toLowerCase() === name) ?? sheet
      const val = evaluateCell(cellId ?? '', target, visited, definedNames, allSheets, cache)
      if (val === '') return '0'
      const num = Number(val)
      return Number.isFinite(num) ? String(num) : 'NaN'
    }
  )

  const withRefs = withCrossRefs.replace(/\b(\$?[A-Z]{1,3}\$?\d+)\b/gi, (_m, cellId: string) => {
    const val = evaluateCell(cellId, sheet, visited, definedNames, allSheets, cache)
    if (val === '') return '0'
    const num = Number(val)
    return Number.isFinite(num) ? String(num) : 'NaN'
  })

  if (/^".*"$/.test(withRefs.trim())) return withRefs.trim().slice(1, -1)
  if (withRefs.trim().startsWith('#')) return withRefs.trim()
  const result = evalArithmetic(withRefs)
  return Number.isInteger(result) ? String(result) : String(Number(result.toFixed(4)))
}

function substituteDefinedNames(formula: string, definedNames?: DefinedName[]): string {
  if (!definedNames || definedNames.length === 0) return formula
  let out = formula
  for (const dn of definedNames) {
    if (!dn.name || !dn.ranges[0]) continue
    const range = dn.ranges[0].includes('!') ? dn.ranges[0].split('!')[1] : dn.ranges[0]
    const escaped = dn.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    out = out.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), range.replace(/\$/g, ''))
  }
  return out
}

export function evaluateCell(
  ref: string,
  sheet: XlsxSheet,
  visited = new Set<string>(),
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[],
  cache?: Map<string, string>
): string {
  const key = ref.replace(/\$/g, '').toUpperCase()
  const cycleKey = `${sheet.id}:${key}`
  const hit = cache?.get(cycleKey)
  if (hit !== undefined) return hit
  const cell = sheet.cells[key]
  if (!cell) return ''
  if (cell.t === 'error' && cell.error) return cell.error
  if (cell.t === 'hyperlink' && cell.hyperlink) return cell.hyperlink.text || cell.hyperlink.hyperlink
  if (cell.t === 'richText' && cell.richText?.length) {
    return cell.richText.map((r) => r.text).join('')
  }
  const raw = cell.v ?? ''
  if (!raw.startsWith('=')) return raw
  if (visited.has(cycleKey)) return '#CYCLE!'

  const nextVisited = new Set(visited)
  nextVisited.add(cycleKey)

  const formula = substituteDefinedNames(raw.slice(1).trim(), definedNames)
  let result: string
  try {
    result = evaluateFormulaExpr(formula, sheet, nextVisited, definedNames, allSheets, cache)
  } catch {
    result = '#ERR!'
  }
  if ((result === '#NAME?' || result === '#ERR!') && cell.cached !== undefined) {
    result = cell.cached
  }
  cache?.set(cycleKey, result)
  return result
}

export function resolveListOptions(
  dv: DataValidation | undefined,
  sheet?: XlsxSheet,
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[],
  cache?: Map<string, string>
): string[] | null {
  if (dv?.type !== 'list') return null
  const raw = (dv.formulae[0] ?? '').trim()
  if (!raw) return []
  const cleaned = raw.replace(/^=/, '').trim()
  if (sheet && !/^".*"$/.test(cleaned) && (cleaned.includes(':') || cleaned.includes('!'))) {
    const vals = evalRangeValues(cleaned, sheet, new Set(), definedNames, allSheets, cache)
    return [...new Set(vals.map((v) => v.trim()).filter(Boolean))]
  }
  return raw
    .replace(/^"|"$/g, '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function validateCellInput(
  value: string,
  dv?: DataValidation,
  sheet?: XlsxSheet,
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[]
): { valid: boolean; message?: string } {
  if (!dv) return { valid: true }
  if (value === '' && dv.allowBlank !== false) return { valid: true }

  if (dv.type === 'list') {
    const items = resolveListOptions(dv, sheet, definedNames, allSheets) ?? []
    if (!items.includes(value)) {
      return { valid: false, message: dv.error || `Value must be one of: ${items.join(', ')}` }
    }
    return { valid: true }
  }

  if (dv.type === 'whole' || dv.type === 'decimal') {
    const num = Number(value)
    if (!Number.isFinite(num) || (dv.type === 'whole' && !Number.isInteger(num))) {
      return {
        valid: false,
        message: dv.error || `Must be a valid ${dv.type === 'whole' ? 'whole number' : 'decimal'}`
      }
    }
    const a = Number(dv.formulae[0])
    const b = Number(dv.formulae[1])
    const op = dv.operator ?? 'between'
    let ok = true
    if (op === 'between') ok = num >= a && num <= b
    else if (op === 'notBetween') ok = num < a || num > b
    else if (op === 'equal') ok = num === a
    else if (op === 'notEqual') ok = num !== a
    else if (op === 'greaterThan') ok = num > a
    else if (op === 'lessThan') ok = num < a
    else if (op === 'greaterThanOrEqual') ok = num >= a
    else if (op === 'lessThanOrEqual') ok = num <= a
    return ok ? { valid: true } : { valid: false, message: dv.error || 'Value out of allowed range' }
  }

  if (dv.type === 'textLength') {
    const len = value.length
    const a = Number(dv.formulae[0])
    const b = Number(dv.formulae[1])
    const op = dv.operator ?? 'lessThanOrEqual'
    let ok = true
    if (op === 'between') ok = len >= a && len <= b
    else if (op === 'equal') ok = len === a
    else if (op === 'greaterThan') ok = len > a
    else if (op === 'lessThan') ok = len < a
    else if (op === 'lessThanOrEqual') ok = len <= a
    else if (op === 'greaterThanOrEqual') ok = len >= a
    return ok ? { valid: true } : { valid: false, message: dv.error || 'Text length constraint failed' }
  }

  return { valid: true }
}

export function evaluateConditionalStyle(
  row: number,
  col: number,
  evaluatedValue: string,
  sheet: XlsxSheet
): { style?: CellFormat; dataBarPercent?: number; dataBarColor?: string } {
  const cfs = sheet.conditionalFormattings
  if (!cfs || cfs.length === 0) return {}
  let mergedStyle: CellFormat | undefined
  let dataBarPercent: number | undefined
  let dataBarColor: string | undefined

  for (const cf of cfs) {
    const bounds = parseRangeRef(cf.ref)
    if (!bounds) continue
    if (row < bounds.minR || row > bounds.maxR || col < bounds.minC || col > bounds.maxC) continue

    for (const rule of cf.rules) {
      const numVal = Number(evaluatedValue)
      const isNum = evaluatedValue !== '' && Number.isFinite(numVal)

      if (rule.type === 'cellIs' && isNum) {
        const target1 = Number(rule.formulae?.[0])
        const target2 = Number(rule.formulae?.[1])
        let match = false
        if (rule.operator === 'greaterThan') match = numVal > target1
        else if (rule.operator === 'lessThan') match = numVal < target1
        else if (rule.operator === 'equal') match = numVal === target1
        else if (rule.operator === 'notEqual') match = numVal !== target1
        else if (rule.operator === 'between') match = numVal >= target1 && numVal <= target2
        if (match && rule.style) mergedStyle = { ...mergedStyle, ...rule.style }
      } else if (rule.type === 'containsText' && rule.text) {
        if (evaluatedValue.toLowerCase().includes(rule.text.toLowerCase()) && rule.style) {
          mergedStyle = { ...mergedStyle, ...rule.style }
        }
      } else if (rule.type === 'dataBar' && isNum) {
        const vals: number[] = []
        for (let r = bounds.minR; r <= bounds.maxR; r++) {
          for (let c = bounds.minC; c <= bounds.maxC; c++) {
            const v = Number(evaluateCell(cellRef(r, c), sheet))
            if (Number.isFinite(v)) vals.push(v)
          }
        }
        const min = Math.min(0, ...vals)
        const max = Math.max(1, ...vals)
        dataBarPercent = max === min ? 100 : Math.max(0, Math.min(100, ((numVal - min) / (max - min)) * 100))
        dataBarColor = rule.color || '#6366f1'
      } else if (rule.type === 'aboveAverage' && isNum) {
        const vals: number[] = []
        for (let r = bounds.minR; r <= bounds.maxR; r++) {
          for (let c = bounds.minC; c <= bounds.maxC; c++) {
            const v = Number(evaluateCell(cellRef(r, c), sheet))
            if (Number.isFinite(v)) vals.push(v)
          }
        }
        const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0
        if (numVal > avg && rule.style) mergedStyle = { ...mergedStyle, ...rule.style }
      }
    }
  }
  return { style: mergedStyle, dataBarPercent, dataBarColor }
}

export function exportSheetToCsv(sheet: XlsxSheet, definedNames?: DefinedName[]): string {
  const lines: string[] = []
  for (let r = 0; r < sheet.rows; r++) {
    const rowVals: string[] = []
    let hasContent = false
    for (let c = 0; c < sheet.cols; c++) {
      const val = evaluateCell(cellRef(r, c), sheet, new Set(), definedNames)
      if (val !== '') hasContent = true
      const escaped = /[",\n]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val
      rowVals.push(escaped)
    }
    if (hasContent) lines.push(rowVals.join(','))
  }
  return lines.join('\n')
}

export function importCsvToSheet(csvText: string, name = 'Imported'): XlsxSheet {
  const rows: string[][] = []
  let currentRow: string[] = []
  let currentField = ''
  let inQuotes = false

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i]
    if (inQuotes) {
      if (ch === '"' && csvText[i + 1] === '"') {
        currentField += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        currentField += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      currentRow.push(currentField)
      currentField = ''
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && csvText[i + 1] === '\n') i++
      currentRow.push(currentField)
      rows.push(currentRow)
      currentRow = []
      currentField = ''
    } else {
      currentField += ch
    }
  }
  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField)
    rows.push(currentRow)
  }

  const maxCols = Math.max(10, ...rows.map((r) => r.length))
  const maxRows = Math.max(25, rows.length)
  const cells: Record<string, XlsxCell> = {}
  rows.forEach((r, rIdx) => {
    r.forEach((val, cIdx) => {
      if (val !== '') {
        cells[cellRef(rIdx, cIdx)] = { v: val }
      }
    })
  })

  return {
    id: crypto.randomUUID(),
    name,
    rows: maxRows,
    cols: maxCols,
    cells
  }
}

export function formatCellDisplay(value: string, fmt?: CellFormat, cellType?: CellValueType): string {
  if (!value || value.startsWith('#')) return value
  if (cellType === 'boolean') {
    const lower = value.toLowerCase()
    if (lower === 'true' || lower === '1') return 'TRUE'
    if (lower === 'false' || lower === '0') return 'FALSE'
  }
  if (!fmt?.numFmt || fmt.numFmt === 'general' || fmt.numFmt === 'text') return value
  if (fmt.numFmt === 'date') {
    const d = new Date(value)
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10)
    return value
  }
  if (fmt.numFmt === 'time') {
    const d = new Date(value)
    if (!Number.isNaN(d.getTime())) return d.toTimeString().slice(0, 8)
    return value
  }
  const num = Number(value)
  if (!Number.isFinite(num)) return value
  if (fmt.numFmt === 'number') {
    return new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(num)
  }
  if (fmt.numFmt === 'currency') {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: 'USD'
    }).format(num)
  }
  if (fmt.numFmt === 'percent') {
    return `${Number((num * 100).toFixed(2))}%`
  }
  if (fmt.numFmt === 'scientific') {
    return num.toExponential(2).toUpperCase()
  }
  if (fmt.numFmt === 'fraction') {
    const whole = Math.trunc(num)
    const frac = Math.abs(num - whole)
    if (frac < 1e-6) return String(whole)
    const denom = 8
    const numer = Math.round(frac * denom)
    return whole !== 0 ? `${whole} ${numer}/${denom}` : `${numer}/${denom}`
  }
  const custom = fmt.numFmt.split(';')[0].trim()
  const suffixMatch = /^(.*?)"([^"]*)"\s*$/.exec(custom)
  const suffix = suffixMatch ? suffixMatch[2] : ''
  const core = suffixMatch ? suffixMatch[1].trim() : custom
  const decMatch = /\.(0+)/.exec(core)
  const decimals = decMatch ? decMatch[1].length : 0
  if (core.endsWith('%')) {
    return `${(num * 100).toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })}%${suffix}`
  }
  if (core.includes('$')) {
    return `${num.toLocaleString(undefined, {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })}${suffix}`
  }
  if (/[#0]/.test(core)) {
    const useGrouping = core.includes(',')
    return `${num.toLocaleString(undefined, {
      useGrouping,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })}${suffix}`
  }
  return value
}

export function getSheetFreeze(sheet: XlsxSheet): { xSplit: number; ySplit: number } {
  const view = sheet.views?.[0]
  if (view?.state === 'frozen') {
    return { xSplit: view.xSplit ?? 0, ySplit: view.ySplit ?? 0 }
  }
  if (sheet.freezeHeader) return { xSplit: 0, ySplit: 1 }
  return { xSplit: 0, ySplit: 0 }
}

export function createSheet(name: string): XlsxSheet {
  return {
    id: crypto.randomUUID(),
    name,
    rows: 25,
    cols: 10,
    state: 'visible',
    properties: { showGridLines: true },
    cells: {}
  }
}

export function createDefaultWorkbook(): XlsxWorkbook {
  return {
    version: 1,
    properties: {
      creator: 'NoteVault',
      created: new Date().toISOString()
    },
    calcProperties: { fullCalcOnLoad: true },
    sheets: [
      {
        id: crypto.randomUUID(),
        name: 'Sheet1',
        rows: 25,
        cols: 10,
        state: 'visible',
        properties: { showGridLines: true },
        cells: {}
      }
    ]
  }
}

export function parseWorkbook(raw: string): XlsxWorkbook {
  try {
    const parsed = JSON.parse(raw) as Partial<XlsxWorkbook>
    if (parsed && Array.isArray(parsed.sheets) && parsed.sheets.length > 0) {
      return {
        version: 1,
        properties: parsed.properties,
        views: parsed.views,
        calcProperties: parsed.calcProperties,
        definedNames: parsed.definedNames,
        media: parsed.media,
        sheets: parsed.sheets.map((sheet, index) => ({
          ...sheet,
          id: typeof sheet.id === 'string' && sheet.id ? sheet.id : crypto.randomUUID(),
          name:
            typeof sheet.name === 'string' && sheet.name.trim()
              ? sheet.name.trim()
              : `Sheet${index + 1}`,
          rows: typeof sheet.rows === 'number' && sheet.rows >= 10 ? sheet.rows : 25,
          cols: typeof sheet.cols === 'number' && sheet.cols >= 5 ? sheet.cols : 10,
          freezeHeader: Boolean(sheet.freezeHeader),
          state: sheet.state ?? 'visible',
          cells: sheet.cells && typeof sheet.cells === 'object' ? sheet.cells : {}
        }))
      }
    }
  } catch {
    // Fallback to default workbook when empty or invalid JSON.
  }
  return createDefaultWorkbook()
}

export function serializeWorkbook(workbook: XlsxWorkbook): string {
  return JSON.stringify(workbook)
}

export function shiftFormulaRefs(formula: string, dRow: number, dCol: number): string {
  if (!formula.startsWith('=')) return formula
  return formula.replace(/(\$?)([A-Z]{1,3})(\$?)(\d+)\b/gi, (_m, cLock, colStr, rLock, rowStr) => {
    const colIdx = letterToColIndex(colStr.toUpperCase())
    const rowIdx = Number(rowStr) - 1
    const nextCol = cLock ? colIdx : Math.max(0, colIdx + dCol)
    const nextRow = rLock ? rowIdx : Math.max(0, rowIdx + dRow)
    return `${cLock}${colIndexToLetter(nextCol)}${rLock}${nextRow + 1}`
  })
}

export function autoFillCells(
  sheet: XlsxSheet,
  sourceBounds: RangeBounds,
  targetBounds: RangeBounds
): XlsxSheet {
  const nextCells = { ...sheet.cells }
  const srcRows = sourceBounds.maxR - sourceBounds.minR + 1
  const srcCols = sourceBounds.maxC - sourceBounds.minC + 1

  for (let r = targetBounds.minR; r <= targetBounds.maxR; r++) {
    for (let c = targetBounds.minC; c <= targetBounds.maxC; c++) {
      if (
        r >= sourceBounds.minR &&
        r <= sourceBounds.maxR &&
        c >= sourceBounds.minC &&
        c <= sourceBounds.maxC
      ) {
        continue
      }
      const srcR = sourceBounds.minR + (((r - sourceBounds.minR) % srcRows) + srcRows) % srcRows
      const srcC = sourceBounds.minC + (((c - sourceBounds.minC) % srcCols) + srcCols) % srcCols
      const srcCell = sheet.cells[cellRef(srcR, srcC)]
      if (!srcCell) continue
      const dR = r - srcR
      const dC = c - srcC
      let nextVal = srcCell.v ?? ''
      if (nextVal.startsWith('=')) {
        nextVal = shiftFormulaRefs(nextVal, dR, dC)
      } else if (srcRows >= 2 && dC === 0) {
        const prev = Number(sheet.cells[cellRef(sourceBounds.maxR - 1, srcC)]?.v)
        const last = Number(sheet.cells[cellRef(sourceBounds.maxR, srcC)]?.v)
        if (Number.isFinite(prev) && Number.isFinite(last)) {
          nextVal = String(last + (last - prev) * (r - sourceBounds.maxR))
        }
      } else if (srcCols >= 2 && dR === 0) {
        const prev = Number(sheet.cells[cellRef(srcR, sourceBounds.maxC - 1)]?.v)
        const last = Number(sheet.cells[cellRef(srcR, sourceBounds.maxC)]?.v)
        if (Number.isFinite(prev) && Number.isFinite(last)) {
          nextVal = String(last + (last - prev) * (c - sourceBounds.maxC))
        }
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(nextVal)) {
        const dt = new Date(nextVal)
        if (!Number.isNaN(dt.getTime())) {
          dt.setUTCDate(dt.getUTCDate() + dR + dC)
          nextVal = dt.toISOString().slice(0, 10)
        }
      }
      nextCells[cellRef(r, c)] = { ...srcCell, v: nextVal }
    }
  }
  return { ...sheet, cells: nextCells }
}

export function removeDuplicateRows(
  sheet: XlsxSheet,
  bounds: RangeBounds
): { sheet: XlsxSheet; removed: number } {
  const seen = new Set<string>()
  const keptRows: Array<Record<number, XlsxCell | undefined>> = []
  let removed = 0
  for (let r = bounds.minR; r <= bounds.maxR; r++) {
    const rowVals: string[] = []
    const rowMap: Record<number, XlsxCell | undefined> = {}
    for (let c = bounds.minC; c <= bounds.maxC; c++) {
      const cell = sheet.cells[cellRef(r, c)]
      rowVals.push(cell?.v ?? '')
      rowMap[c] = cell
    }
    const sig = JSON.stringify(rowVals)
    if (seen.has(sig)) {
      removed++
    } else {
      seen.add(sig)
      keptRows.push(rowMap)
    }
  }
  if (removed === 0) return { sheet, removed: 0 }
  const nextCells = { ...sheet.cells }
  for (let r = bounds.minR; r <= bounds.maxR; r++) {
    const idx = r - bounds.minR
    for (let c = bounds.minC; c <= bounds.maxC; c++) {
      const ref = cellRef(r, c)
      const val = keptRows[idx]?.[c]
      if (val) nextCells[ref] = val
      else delete nextCells[ref]
    }
  }
  return { sheet: { ...sheet, cells: nextCells }, removed }
}

export function textToColumns(
  sheet: XlsxSheet,
  col: number,
  rowStart: number,
  rowEnd: number,
  delimiter: string
): XlsxSheet {
  const nextCells = { ...sheet.cells }
  let maxCols = sheet.cols
  for (let r = rowStart; r <= rowEnd; r++) {
    const raw = sheet.cells[cellRef(r, col)]?.v ?? ''
    if (!raw.includes(delimiter)) continue
    const parts = raw.split(delimiter).map((s) => s.trim())
    if (col + parts.length > maxCols) maxCols = col + parts.length
    parts.forEach((part, offset) => {
      const ref = cellRef(r, col + offset)
      nextCells[ref] = { ...nextCells[ref], v: part }
    })
  }
  return { ...sheet, cols: maxCols, cells: nextCells }
}

export function exportRangeToMarkdown(
  sheet: XlsxSheet,
  bounds: RangeBounds,
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[]
): string {
  const rows: string[][] = []
  for (let r = bounds.minR; r <= bounds.maxR; r++) {
    const row: string[] = []
    for (let c = bounds.minC; c <= bounds.maxC; c++) {
      const val = evaluateCell(cellRef(r, c), sheet, new Set(), definedNames, allSheets)
      row.push(val.replace(/\|/g, '\\|'))
    }
    rows.push(row)
  }
  if (rows.length === 0) return ''
  const header = `| ${rows[0].join(' | ')} |`
  const sep = `| ${rows[0].map(() => '---').join(' | ')} |`
  const body = rows.slice(1).map((r) => `| ${r.join(' | ')} |`)
  return [header, sep, ...body].join('\n')
}

export function importMarkdownTable(
  sheet: XlsxSheet,
  startRow: number,
  startCol: number,
  mdText: string
): XlsxSheet {
  const lines = mdText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.startsWith('|'))
    .filter((l) => !/^\|[\s:|-]+\|$/.test(l))
  if (lines.length === 0) return sheet
  const nextCells = { ...sheet.cells }
  let neededRows = sheet.rows
  let neededCols = sheet.cols
  lines.forEach((line, rOff) => {
    const cells = line
      .slice(1, line.endsWith('|') ? -1 : undefined)
      .split('|')
      .map((c) => c.trim())
    cells.forEach((val, cOff) => {
      const r = startRow + rOff
      const c = startCol + cOff
      if (r + 1 > neededRows) neededRows = r + 1
      if (c + 1 > neededCols) neededCols = c + 1
      const ref = cellRef(r, c)
      nextCells[ref] = { ...nextCells[ref], v: val }
    })
  })
  return { ...sheet, rows: neededRows, cols: neededCols, cells: nextCells }
}

export function buildPivotSummary(
  sheet: XlsxSheet,
  bounds: RangeBounds,
  groupColOffset: number,
  valColOffset: number,
  agg: 'SUM' | 'COUNT' | 'AVERAGE',
  definedNames?: DefinedName[],
  allSheets?: XlsxSheet[]
): XlsxSheet {
  const groups = new Map<string, number[]>()
  const groupHeader =
    evaluateCell(cellRef(bounds.minR, bounds.minC + groupColOffset), sheet, new Set(), definedNames, allSheets) ||
    'Group'
  const valHeader =
    evaluateCell(cellRef(bounds.minR, bounds.minC + valColOffset), sheet, new Set(), definedNames, allSheets) ||
    'Value'
  for (let r = bounds.minR + 1; r <= bounds.maxR; r++) {
    const key =
      evaluateCell(cellRef(r, bounds.minC + groupColOffset), sheet, new Set(), definedNames, allSheets) ||
      '(Blank)'
    const rawVal = evaluateCell(cellRef(r, bounds.minC + valColOffset), sheet, new Set(), definedNames, allSheets)
    const num = Number(rawVal)
    const list = groups.get(key) ?? []
    if (agg === 'COUNT') list.push(rawVal !== '' ? 1 : 0)
    else if (rawVal !== '' && Number.isFinite(num)) list.push(num)
    groups.set(key, list)
  }
  const pivot = createSheet(`Pivot - ${sheet.name}`)
  pivot.cells = {
    A1: { v: groupHeader, f: { bold: true, bg: '#e0e7ff' } },
    B1: { v: `${agg}(${valHeader})`, f: { bold: true, align: 'right', bg: '#e0e7ff' } }
  }
  let rowIdx = 1
  for (const [k, nums] of groups.entries()) {
    const total = nums.reduce((a, b) => a + b, 0)
    const res =
      agg === 'COUNT'
        ? total
        : agg === 'AVERAGE'
          ? nums.length
            ? Number((total / nums.length).toFixed(4))
            : 0
          : Number(total.toFixed(4))
    pivot.cells[cellRef(rowIdx, 0)] = { v: k }
    pivot.cells[cellRef(rowIdx, 1)] = { v: String(res), f: { align: 'right' } }
    rowIdx++
  }
  pivot.rows = Math.max(25, rowIdx + 2)
  return pivot
}

export type SheetTemplateKey = 'budget' | 'habit' | 'invoice' | 'timeline'

export function createTemplateSheet(key: SheetTemplateKey): XlsxSheet {
  const s = createSheet(
    key === 'budget'
      ? 'Budget'
      : key === 'habit'
        ? 'Habit Tracker'
        : key === 'invoice'
          ? 'Invoice'
          : 'Timeline'
  )
  if (key === 'budget') {
    s.cells = {
      A1: { v: 'Category', f: { bold: true, bg: '#e0e7ff' } },
      B1: { v: 'Planned', f: { bold: true, align: 'right', bg: '#e0e7ff' } },
      C1: { v: 'Actual', f: { bold: true, align: 'right', bg: '#e0e7ff' } },
      D1: { v: 'Variance', f: { bold: true, align: 'right', bg: '#e0e7ff' } },
      A2: { v: 'Housing' },
      B2: { v: '1500', f: { numFmt: 'currency', align: 'right' } },
      C2: { v: '1500', f: { numFmt: 'currency', align: 'right' } },
      D2: { v: '=B2-C2', f: { numFmt: 'currency', align: 'right' } },
      A3: { v: 'Groceries' },
      B3: { v: '450', f: { numFmt: 'currency', align: 'right' } },
      C3: { v: '410', f: { numFmt: 'currency', align: 'right' } },
      D3: { v: '=B3-C3', f: { numFmt: 'currency', align: 'right' } },
      A4: { v: 'Total', f: { bold: true } },
      B4: { v: '=SUM(B2:B3)', f: { bold: true, numFmt: 'currency', align: 'right' } },
      C4: { v: '=SUM(C2:C3)', f: { bold: true, numFmt: 'currency', align: 'right' } },
      D4: { v: '=SUM(D2:D3)', f: { bold: true, numFmt: 'currency', align: 'right' } }
    }
  } else if (key === 'habit') {
    s.cells = {
      A1: { v: 'Habit', f: { bold: true, bg: '#dcfce7' } },
      B1: { v: 'Mon', f: { bold: true, align: 'center', bg: '#dcfce7' } },
      C1: { v: 'Tue', f: { bold: true, align: 'center', bg: '#dcfce7' } },
      D1: { v: 'Wed', f: { bold: true, align: 'center', bg: '#dcfce7' } },
      E1: { v: 'Done', f: { bold: true, align: 'right', bg: '#dcfce7' } },
      A2: { v: 'Read 20m' },
      B2: { v: '1', f: { align: 'center' } },
      C2: { v: '1', f: { align: 'center' } },
      D2: { v: '0', f: { align: 'center' } },
      E2: { v: '=SUM(B2:D2)', f: { bold: true, align: 'right' } },
      A3: { v: 'Workout' },
      B3: { v: '1', f: { align: 'center' } },
      C3: { v: '0', f: { align: 'center' } },
      D3: { v: '1', f: { align: 'center' } },
      E3: { v: '=SUM(B3:D3)', f: { bold: true, align: 'right' } }
    }
  } else if (key === 'invoice') {
    s.cells = {
      A1: { v: 'Service / Item', f: { bold: true, bg: '#fef3c7' } },
      B1: { v: 'Qty', f: { bold: true, align: 'right', bg: '#fef3c7' } },
      C1: { v: 'Unit Price', f: { bold: true, align: 'right', bg: '#fef3c7' } },
      D1: { v: 'Amount', f: { bold: true, align: 'right', bg: '#fef3c7' } },
      A2: { v: 'UI Design' },
      B2: { v: '10', f: { align: 'right' } },
      C2: { v: '85', f: { numFmt: 'currency', align: 'right' } },
      D2: { v: '=B2*C2', f: { numFmt: 'currency', align: 'right' } },
      A3: { v: 'Development' },
      B3: { v: '20', f: { align: 'right' } },
      C3: { v: '110', f: { numFmt: 'currency', align: 'right' } },
      D3: { v: '=B3*C3', f: { numFmt: 'currency', align: 'right' } },
      C4: { v: 'Total', f: { bold: true, align: 'right' } },
      D4: { v: '=SUM(D2:D3)', f: { bold: true, numFmt: 'currency', align: 'right' } }
    }
  } else {
    s.cells = {
      A1: { v: 'Task', f: { bold: true, bg: '#e0f2fe' } },
      B1: { v: 'Owner', f: { bold: true, bg: '#e0f2fe' } },
      C1: { v: 'Start', f: { bold: true, bg: '#e0f2fe' } },
      D1: { v: 'End', f: { bold: true, bg: '#e0f2fe' } },
      E1: { v: 'Days', f: { bold: true, align: 'right', bg: '#e0f2fe' } },
      A2: { v: 'Kickoff' },
      B2: { v: 'Alex' },
      C2: { v: '2026-01-05' },
      D2: { v: '2026-01-09' },
      E2: { v: '=DATEDIF(C2,D2,"D")', f: { align: 'right' } }
    }
  }
  return s
}
