import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const { drawingElementCount, selectVisibleDrawings } = (await import(
  new URL('./mdx-excalidraw-data.ts', import.meta.url).href
)) as typeof import('./mdx-excalidraw-data')

describe('drawingElementCount', () => {
  it('counts only non-deleted Excalidraw elements', () => {
    const body = JSON.stringify({
      elements: [{ id: '1' }, { id: '2', isDeleted: true }, { id: '3', isDeleted: false }, null]
    })
    assert.equal(drawingElementCount(body), 2)
  })

  it('returns 0 for empty or malformed scene payloads', () => {
    assert.equal(drawingElementCount(''), 0)
    assert.equal(drawingElementCount('{}'), 0)
    assert.equal(drawingElementCount('not-json'), 0)
  })
})

describe('selectVisibleDrawings', () => {
  const drawings = Array.from({ length: 10 }, (_, i) => ({
    id: `d-${i}`,
    title: i === 8 ? 'System Architecture' : `Board ${i}`,
    fileName: `board-${i}.excalidraw`,
    tags: i === 9 ? ['diagram'] : [],
    updatedAt: 100 - i
  }))

  it('returns only the 6 latest drawings when search is empty', () => {
    const result = selectVisibleDrawings(drawings, '')
    assert.equal(result.visible.length, 6)
    assert.equal(result.totalMatches, 10)
    assert.deepEqual(
      result.visible.map((d) => d.id),
      ['d-0', 'd-1', 'd-2', 'd-3', 'd-4', 'd-5']
    )
  })

  it('searches across all drawings including title, filename, and tags', () => {
    const byTitle = selectVisibleDrawings(drawings, 'architecture')
    assert.equal(byTitle.totalMatches, 1)
    assert.equal(byTitle.visible[0].id, 'd-8')

    const byTag = selectVisibleDrawings(drawings, 'diagram')
    assert.equal(byTag.totalMatches, 1)
    assert.equal(byTag.visible[0].id, 'd-9')
  })
})
