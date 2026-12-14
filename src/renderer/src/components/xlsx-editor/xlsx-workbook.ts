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
  tl: { col: number; row: number }
  br?: { col: number; row: number }
  ext?: { width: number; height: number }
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

export function colIndexToLetter(index: number): string {
  let n = index
  let label = ''
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label
    n = Math.floor(n / 26) - 1
  }
  return label
}

export function letterToColIndex(letters: string): number {
  let col = 0
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64)
  }
  return col - 1
}

export function cellRef(row: number, col: number): string {
  return `${colIndexToLetter(col)}${row + 1}`
}

export function parseCellRef(ref: string): { row: number; col: number } | null {
  const match = /^\$?([A-Z]+)\$?(\d+)$/i.exec(ref.trim())
  if (!match) return null
  const col = letterToColIndex(match[1].toUpperCase())
  const row = Number(match[2]) - 1
  if (row < 0 || col < 0) return null
  return { row, col }
}

export interface RangeBounds {
  minR: number
  maxR: number
  minC: number
  maxC: number
}

export function parseRangeRef(rangeStr: string): RangeBounds | null {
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

function resolveArgValue(
  token: string,
  sheet: XlsxSheet,
  visited: Set<string>,
  definedNames?: DefinedName[]
): string {
  const trimmed = token.trim()
  if (/^".*"$/.test(trimmed)) return trimmed.slice(1, -1)
  if (parseCellRef(trimmed)) return evaluateCell(trimmed, sheet, visited, definedNames)
  return trimmed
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
  definedNames?: DefinedName[]
): string {
  const key = ref.toUpperCase()
  const cell = sheet.cells[key]
  if (!cell) return ''
  if (cell.t === 'error' && cell.error) return cell.error
  if (cell.t === 'hyperlink' && cell.hyperlink) return cell.hyperlink.text || cell.hyperlink.hyperlink
  if (cell.t === 'richText' && cell.richText?.length) {
    return cell.richText.map((r) => r.text).join('')
  }
  const raw = cell.v ?? ''
  if (!raw.startsWith('=')) return raw
  if (visited.has(key)) return '#CYCLE!'

  const nextVisited = new Set(visited)
  nextVisited.add(key)

  const formula = substituteDefinedNames(raw.slice(1).trim(), definedNames)
  try {
    const ifMatch = /^IF\s*\(([^,]+),([^,]+),([^)]+)\)$/i.exec(formula)
    if (ifMatch) {
      const condRaw = ifMatch[1].trim()
      const cmp = /^(.+?)(>=|<=|!=|<>|=|>|<)(.+)$/.exec(condRaw)
      if (cmp) {
        const left = resolveArgValue(cmp[1], sheet, nextVisited, definedNames)
        const right = resolveArgValue(cmp[3], sheet, nextVisited, definedNames)
        const lNum = Number(left)
        const rNum = Number(right)
        const bothNums =
          left !== '' && right !== '' && Number.isFinite(lNum) && Number.isFinite(rNum)
        const op = cmp[2]
        let passed = false
        if (op === '=') passed = bothNums ? lNum === rNum : left === right
        else if (op === '!=' || op === '<>') passed = bothNums ? lNum !== rNum : left !== right
        else if (op === '>') passed = lNum > rNum
        else if (op === '<') passed = lNum < rNum
        else if (op === '>=') passed = lNum >= rNum
        else if (op === '<=') passed = lNum <= rNum
        return resolveArgValue(passed ? ifMatch[2] : ifMatch[3], sheet, nextVisited, definedNames)
      }
    }

    const textFnMatch = /^(UPPER|LOWER|LEN|CONCAT)\s*\((.+)\)$/i.exec(formula)
    if (textFnMatch) {
      const fn = textFnMatch[1].toUpperCase()
      const args = textFnMatch[2]
        .split(',')
        .map((a) => resolveArgValue(a, sheet, nextVisited, definedNames))
      if (fn === 'UPPER') return (args[0] ?? '').toUpperCase()
      if (fn === 'LOWER') return (args[0] ?? '').toLowerCase()
      if (fn === 'LEN') return String((args[0] ?? '').length)
      if (fn === 'CONCAT') return args.join('')
    }

    const withFuncs = formula.replace(
      /\b(SUM|AVERAGE|AVG|MIN|MAX|COUNT|ABS|ROUND)\s*\(([^()]+)\)/gi,
      (_match, fnName: string, argsRaw: string) => {
        const upper = fnName.toUpperCase()
        if (upper === 'ABS') {
          const val = Number(resolveArgValue(argsRaw, sheet, nextVisited, definedNames))
          return String(Math.abs(Number.isFinite(val) ? val : 0))
        }
        if (upper === 'ROUND') {
          const [numArg, digitsArg = '0'] = argsRaw.split(',')
          const val = Number(resolveArgValue(numArg, sheet, nextVisited, definedNames))
          const digits = Number(resolveArgValue(digitsArg, sheet, nextVisited, definedNames)) || 0
          return String(Number((Number.isFinite(val) ? val : 0).toFixed(Math.max(0, digits))))
        }
        const tokens = argsRaw.split(',').flatMap((part) => expandRange(part))
        const nums: number[] = []
        for (const token of tokens) {
          const val = parseCellRef(token)
            ? evaluateCell(token, sheet, nextVisited, definedNames)
            : token
          const num = Number(val)
          if (val !== '' && Number.isFinite(num)) nums.push(num)
        }
        if (upper === 'COUNT') return String(nums.length)
        if (nums.length === 0) return '0'
        if (upper === 'SUM') return String(nums.reduce((a, b) => a + b, 0))
        if (upper === 'AVERAGE' || upper === 'AVG') {
          return String(nums.reduce((a, b) => a + b, 0) / nums.length)
        }
        if (upper === 'MIN') return String(Math.min(...nums))
        if (upper === 'MAX') return String(Math.max(...nums))
        return '0'
      }
    )

    const withRefs = withFuncs.replace(/\b([A-Z]{1,3}\d+)\b/gi, (_m, cellId: string) => {
      const val = evaluateCell(cellId, sheet, nextVisited, definedNames)
      if (val === '') return '0'
      const num = Number(val)
      return Number.isFinite(num) ? String(num) : 'NaN'
    })

    const result = evalArithmetic(withRefs)
    return Number.isInteger(result) ? String(result) : String(Number(result.toFixed(4)))
  } catch {
    return '#ERR!'
  }
}

