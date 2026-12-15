import type { Node } from '@tiptap/pm/model'

export interface FindOptions {
  matchCase?: boolean
  wholeWord?: boolean
  regex?: boolean
}

export function findTextRanges(
  doc: Node,
  query: string,
  options: FindOptions = {}
): Array<{ from: number; to: number }> {
  if (!query) return []
  let source = options.regex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  if (options.wholeWord) source = `\\b(?:${source})\\b`
  let pattern: RegExp
  try {
    pattern = new RegExp(source, options.matchCase ? 'gu' : 'giu')
  } catch {
    return []
  }
  const ranges: Array<{ from: number; to: number }> = []
  doc.descendants((node, position) => {
    if (!node.isTextblock) return
    const text = node.textBetween(0, node.content.size, '', (leaf) =>
      '\uFFFC'.repeat(leaf.nodeSize)
    )
    for (const match of text.matchAll(pattern)) {
      if (!match[0].length) continue
      const from = position + 1 + match.index
      ranges.push({ from, to: from + match[0].length })
    }
    return false
  })
  return ranges
}
