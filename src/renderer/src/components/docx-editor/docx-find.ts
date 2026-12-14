import type { Node } from '@tiptap/pm/model'

export function findTextRanges(doc: Node, query: string): Array<{ from: number; to: number }> {
  if (!query) return []
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu')
  const ranges: Array<{ from: number; to: number }> = []
  doc.descendants((node, position) => {
    if (!node.isTextblock) return
    const text = node.textBetween(0, node.content.size, '', (leaf) =>
      '\uFFFC'.repeat(leaf.nodeSize)
    )
    for (const match of text.matchAll(pattern)) {
      const from = position + 1 + match.index
      ranges.push({ from, to: from + match[0].length })
    }
    return false
  })
  return ranges
}
