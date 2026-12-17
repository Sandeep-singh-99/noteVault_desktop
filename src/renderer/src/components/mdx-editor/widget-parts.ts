// A separator occupies its own line. Escape literal separators in pasted content.
export function readPanels(value: string): string[] {
  return value.split(/\n---[ \t]*\n/).map((part) => part.replace(/^\\(\\*---[ \t]*)$/gm, '$1'))
}
export function writePanels(parts: string[]): string {
  return parts.map((part) => part.replace(/^(\\*---[ \t]*)$/gm, '\\$1')).join('\n---\n')
}

export function replaceWidget(
  source: string,
  block: { start: number; end: number; contentStart: number },
  body: string
): string {
  const opening = source.slice(block.start, block.contentStart)
  const nl = opening.match(/\r\n|\n|\r/)?.[0] ?? '\n'
  const fence = opening.match(/`{3,}|~{3,}/)?.[0]
  if (!fence) return source
  const closing = source.slice(source.lastIndexOf(nl, block.end - 1) + nl.length, block.end)
  let marker = fence
  for (const match of body.matchAll(/^ {0,3}(`{3,}|~{3,})[ \t]*$/gm)) {
    if (match[1].startsWith(marker)) marker = match[1] + marker[0]
  }
  const close = marker === fence ? closing : closing.replace(/`{3,}|~{3,}/, marker)
  return (
    source.slice(0, block.start) +
    opening.replace(fence, marker) +
    body.replace(/\r\n?|\n/g, nl) +
    nl +
    close +
    source.slice(block.end)
  )
}

export const headingLevels = [1, 2, 3, 4, 5, 6]

export function readToc(value: string): { title: string; levels: number[] } {
  const title = /^title:[ \t]?(.*)$/im.exec(value)?.[1] ?? 'Table of contents'
  const list = /^levels:[ \t]*(.*)$/im
    .exec(value)?.[1]
    .split(/[,\s]+/)
    .map(Number)
  const levels = headingLevels.filter((level) => list?.includes(level))
  return { title, levels: levels.length ? levels : headingLevels }
}

export function updateToc(value: string, key: 'title' | 'levels', setting: string): string {
  const pattern = new RegExp('^' + key + ':.*$', 'im')
  const line = key + ': ' + setting
  if (pattern.test(value)) return value.replace(pattern, () => line)
  return value ? value + '\n' + line : line
}

export function tocEntries(value: string): string[] {
  return Array.from(value.matchAll(/^entry:[ \t]?(.*)$/gim), (match) => match[1])
}

// Manual entries belong to this contents block, never to the surrounding document.
export function editTocEntry(value: string, index: number, title: string | null): string {
  const lines = value ? value.split('\n') : []
  const entries = lines.flatMap((line, i) => (/^entry:/i.test(line) ? [i] : []))
  if (index === entries.length && title !== null) lines.push('entry: ' + title)
  else if (entries[index] !== undefined) {
    if (title === null) lines.splice(entries[index], 1)
    else lines[entries[index]] = 'entry: ' + title
  }
  return lines.join('\n')
}
