import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const { noteKindLabel, selectVisibleNotes } = (await import(
  new URL('./mdx-note-link-data.ts', import.meta.url).href
)) as typeof import('./mdx-note-link-data')

describe('noteKindLabel', () => {
  it('formats common vault file extensions into readable labels', () => {
    assert.equal(noteKindLabel('notes.mdx'), 'MDX')
    assert.equal(noteKindLabel('spec.docx'), 'DOCX')
    assert.equal(noteKindLabel('board.excalidraw'), 'Board')
    assert.equal(noteKindLabel('flow.archflow'), 'Diagram')
    assert.equal(noteKindLabel(undefined), 'MDX')
  })
})

describe('selectVisibleNotes', () => {
  const notes = Array.from({ length: 12 }, (_, i) => ({
    id: `n-${i}`,
    title: i === 10 ? 'Release Checklist' : `Note ${i}`,
    fileName: `note-${i}.mdx`,
    tags: i === 11 ? ['planning'] : [],
    updatedAt: 200 - i
  }))

  it('caps default view to the 8 latest notes', () => {
    const result = selectVisibleNotes(notes, '')
    assert.equal(result.visible.length, 8)
    assert.equal(result.totalMatches, 12)
    assert.equal(result.visible[0].id, 'n-0')
  })

  it('searches across title, filename, and tags', () => {
    assert.equal(selectVisibleNotes(notes, 'checklist').visible[0].id, 'n-10')
    assert.equal(selectVisibleNotes(notes, 'planning').visible[0].id, 'n-11')
    assert.equal(selectVisibleNotes(notes, 'note-9.mdx').visible[0].id, 'n-9')
  })
})
