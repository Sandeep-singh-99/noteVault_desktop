import assert from 'node:assert/strict'
import { test } from 'node:test'
const {
  slashCommands,
  widgetTitle,
  slashGroups,
  recentCommands,
  filterSlashCommands,
  getSlashQuery,
  insertSlashCommand
} = (await import(
  new URL('./slash-commands.ts', import.meta.url).href
)) as typeof import('./slash-commands')

test('MDX shortcuts insert complete blocks without consuming surrounding text', () => {
  for (const id of [
    'toggle',
    'toc',
    'mermaid',
    'math',
    'tabs',
    'note',
    'excalidraw',
    'file',
    'bookmark',
    'codegroup',
    'highlight',
    'steps',
    'card',
    'badge',
    'progress',
    'timeline',
    'terminal',
    'filetree',
    'diff',
    'youtube',
    'gallery'
  ]) {
    const cmd = filterSlashCommands(id)[0]
    assert.equal(cmd.id, id)
    assert.ok('language' in cmd)
    const before = 'Intro\r\n/' + id
    const value = before + '\r\nAfter'
    const query = getSlashQuery(value, before.length, before.length)!
    const next = insertSlashCommand(value, query, cmd, 'sample')
    const body = 'body' in cmd ? cmd.body.replace(/\n/g, '\r\n') : 'sample'
    const opening = 'Intro\r\n```' + cmd.language + '\r\n'
    assert.equal(next.value, opening + body + '\r\n```\r\n\r\nAfter')
    assert.equal(next.caret, 'body' in cmd && body ? opening.length : next.value.indexOf('After'))
  }
})
test('date is a fixed timestamp and slash commands stay disabled in fenced content', () => {
  const source = '/date'
  const result = insertSlashCommand(
    source,
    getSlashQuery(source, 5, 5)!,
    filterSlashCommands('date')[0],
    '2028-02-29T09:05'
  )
  assert.equal(result.value, '```nv-date\n2028-02-29T09:05\n```\n\n')
  assert.equal(result.caret, result.value.length)
  const code = '```nv-tabs\n/date'
  assert.equal(getSlashQuery(code, code.length, code.length), null)
})
test('missing picker payload leaves the original note intact', () => {
  const value = '/file'
  assert.equal(
    insertSlashCommand(value, getSlashQuery(value, 5, 5)!, filterSlashCommands('file')[0]).value,
    value
  )
})

test('columns stay editable without appearing in slash search or recent commands', () => {
  assert.deepEqual(filterSlashCommands('column'), [])
  assert.deepEqual(recentCommands(['columns', 'tabs']), ['tabs'])
  assert.equal(widgetTitle('nv-columns'), 'Columns')
})

test('recent commands move to the top once and searches retain their categories', () => {
  const recent = recentCommands(['math', 'note', 'bad', 'math', 'file', 'toc', 'date'])
  assert.deepEqual(recent, ['math', 'note', 'file', 'toc'])
  assert.deepEqual(recentCommands(null), [])
  const groups = slashGroups('', recent)
  assert.equal(groups[0].label, 'Recently used')
  assert.deepEqual(
    groups[0].commands.map((c) => c.id),
    recent
  )
  assert.deepEqual(
    groups.flatMap((g) => g.commands.map((c) => c.id)).sort(),
    slashCommands.map((c) => c.id).sort()
  )
  assert.equal(slashGroups('', [])[0].label, 'Basic blocks')
  assert.deepEqual(
    slashGroups('math', recent).map((g) => g.label),
    ['Code & math']
  )
  assert.deepEqual(slashGroups('unknown', recent), [])
})

test('date and time preserve wall-clock values and reject invalid dates', async () => {
  const { localStamp, readStamp } = (await import(
    new URL('./date-time.ts', import.meta.url).href
  )) as typeof import('./date-time')
  assert.equal(localStamp(new Date(2028, 1, 29, 0, 5)), '2028-02-29T00:05')
  assert.equal(readStamp('2028-02-29')?.time, '')
  assert.equal(readStamp('23:59')?.date, '')
  assert.equal(readStamp('2028-02-29T00:05')?.instant.toISOString(), '2028-02-29T00:05:00.000Z')
  for (const bad of ['2026-02-29', '24:00', '09:60', '2028-02-29T', ''])
    assert.equal(readStamp(bad), null)
})

test('emoji inserts a literal character and puts the caret after it', () => {
  const value = '/emoji next'
  const query = getSlashQuery(value, 6, 6)!
  const command = filterSlashCommands('emoji')[0]
  assert.deepEqual(insertSlashCommand(value, query, command, '🚀'), { value: '🚀 next', caret: 2 })
  assert.equal(insertSlashCommand(value, query, command).value, value)
})
