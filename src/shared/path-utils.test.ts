import assert from 'node:assert/strict'
import { test } from 'node:test'

const { isInsideAnyFolder, isInsideFolder, isSamePath, normalizePath, partitionNotesOnFolderRemove } =
  (await import(new URL('./path-utils.ts', import.meta.url).href)) as typeof import('./path-utils')

test('normalizePath and isSamePath handle Windows drive casing and slashes', () => {
  assert.equal(normalizePath('C:\\Users\\Demo\\Notes\\'), 'c:/users/demo/notes')
  assert.equal(isSamePath('C:\\Data\\file.csv', 'c:/data/file.csv'), true)
  assert.equal(isSamePath('C:\\Data\\folder\\', 'c:/data/folder'), true)
  assert.equal(isSamePath('C:\\Data\\a.csv', 'C:\\Data\\b.csv'), false)
})

test('isInsideFolder handles nesting and rejects sibling prefix collisions', () => {
  assert.equal(isInsideFolder('C:\\proj\\sub\\a.md', 'c:/proj'), true)
  assert.equal(isInsideFolder('C:\\proj2\\a.md', 'C:\\proj'), false)
  assert.equal(isInsideFolder('C:\\proj', 'C:\\proj'), false)
  assert.equal(isInsideAnyFolder('c:/PROJ/data.csv', ['D:\\other', 'C:\\proj\\']), true)
})

test('partitionNotesOnFolderRemove preserves edited docx, unsaved files, and detached windows', () => {
  const notes = [
    { id: 'clean', externalPath: 'C:\\sad\\a.csv' },
    { id: 'docx-edited', externalPath: 'C:\\sad\\b.docx', externalEdited: true },
    { id: 'failed', externalPath: 'c:/sad/c.md' },
    { id: 'pending', externalPath: 'C:\\sad\\d.json' },
    { id: 'detached', externalPath: 'C:\\sad\\e.md' },
    { id: 'outside', externalPath: 'D:\\other\\f.md' }
  ]
  const res = partitionNotesOnFolderRemove(notes, 'C:\\sad\\', {
    detachedIds: new Set(['detached']),
    saveStatus: {
      'C:\\sad\\c.md': 'failed',
      'c:/SAD/d.json': 'pending'
    }
  })
  assert.deepEqual([...res.removedIds], ['clean'])
  assert.deepEqual(
    res.kept.map((n) => n.id),
    ['docx-edited', 'failed', 'pending', 'detached', 'outside']
  )
  assert.equal(res.preservedEditedDocx, 1)
  assert.equal(res.preservedUnsaved, 2)
  assert.equal(res.preservedDetached, 1)
  assert.deepEqual(res.removedPaths, ['C:\\sad\\a.csv'])

  // When the folder is already missing on disk, stale failed/pending non-docx entries are also removed.
  const missingRes = partitionNotesOnFolderRemove(notes, 'C:\\sad\\', {
    detachedIds: new Set(['detached']),
    saveStatus: {
      'c:/sad/c.md': 'failed',
      'C:\\sad\\d.json': 'pending'
    },
    folderMissing: true
  })
  assert.deepEqual([...missingRes.removedIds], ['clean', 'failed', 'pending'])
  assert.equal(missingRes.preservedEditedDocx, 1)
  assert.equal(missingRes.preservedDetached, 1)
  assert.equal(missingRes.preservedUnsaved, 0)

  // Unlinked opened-folder copies (e.g. .pptx using sourcePath) are also removed with their folder.
  const pptxRes = partitionNotesOnFolderRemove(
    [{ id: 'pptx', sourcePath: 'C:\\sad\\deck.pptx' }],
    'c:/sad/'
  )
  assert.deepEqual([...pptxRes.removedIds], ['pptx'])
  assert.equal(pptxRes.kept.length, 0)
})
