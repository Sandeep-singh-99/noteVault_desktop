import { test } from 'node:test'
import assert from 'node:assert/strict'

const loadUtils = async (): Promise<typeof import('./os-integration-utils')> =>
  (await import(
    new URL('./os-integration-utils.ts', import.meta.url).href
  )) as typeof import('./os-integration-utils')

test('extractLaunchActionFromArgv detects --new-note and --open-note', async () => {
  const { extractLaunchActionFromArgv } = await loadUtils()
  assert.deepEqual(extractLaunchActionFromArgv(['notevault.exe', '--new-note']), {
    type: 'new-note'
  })
  assert.deepEqual(extractLaunchActionFromArgv(['notevault.exe', '--open-note=note-123']), {
    type: 'open-note',
    noteId: 'note-123'
  })
  assert.deepEqual(extractLaunchActionFromArgv(['notevault.exe', '--open-note="note 456"']), {
    type: 'open-note',
    noteId: 'note 456'
  })
  assert.equal(extractLaunchActionFromArgv(['notevault.exe', '--open-note=   ']), null)
  assert.equal(extractLaunchActionFromArgv(['notevault.exe', 'C:/notes/readme.md']), null)
})

test('normalizeAccentColor normalizes 6- and 8-digit hex values', async () => {
  const { normalizeAccentColor } = await loadUtils()
  assert.equal(normalizeAccentColor('2563EBFF'), '#2563eb')
  assert.equal(normalizeAccentColor('#0D9488cc'), '#0d9488')
  assert.equal(normalizeAccentColor('#123456'), '#123456')
  assert.equal(normalizeAccentColor(''), null)
  assert.equal(normalizeAccentColor('not-a-color'), null)
  assert.equal(normalizeAccentColor(null), null)
})

test('sanitizeRecentNotes deduplicates, rejects unsafe ids, sorts desc, and caps at 8', async () => {
  const { sanitizeRecentNotes } = await loadUtils()
  const input = [
    { id: 'old', title: 'Old', updatedAt: 10 },
    { id: 'dup', title: 'First', updatedAt: 50 },
    { id: 'dup', title: 'Second', updatedAt: 60 },
    { id: 'bad"id', title: 'Bad', updatedAt: 999 },
    { id: '', title: 'Empty', updatedAt: 999 },
    { id: 'blank', title: '   ', updatedAt: 40 },
    ...Array.from({ length: 10 }, (_, i) => ({
      id: `n-${i}`,
      title: `Note ${i}`,
      updatedAt: 100 + i
    }))
  ]
  const result = sanitizeRecentNotes(input)
  assert.equal(result.length, 8)
  assert.equal(result[0].id, 'n-9')
  assert.equal(result.some((n) => n.id === 'bad"id'), false)
  assert.equal(result.filter((n) => n.id === 'dup').length, 0)
})

test('buildJumpListCategories includes New Note task, Recent Notes, and OS recent category', async () => {
  const { buildJumpListCategories } = await loadUtils()
  const categories = buildJumpListCategories(
    [{ id: 'abc', title: 'Project Plan', updatedAt: 42 }],
    'C:\\App\\notevault.exe',
    'C:\\App',
    true
  )
  assert.equal(categories.length, 3)
  assert.equal(categories[0].type, 'tasks')
  assert.equal(categories[0].items?.[0].args, '--new-note')
  assert.equal(categories[1].type, 'custom')
  assert.equal(categories[1].name, 'Recent Notes')
  assert.equal(categories[1].items?.[0].title, 'Project Plan')
  assert.equal(categories[1].items?.[0].args, '--open-note="abc"')
  assert.equal(categories[2].type, 'recent')

  const devCategories = buildJumpListCategories([], 'electron.exe', 'D:\\repo', false)
  assert.equal(devCategories.length, 2)
  assert.equal(devCategories[0].items?.[0].args, '"D:\\repo" --new-note')
  assert.equal(devCategories[1].type, 'recent')
})
