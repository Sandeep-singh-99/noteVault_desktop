import { fromMarkdown } from 'mdast-util-from-markdown'

export type InlineFormat = 'bold' | 'italic' | 'highlight' | 'link' | 'code'
export type HighlightColor = 'yellow' | 'green' | 'blue' | 'purple' | 'red'

type InlineNode = {
  type: string
  position?: { start: { offset?: number }; end: { offset?: number } }
  children?: InlineNode[]
}

const tags = { strong: 'strong', emphasis: 'em', link: 'span', inlineCode: 'code' } as const
const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function paragraph(source: string): InlineNode[] {
  const nodes = fromMarkdown(source).children
  return nodes.length === 1 && nodes[0].type === 'paragraph' ? nodes[0].children : []
}

function offsets(node: InlineNode): [number, number] {
  return [node.position?.start.offset ?? 0, node.position?.end.offset ?? 0]
}

function markOffsets(node: InlineNode, source: string): [number, number] {
  const [start, end] = offsets(node)
  if (node.type === 'inlineCode') {
    const fence = /^`+/.exec(source.slice(start, end))?.[0].length ?? 0
    return [start + fence, end - fence]
  }
  const children = node.children ?? []
  return children.length
    ? [offsets(children[0])[0], offsets(children[children.length - 1])[1]]
    : [start, end]
}

export function inlineHtml(source: string): string {
  if (!/[`*_[\]<]/.test(source)) return escapeHtml(source)

  function render(nodes: InlineNode[], start: number, end: number): string {
    let cursor = start
    let html = ''
    for (const node of nodes) {
      const [nodeStart, nodeEnd] = offsets(node)
      html += escapeHtml(source.slice(cursor, nodeStart))
      if (Object.hasOwn(tags, node.type)) {
        const [innerStart, innerEnd] = markOffsets(node, source)
        const tag = tags[node.type as keyof typeof tags]
        const open = escapeHtml(source.slice(nodeStart, innerStart))
        const close = escapeHtml(source.slice(innerEnd, nodeEnd))
        html += `<${tag} data-mdx-format="${node.type}" data-mdx-open="${open}" data-mdx-close="${close}">${render(node.children ?? [], innerStart, innerEnd)}</${tag}>`
        // Chromium needs a distinct caret stop outside the closing code mark.
        if (tag === 'code') html += '<span data-mdx-caret>\u200b</span>'
      } else html += escapeHtml(source.slice(nodeStart, nodeEnd))
      cursor = nodeEnd
    }
    return html + escapeHtml(source.slice(cursor, end))
  }

  return render(paragraph(source), 0, source.length).replace(
    /&lt;mark(?:\s+data-color=&quot;(yellow|green|blue|purple|red)&quot;)?&gt;([\s\S]*?)&lt;\/mark&gt;/gi,
    (_m, color: string | undefined, inner: string) => {
      const tone = (color ?? 'yellow').toLowerCase()
      const open = color ? `&lt;mark data-color=&quot;${tone}&quot;&gt;` : '&lt;mark&gt;'
      return `<mark data-mdx-format="highlight" data-color="${tone}" data-mdx-open="${open}" data-mdx-close="&lt;/mark&gt;">${inner}</mark>`
    }
  )
}

export function formatInline(
  source: string,
  start: number,
  end: number,
  format: InlineFormat,
  url?: string
): { value: string; caret: number } | null {
  if (format === 'highlight') {
    const selected = source.slice(start, end)
    const text = selected.trim()
    if (!text) return null
    start += selected.length - selected.trimStart().length
    end = start + text.length
    const validColor =
      url && ['yellow', 'green', 'blue', 'purple', 'red'].includes(url) ? url : 'yellow'
    const openTag = validColor === 'yellow' ? '<mark>' : `<mark data-color="${validColor}">`

    // Remove highlight explicitly when user picks 'clear'
    const clearOnly = url === 'clear'
    const exactMatch = /^<mark(?:\s+data-color="(?:yellow|green|blue|purple|red)")?>([\s\S]*?)<\/mark>$/i.exec(
      text
    )
    if (exactMatch) {
      const inner = exactMatch[1]
      const next = clearOnly ? inner : `${openTag}${inner}</mark>`
      return { value: source.slice(0, start) + next + source.slice(end), caret: start + next.length }
    }
    const beforeMatch = /<mark(?:\s+data-color="(?:yellow|green|blue|purple|red)")?>$/i.exec(
      source.slice(Math.max(0, start - 32), start)
    )
    const after = source.slice(end, end + 7)
    if (beforeMatch && /^<\/mark>$/i.test(after)) {
      const wrapStart = start - beforeMatch[0].length
      const next = clearOnly ? text : `${openTag}${text}</mark>`
      return {
        value: source.slice(0, wrapStart) + next + source.slice(end + 7),
        caret: wrapStart + next.length
      }
    }
    if (clearOnly) return { value: source, caret: end }
    const wrapped = `${openTag}${text}</mark>`
    return {
      value: source.slice(0, start) + wrapped + source.slice(end),
      caret: start + wrapped.length
    }
  }
  const matchingType = { bold: 'strong', italic: 'emphasis', link: 'link', code: 'inlineCode' }[
    format
  ]
  let matching: InlineNode | undefined
  let crossesMark = false
  function inspect(nodes: InlineNode[]): void {
    for (const node of nodes) {
      if (Object.hasOwn(tags, node.type)) {
        const [from, to] = offsets(node)
        const [insideStart, insideEnd] = markOffsets(node, source)
        if ((start > from && start < to && end > to) || (end > from && end < to && start < from))
          crossesMark = true
        if (node.type === matchingType && start >= insideStart && end <= insideEnd) matching = node
      }
      if (node.children) inspect(node.children)
    }
  }
  inspect(paragraph(source))
  if (crossesMark) return null
  if (matching) {
    const [from, to] = offsets(matching)
    const [innerStart, innerEnd] = markOffsets(matching, source)
    // A selection strictly inside a mark already has the requested formatting.
    if (start !== innerStart || end !== innerEnd) return null
    if (format !== 'link')
      return {
        value: source.slice(0, from) + source.slice(innerStart, innerEnd) + source.slice(to),
        caret: from + innerEnd - innerStart
      }
    start = from
    end = to
    const text = source.slice(innerStart, innerEnd)
    const link = `[${text}](<${url}>)`
    return { value: source.slice(0, start) + link + source.slice(end), caret: start + link.length }
  }

  const selected = source.slice(start, end)
  const text = selected.trim()
  if (!text) return null
  start += selected.length - selected.trimStart().length
  end = start + text.length
  const delimiter = format === 'bold' ? (text.includes('**') ? '__' : '**') : '*'
  const ticks = '`'.repeat(1 + Math.max(0, ...(text.match(/`+/g) ?? []).map((run) => run.length)))
  const code = text.startsWith('`') || text.endsWith('`') ? ` ${text} ` : text
  const linkLabel = text.replace(/(?<!\\)(?:\[|\])/g, '\\$&')
  const formatted =
    format === 'link'
      ? `[${linkLabel}](<${url}>)`
      : format === 'code'
        ? `${ticks}${code}${ticks}`
        : `${delimiter}${text}${delimiter}`
  return {
    value: source.slice(0, start) + formatted + source.slice(end),
    caret: start + formatted.length
  }
}
