import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const { addPathToTree, insertChildAt, parseTreeNodes, serializeTreeNodes } = (await import(
  new URL('./mdx-filetree-data.ts', import.meta.url).href
)) as typeof import('./mdx-filetree-data')

describe('file tree data helpers', () => {
  it('round-trips parsed nodes and serialized 2-space indented markdown', () => {
    const raw = 'src/\n  components/\n    Button.tsx\n  index.ts'
    const nodes = parseTreeNodes(raw)
    assert.equal(nodes.length, 4)
    assert.deepEqual(nodes[1], { depth: 1, name: 'components', folder: true })
    assert.equal(serializeTreeNodes(nodes), raw)
  })

  it('adds nested paths and reuses existing parent folders', () => {
    const initial = parseTreeNodes('src/\n  index.ts')
    const updated = addPathToTree(initial, 'src/components/Card.tsx')
    assert.equal(
      serializeTreeNodes(updated),
      'src/\n  index.ts\n  components/\n    Card.tsx'
    )
    const withFolder = addPathToTree(updated, 'src/components/ui/')
    assert.equal(
      serializeTreeNodes(withFolder),
      'src/\n  index.ts\n  components/\n    Card.tsx\n    ui/'
    )
  })

  it('inserts children at the end of the target folder subtree', () => {
    const nodes = parseTreeNodes('src/\n  a.ts\nREADME.md')
    const next = insertChildAt(nodes, 0, { depth: 1, name: 'b.ts', folder: false })
    assert.equal(serializeTreeNodes(next), 'src/\n  a.ts\n  b.ts\nREADME.md')
  })
})
