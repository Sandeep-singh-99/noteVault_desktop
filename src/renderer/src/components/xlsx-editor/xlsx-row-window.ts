import { parseRangeRef } from './xlsx-workbook'

export interface SheetRow {
  index: number
  start: number
  end: number
}

export function rowLowerBound(rows: SheetRow[], matches: (row: SheetRow) => boolean): number {
  let left = 0
  let right = rows.length
  while (left < right) {
    const middle = Math.floor((left + right) / 2)
    if (matches(rows[middle])) right = middle
    else left = middle + 1
  }
  return left
}

export function sheetRowWindow(
  rows: SheetRow[],
  top: number,
  height: number,
  frozenRows: number,
  merges: string[],
  editingRow?: number
): Array<{ start: number; end: number }> {
  const buffer = 240
  const ranges = [
    { start: 0, end: rowLowerBound(rows, (row) => row.index >= frozenRows) },
    {
      start: rowLowerBound(rows, (row) => row.end > top - buffer),
      end: rowLowerBound(rows, (row) => row.start >= top + height + buffer)
    }
  ]
  if (editingRow !== undefined) {
    const index = rowLowerBound(rows, (row) => row.index >= editingRow)
    if (rows[index]?.index === editingRow) ranges.push({ start: index, end: index + 1 })
  }
  const spans = merges.flatMap((merge) => {
    const bounds = parseRangeRef(merge)
    if (!bounds || bounds.minR === bounds.maxR) return []
    return [
      {
        start: rowLowerBound(rows, (row) => row.index >= bounds.minR),
        end: rowLowerBound(rows, (row) => row.index > bounds.maxR)
      }
    ]
  })
  const visible = ranges.filter(({ start, end }) => start < end)
  // Keep every row of a visible vertical merge mounted so the native table can span it.
  for (const range of visible) {
    let expanded: boolean
    do {
      expanded = false
      for (const span of spans) {
        if (span.start >= range.end || span.end <= range.start) continue
        if (span.start >= range.start && span.end <= range.end) continue
        range.start = Math.min(range.start, span.start)
        range.end = Math.max(range.end, span.end)
        expanded = true
      }
    } while (expanded)
  }
  const combined: typeof visible = []
  for (const range of visible.sort((a, b) => a.start - b.start)) {
    const previous = combined.at(-1)
    if (previous && previous.end >= range.start) previous.end = Math.max(previous.end, range.end)
    else combined.push(range)
  }
  return combined
}
