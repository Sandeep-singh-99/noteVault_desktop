export type CellAlign = 'left' | 'center' | 'right'
export type CellNumFmt = 'general' | 'currency' | 'percent'

export interface CellFormat {
  bold?: boolean
  italic?: boolean
  align?: CellAlign
  bg?: string
  color?: string
  numFmt?: CellNumFmt
}

export interface XlsxCell {
  v: string
  f?: CellFormat
}

export interface XlsxSheet {
  id: string
  name: string
  rows: number
  cols: number
  freezeHeader?: boolean
  cells: Record<string, XlsxCell>
}

export interface XlsxWorkbook {
  version: 1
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
  const match = /^([A-Z]+)(\d+)$/i.exec(ref.trim())
  if (!match) return null
  const col = letterToColIndex(match[1].toUpperCase())
  const row = Number(match[2]) - 1
  if (row < 0 || col < 0) return null
  return { row, col }
}

function expandRange(rangeStr: string): string[] {
  const parts = rangeStr.split(':').map((s) => s.trim().toUpperCase())
  if (parts.length !== 2) return [rangeStr.trim().toUpperCase()]
  const start = parseCellRef(parts[0])
  const end = parseCellRef(parts[1])
  if (!start || !end) return []
  const minR = Math.min(start.row, end.row)
  const maxR = Math.max(start.row, end.row)
  const minC = Math.min(start.col, end.col)
  const maxC = Math.max(start.col, end.col)
  const refs: string[] = []
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      refs.push(cellRef(r, c))
    }
  }
  return refs
}

function evalArithmetic(expr: string): number {
  const sanitized = expr.replace(/\s+/g, '')
  if (!/^[0-9+\-*/().]+$/.test(sanitized)) throw new Error('Invalid expression')
  const fn = new Function(`"use strict"; return (${sanitized})`) as () => unknown
  const out = fn()
  if (typeof out !== 'number' || !Number.isFinite(out)) throw new Error('NaN')
  return out
}

function resolveArgValue(token: string, sheet: XlsxSheet, visited: Set<string>): string {
  const trimmed = token.trim()
  if (/^".*"$/.test(trimmed)) return trimmed.slice(1, -1)
  if (parseCellRef(trimmed)) return evaluateCell(trimmed, sheet, visited)
  return trimmed
}

export function evaluateCell(ref: string, sheet: XlsxSheet, visited = new Set<string>()): string {
  const key = ref.toUpperCase()
  const raw = sheet.cells[key]?.v ?? ''
  if (!raw.startsWith('=')) return raw
  if (visited.has(key)) return '#CYCLE!'

  const nextVisited = new Set(visited)
  nextVisited.add(key)

  const formula = raw.slice(1).trim()
  try {
    const ifMatch = /^IF\s*\(([^,]+),([^,]+),([^)]+)\)$/i.exec(formula)
    if (ifMatch) {
      const condRaw = ifMatch[1].trim()
      const cmp = /^(.+?)(>=|<=|!=|<>|=|>|<)(.+)$/.exec(condRaw)
      if (cmp) {
        const left = resolveArgValue(cmp[1], sheet, nextVisited)
        const right = resolveArgValue(cmp[3], sheet, nextVisited)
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
        return resolveArgValue(passed ? ifMatch[2] : ifMatch[3], sheet, nextVisited)
      }
    }

    const textFnMatch = /^(UPPER|LOWER|LEN|CONCAT)\s*\((.+)\)$/i.exec(formula)
    if (textFnMatch) {
      const fn = textFnMatch[1].toUpperCase()
      const args = textFnMatch[2].split(',').map((a) => resolveArgValue(a, sheet, nextVisited))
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
          const val = Number(resolveArgValue(argsRaw, sheet, nextVisited))
          return String(Math.abs(Number.isFinite(val) ? val : 0))
        }
        if (upper === 'ROUND') {
          const [numArg, digitsArg = '0'] = argsRaw.split(',')
          const val = Number(resolveArgValue(numArg, sheet, nextVisited))
          const digits = Number(resolveArgValue(digitsArg, sheet, nextVisited)) || 0
          return String(Number((Number.isFinite(val) ? val : 0).toFixed(Math.max(0, digits))))
        }
        const tokens = argsRaw.split(',').flatMap((part) => expandRange(part))
        const nums: number[] = []
        for (const token of tokens) {
          const val = parseCellRef(token) ? evaluateCell(token, sheet, nextVisited) : token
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
      const val = evaluateCell(cellId, sheet, nextVisited)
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

export function exportSheetToCsv(sheet: XlsxSheet): string {
  const lines: string[] = []
  for (let r = 0; r < sheet.rows; r++) {
    const rowVals: string[] = []
    let hasContent = false
    for (let c = 0; c < sheet.cols; c++) {
      const val = evaluateCell(cellRef(r, c), sheet)
      if (val !== '') hasContent = true
      const escaped = /[",\n]/.test(val) ? `"${val.replace(/"/g, '""')}"` : val
      rowVals.push(escaped)
    }
    if (hasContent) lines.push(rowVals.join(','))
  }
  return lines.join('\n')
}

export function formatCellDisplay(value: string, fmt?: CellFormat): string {
  if (!value || value.startsWith('#')) return value
  if (!fmt?.numFmt || fmt.numFmt === 'general') return value
  const num = Number(value)
  if (!Number.isFinite(num)) return value
  if (fmt.numFmt === 'currency') {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: 'USD'
    }).format(num)
  }
  if (fmt.numFmt === 'percent') {
    return `${Number((num * 100).toFixed(2))}%`
  }
  return value
}

export function createSheet(name: string): XlsxSheet {
  return {
    id: crypto.randomUUID(),
    name,
    rows: 25,
    cols: 10,
    cells: {}
  }
}

export function createDefaultWorkbook(): XlsxWorkbook {
  return {
    version: 1,
    sheets: [
      {
        id: crypto.randomUUID(),
        name: 'Sheet1',
        rows: 25,
        cols: 10,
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
        sheets: parsed.sheets.map((sheet, index) => ({
          id: typeof sheet.id === 'string' && sheet.id ? sheet.id : crypto.randomUUID(),
          name:
            typeof sheet.name === 'string' && sheet.name.trim()
              ? sheet.name.trim()
              : `Sheet${index + 1}`,
          rows: typeof sheet.rows === 'number' && sheet.rows >= 10 ? sheet.rows : 25,
          cols: typeof sheet.cols === 'number' && sheet.cols >= 5 ? sheet.cols : 10,
          freezeHeader: Boolean(sheet.freezeHeader),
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
