import { readMarkdownTable, type MarkdownTable } from './markdown-table'
import {
  readMarkdownImage,
  type CalloutKind,
  type MarkdownCallout,
  type MarkdownImage
} from './markdown-media'

export interface MarkdownBlock {
  kind:
    | 'text'
    | 'heading'
    | 'bullet'
    | 'number'
    | 'code'
    | 'quote'
    | 'divider'
    | 'table'
    | 'image'
    | 'checklist'
    | 'callout'
  start: number
  end: number
  contentStart: number
  contentEnd: number
  level?: number
  ordinal?: number
  language?: string
  languageOffset?: number
  needsBreak?: boolean
  table?: MarkdownTable
  image?: MarkdownImage
  centeredImage?: boolean
  imageRow?: boolean
  centeredEnd?: number
  callout?: MarkdownCallout
  checkOffset?: number
  checked?: boolean
}

const centeredStart = /^[ \t]*\\?<div[ \t]+align[ \t]*=[ \t]*(?:"center"|'center')[ \t]*>\\?[ \t]*$/i
const centeredEnd = /^[ \t]*\\?<\/div>\\?[ \t]*$/i

export function markdownBlocks(source: string, centered = false): MarkdownBlock[] {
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
        languageOffset: end - fence[2].trimStart().length,
        needsBreak: closeIndex === index + 1
      })
      index = closeIndex
      continue
    }

    const image = readMarkdownImage(text)
    if (image) {
      blocks.push({ kind: 'image', start, end, contentStart: start, contentEnd: end, image })
      continue
    }

    const callout = /^ {0,3}>[ \t]*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i.exec(text)
    if (callout) {
      const body: string[] = []
      while (index + 1 < lines.length) {
        const line = /^ {0,3}>[ \t]?(.*)$/.exec(lines[index + 1].text)
        if (!line || /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*$/i.test(line[1])) break
        body.push(line[1])
        index++
      }
      const calloutEnd = lines[index].end
      blocks.push({
        kind: 'callout',
        start,
        end: calloutEnd,
        contentStart: start,
        contentEnd: calloutEnd,
        callout: { kind: callout[1].toUpperCase() as CalloutKind, body: body.join('\n') }
      })
      continue
    }

    const tableBlock = readMarkdownTable(lines, index)
    if (tableBlock) {
      index = tableBlock.endIndex
      const tableEnd = lines[index].end
      blocks.push({
        kind: 'table',
        start,
        end: tableEnd,
        contentStart: start,
        contentEnd: tableEnd,
        table: tableBlock.table
      })
      continue
    }

    if (/^ {0,3}(?:(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/.test(text)) {
      blocks.push({ kind: 'divider', start, end, contentStart: start, contentEnd: end })
      continue
    }
    const heading = /^ {0,3}(#{1,6})[ \t]+/.exec(text)
    const checklist = /^ {0,3}[-+*][ \t]+\[([ xX])\](?:[ \t]+|$)/.exec(text)
    const list = /^ {0,3}([-+*]|\d{1,9}[.)])[ \t]+/.exec(text)
    const quote = /^ {0,3}>[ \t]?/.exec(text)
    const prefix = heading ?? checklist ?? list ?? quote
    const numbered = !!list && /\d/.test(list[1])
    const previous = blocks.at(-1)
    blocks.push({
      kind: heading
        ? 'heading'
        : checklist
          ? 'checklist'
          : numbered
            ? 'number'
            : list
              ? 'bullet'
              : quote
                ? 'quote'
                : 'text',
      start,
      end,
      contentStart: start + (prefix?.[0].length ?? 0),
      contentEnd: end,
      level: heading?.[1].length,
      checkOffset: checklist ? start + checklist[0].indexOf('[') + 1 : undefined,
      checked: checklist ? checklist[1].toLowerCase() === 'x' : undefined,
      ordinal: numbered
        ? previous?.ordinal === undefined
          ? parseInt(list[1], 10)
          : previous.ordinal + 1
        : undefined
    })
  }

  // Match wrappers only across real blocks, ignoring markup inside code fences.
  function centerImages(start: number, end: number): void {
    for (let i = start; i < end; i++) {
      const block = blocks[i]
      if (block.kind === 'text') {
        // Some rich-text pastes escape Markdown punctuation and append a hard break.
        const line = source.slice(block.start, block.end)
        if (/^\s*\[!\[.*\]\\\(https\\?:\/\/img\.shields\.io\//i.test(line)) {
          const image = readMarkdownImage(line.replace(/\\([():.])|\\$/g, '$1'))
          if (image) {
            block.kind = 'image'
            block.image = image
          }
        }
      }
      if (!block.image) continue
      block.centeredImage = true
      const previous = blocks[i - 1]
      if (
        i > start && block.image.link && !block.image.width &&
        previous.image?.link && !previous.image.width
      ) {
        previous.imageRow = true
        block.imageRow = true
      }
    }
  }

  if (centered) {
    centerImages(0, blocks.length)
    return blocks
  }

  let opening: number | undefined
  for (const [index, block] of blocks.entries()) {
    if (block.kind !== 'text') continue
    const line = source.slice(block.start, block.end)
    if (opening === undefined) {
      if (centeredStart.test(line)) opening = index
    } else if (centeredEnd.test(line)) {
      blocks[opening].centeredEnd = index
      centerImages(opening + 1, index)
      opening = undefined
    }
  }

  return blocks
}

export function blockAtCaret(blocks: MarkdownBlock[], caret: number): MarkdownBlock | undefined {
  return blocks.find((block) => caret >= block.start && caret <= block.end)
}
