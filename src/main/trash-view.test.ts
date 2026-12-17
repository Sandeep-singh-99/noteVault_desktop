import assert from 'node:assert/strict'
import { test } from 'node:test'

const { matchesTrashSearch, trashSnippet } = (await import(
  new URL('../renderer/src/pages/dashboard/notes.ts', import.meta.url).href
)) as typeof import('../renderer/src/pages/dashboard/notes')

test('Trash keeps large media out of list rows but searches the complete document', () => {
  const body =
    'Photo\n  ![sample](<data:image/png;base64,' + 'aB+/'.repeat(262144) + '>)\nEnd marker'
  const full = {
    id: 'sample',
    title: 'Sample',
    tags: ['photos'],
    folder: null,
    updatedAt: 1,
    trashed: true,
    body
  }
  const note = {
    ...full,
    get body(): string {
      throw new Error('Empty and metadata searches should skip the body')
    }
  }
  assert.ok(matchesTrashSearch(note, ''))
  assert.ok(matchesTrashSearch(note, 'sample'))
  assert.ok(matchesTrashSearch(note, 'photos'))
  assert.equal(trashSnippet(body), 'Photo [sample]')
  assert.equal(trashSnippet('x'.repeat(5000)).length, 160)
  assert.ok(matchesTrashSearch(full, 'end marker'))
  assert.equal(matchesTrashSearch(full, 'missing'), false)
})
