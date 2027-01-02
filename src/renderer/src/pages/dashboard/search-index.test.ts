import test from 'node:test'
import assert from 'node:assert/strict'
import type { Note } from './notes'

const { VaultSearchIndex } = (await import(
  new URL('./search-index.ts', import.meta.url).href
)) as typeof import('./search-index')

function makeNote(overrides: Partial<Note> & { id: string }): Note {
  return {
    title: 'Untitled',
    body: '',
    folder: null,
    tags: [],
    updatedAt: 1000,
    ...overrides
  }
}

test('ranks exact title match ahead of body match and returns body snippet', () => {
  const index = new VaultSearchIndex()
  const notes = [
    makeNote({
      id: '1',
      title: 'Weekly Sync',
      fileName: 'weekly-sync.mdx',
      body: 'Discussed the roadmap architecture and deployment schedule for Q3.',
      updatedAt: 2000
    }),
    makeNote({
      id: '2',
      title: 'Roadmap',
      fileName: 'roadmap.mdx',
      body: 'Milestones for the desktop app.',
      updatedAt: 1000
    })
  ]

  index.sync(notes)
  const hits = index.search('roadmap')
  assert.equal(hits.length, 2)
  assert.equal(hits[0].note.id, '2')
  assert.equal(hits[1].note.id, '1')
  assert.ok(hits[1].snippet?.toLowerCase().includes('roadmap'))
})

test('updates incrementally on edit, delete, and trash', () => {
  const index = new VaultSearchIndex()
  const n1 = makeNote({ id: 'a', title: 'Alpha', body: 'initial keyword', updatedAt: 1 })
  const n2 = makeNote({ id: 'b', title: 'Beta', body: 'other text', updatedAt: 2 })
  index.sync([n1, n2])
  assert.equal(index.size, 2)
  assert.deepEqual([...index.matchIds('initial')], ['a'])

  const n1Edited = { ...n1, body: 'updated phrase', updatedAt: 3 }
  index.sync([n1Edited, n2])
  assert.equal(index.matchIds('initial').size, 0)
  assert.deepEqual([...index.matchIds('updated')], ['a'])

  index.sync([{ ...n1Edited, trashed: true }])
  assert.equal(index.size, 0)
  assert.equal(index.matchIds('updated').size, 0)
})

test('supports prefix matching, multi-term AND, tags, and folder titles', () => {
  const index = new VaultSearchIndex()
  const folderTitles = new Map([['folder:eng', 'Engineering']])
  index.sync(
    [
      makeNote({
        id: '1',
        title: 'Database Migration',
        body: 'Postgres schema notes',
        folder: 'folder:eng',
        tags: ['backend']
      }),
      makeNote({
        id: '2',
        title: 'Vacation Plan',
        body: 'Book flights',
        tags: ['travel']
      })
    ],
    folderTitles
  )

  assert.deepEqual([...index.matchIds('mig')], ['1'])
  assert.deepEqual([...index.matchIds('engineering backend')], ['1'])
  assert.equal(index.matchIds('engineering travel').size, 0)
})

test('ignores base64 data URIs when indexing', () => {
  const index = new VaultSearchIndex()
  index.sync([
    makeNote({
      id: 'img',
      title: 'Diagram',
      body: '![pic](data:image/png;base64,AAAASECRETTOKENBBBB) real note content'
    })
  ])

  assert.equal(index.matchIds('aaaasecrettokenbbbb').size, 0)
  assert.deepEqual([...index.matchIds('content')], ['img'])
})

test('handles thousands of notes quickly', () => {
  const index = new VaultSearchIndex()
  const notes: Note[] = []
  for (let i = 0; i < 3000; i++) {
    notes.push(
      makeNote({
        id: `n-${i}`,
        title: `Note ${i}`,
        fileName: `note-${i}.mdx`,
        body: `Body text for entry ${i}. ${i === 2345 ? 'uniquezebra needle' : 'common paragraph words'}`,
        updatedAt: i
      })
    )
  }

  index.sync(notes)
  const hits = index.search('uniquezebra')
  assert.equal(hits.length, 1)
  assert.equal(hits[0].note.id, 'n-2345')
})
