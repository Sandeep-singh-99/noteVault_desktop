export interface MarkdownBlock {
  kind: 'text' | 'heading' | 'bullet' | 'number' | 'code'
  start: number
  end: number
  contentStart: number
  contentEnd: number
  level?: number
  ordinal?: number
  language?: string
  needsBreak?: boolean
}

export function markdownBlocks(source: string): MarkdownBlock[] {
  let offset = 0
  const lines = source.split(/\r\n|\n|\r/).map((text) => {
    const start = offset
    const end = start + text.length
    offset = end + (source.slice(end, end + 2) === '\r\n' ? 2 : 1)
    return { text, start, end, next: Math.min(offset, source.length) }
  })
  const blocks: MarkdownBlock[] = []

  for (let index = 0; index < lines.length; index++) {
    const { text, start, end, next } = lines[index]
    const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(text)
    if (fence) {
      const closeIndex = lines.findIndex(({ text: line }, candidate) => {
        if (candidate <= index) return false
        const close = /^ {0,3}(`{3,}|~{3,})[ \t]*$/.exec(line)
        return !!close?.[1].startsWith(fence[1])
      })
      if (closeIndex < 0) {
        blocks.push({
          kind: 'text',
          start,
          end: source.length,
          contentStart: start,
          contentEnd: source.length
        })
        break
      }
      const close = lines[closeIndex]
      const previous = lines[closeIndex - 1]
      blocks.push({
        kind: 'code',
        start,
        end: close.end,
        contentStart: next,
        contentEnd: Math.max(next, previous.end),
        language: fence[2].trim().split(/\s+/)[0],
        needsBreak: closeIndex === index + 1
      })
      index = closeIndex
      continue
    }

    const heading = /^ {0,3}(#{1,6})[ \t]+/.exec(text)
    const list = /^ {0,3}([-+*]|\d{1,9}[.)])[ \t]+/.exec(text)
    const prefix = heading ?? list
    const numbered = !!list && /\d/.test(list[1])
    const previous = blocks.at(-1)
    blocks.push({
      kind: heading ? 'heading' : numbered ? 'number' : list ? 'bullet' : 'text',
      start,
      end,
      contentStart: start + (prefix?.[0].length ?? 0),
      contentEnd: end,
      level: heading?.[1].length,
      ordinal: numbered
        ? previous?.ordinal === undefined
          ? parseInt(list[1], 10)
          : previous.ordinal + 1
        : undefined
    })
  }

  return blocks
}

export function blockAtCaret(blocks: MarkdownBlock[], caret: number): MarkdownBlock | undefined {
  return blocks.find((block) => caret >= block.start && caret <= block.end)
}
