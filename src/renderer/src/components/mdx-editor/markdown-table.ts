import { micromark } from 'micromark'

export interface MarkdownTable {
  header: string[]
  alignment: string[]
  rows: string[][]
}

function cells(line: string): string[] | null {
  if (!line.includes('|')) return null
  const pieces = ['']
  let backslashes = 0
  for (const char of line.trim()) {
    if (char === '|' && backslashes % 2 === 0) pieces.push('')
    else pieces[pieces.length - 1] += char
    backslashes = char === '\\' ? backslashes + 1 : 0
  }
  if (pieces.length === 1) return null
  if (!pieces[0]?.trim()) pieces.shift()
  if (!pieces.at(-1)?.trim()) pieces.pop()
  return pieces.length ? pieces.map((cell) => cell.trim()) : null
}

export function readMarkdownTable(
  lines: { text: string }[],
  index: number
): { table: MarkdownTable; endIndex: number } | null {
  const alignment = cells(lines[index + 1]?.text ?? '')
  if (!alignment?.every((cell) => /^:?-+:?$/.test(cell))) return null
  const header = cells(lines[index].text)
  if (!header || header.length !== alignment.length) return null
  const rows: string[][] = []
  let endIndex = index + 1
  while (endIndex + 1 < lines.length) {
    const row = cells(lines[endIndex + 1].text)
    if (!row || row.length > header.length) break
    rows.push(Array.from({ length: header.length }, (_, column) => row[column] ?? ''))
    endIndex++
  }
  return { table: { header, alignment, rows }, endIndex }
}

export function writeMarkdownTable(table: MarkdownTable, newline: string): string {
  return [table.header, table.alignment, ...table.rows]
    .map((row) => `| ${row.join(' | ')} |`)
    .join(newline)
}

export function tableHtml(table: MarkdownTable): string {
  const cellHtml = (text: string): string => micromark(text).replace(/^<p>([\s\S]*)<\/p>$/, '$1')
  const rowHtml = (row: string[], tag: 'th' | 'td'): string =>
    `<tr>${row
      .map((text, column) => {
        const alignment = table.alignment[column]
        const align = alignment.endsWith(':')
          ? alignment.startsWith(':')
            ? 'center'
            : 'right'
          : 'left'
        return `<${tag} style="text-align:${align}">${cellHtml(text)}</${tag}>`
      })
      .join('')}</tr>`
  return `<table><thead>${rowHtml(table.header, 'th')}</thead><tbody>${table.rows.map((row) => rowHtml(row, 'td')).join('')}</tbody></table>`
}
