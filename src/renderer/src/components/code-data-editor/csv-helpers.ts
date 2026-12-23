export type CsvDelimiter = ',' | ';' | '\t' | '|'

export function detectCsvDelimiter(text: string): CsvDelimiter {
  const clean = text.startsWith('\uFEFF') ? text.slice(1) : text
  const firstLine = clean.split(/\r?\n/).find((line) => line.trim().length > 0) ?? ''
  const candidates: CsvDelimiter[] = [',', ';', '\t', '|']
  let best: CsvDelimiter = ','
  let bestCount = 0
  for (const candidate of candidates) {
    const count = firstLine.split(candidate).length - 1
    if (count > bestCount) {
      bestCount = count
      best = candidate
    }
  }
  return best
}

export function serializeCsv(rows: string[][], delimiter: string): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const needsQuote =
            cell.includes(delimiter) ||
            cell.includes('"') ||
            cell.includes('\n') ||
            cell.includes('\r')
          return needsQuote ? `"${cell.replace(/"/g, '""')}"` : cell
        })
        .join(delimiter)
    )
    .join('\n')
}

function parseCsvInternal(input: string, delimiter: string, allowQuotes: boolean): {
  rows: string[][]
  unclosedQuote: boolean
} {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (allowQuotes && inQuotes) {
      if (ch === '"' && input[i + 1] === '"') {
        field += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        field += ch
      }
    } else if (allowQuotes && ch === '"' && field === '') {
      inQuotes = true
    } else if (ch === delimiter) {
      row.push(field)
      field = ''
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && input[i + 1] === '\n') i++
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else {
      field += ch
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  return { rows, unclosedQuote: allowQuotes && inQuotes }
}

export function parseCsv(text: string, delimiter: string): string[][] {
  const input = text.startsWith('\uFEFF') ? text.slice(1) : text
  let parsed = parseCsvInternal(input, delimiter, true)
  // A stray unclosed quote (e.g. `12" Monitor`) would otherwise collapse the entire file into one row.
  if (parsed.unclosedQuote) {
    parsed = parseCsvInternal(input, delimiter, false)
  }
  const maxCols = Math.max(1, ...parsed.rows.map((r) => r.length))
  return parsed.rows.map((r) => {
    const padded = [...r]
    while (padded.length < maxCols) padded.push('')
    return padded
  })
}

function parseCellCoord(ref: string): { row: number; col: number } | null {
  const m = /^([A-Z]+)(\d+)$/i.exec(ref.trim())
  if (!m) return null
  const letters = m[1].toUpperCase()
  let col = 0
  for (let i = 0; i < letters.length; i++) col = col * 26 + (letters.charCodeAt(i) - 64)
  const row = Number(m[2]) - 1
  return row >= 0 && col > 0 ? { row, col: col - 1 } : null
}

/**
 * Converts a legacy ExcelJS workbook JSON string (created by an older external CSV import)
 * back to plain CSV text. Returns null when the input is not a workbook JSON object.
 */
export function workbookJsonToCsv(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed.startsWith('{')) return null
  try {
    const parsed = JSON.parse(trimmed) as {
      version?: unknown
      sheets?: Array<{ cells?: Record<string, { v?: unknown }> }>
    }
    if (parsed?.version !== 1 || !Array.isArray(parsed.sheets) || parsed.sheets.length === 0) {
      return null
    }
    const cells = parsed.sheets[0]?.cells
    if (!cells || typeof cells !== 'object') return ''
    const coords: Array<{ row: number; col: number; val: string }> = []
    let maxRow = -1
    let maxCol = -1
    for (const [ref, cell] of Object.entries(cells)) {
      const coord = parseCellCoord(ref)
      if (!coord) continue
      const val =
        cell && typeof cell === 'object' && cell.v !== undefined && cell.v !== null
          ? String(cell.v)
          : ''
      if (coord.row > maxRow) maxRow = coord.row
      if (coord.col > maxCol) maxCol = coord.col
      coords.push({ ...coord, val })
    }
    if (maxRow < 0 || maxCol < 0) return ''
    const grid = Array.from({ length: maxRow + 1 }, () =>
      Array.from({ length: maxCol + 1 }, () => '')
    )
    for (const item of coords) grid[item.row][item.col] = item.val
    return serializeCsv(grid, ',')
  } catch {
    return null
  }
}

export function isLegacyWorkbookJson(raw: string): boolean {
  return workbookJsonToCsv(raw) !== null
}