export function validateCellInput(
  value: string,
  dv?: DataValidation
): { valid: boolean; message?: string } {
  if (!dv) return { valid: true }
  if (value === '' && dv.allowBlank !== false) return { valid: true }

  if (dv.type === 'list') {
    const rawList = (dv.formulae[0] ?? '').replace(/^"|"$/g, '')
    const items = rawList.split(',').map((s) => s.trim())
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
      title: 'Budget Overview',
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
        cells: {
          A1: { v: 'Item', f: { bold: true, bg: '#efe6f1' } },
          B1: { v: 'Q1', f: { bold: true, align: 'right', bg: '#efe6f1' } },
          C1: { v: 'Q2', f: { bold: true, align: 'right', bg: '#efe6f1' } },
          D1: { v: 'Total', f: { bold: true, align: 'right', bg: '#efe6f1' } },
          A2: { v: 'Design' },
          B2: { v: '1200', f: { align: 'right', numFmt: 'currency' } },
          C2: { v: '1450', f: { align: 'right', numFmt: 'currency' } },
          D2: { v: '=SUM(B2:C2)', f: { bold: true, align: 'right', numFmt: 'currency' } },
          A3: { v: 'Engineering' },
          B3: { v: '3400', f: { align: 'right', numFmt: 'currency' } },
          C3: { v: '3800', f: { align: 'right', numFmt: 'currency' } },
          D3: { v: '=SUM(B3:C3)', f: { bold: true, align: 'right', numFmt: 'currency' } },
          A4: { v: 'Grand Total', f: { bold: true } },
          B4: { v: '=SUM(B2:B3)', f: { bold: true, align: 'right', numFmt: 'currency' } },
          C4: { v: '=SUM(C2:C3)', f: { bold: true, align: 'right', numFmt: 'currency' } },
          D4: { v: '=SUM(D2:D3)', f: { bold: true, align: 'right', numFmt: 'currency' } }
        }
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
