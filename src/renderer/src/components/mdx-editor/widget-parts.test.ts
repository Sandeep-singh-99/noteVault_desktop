import assert from 'node:assert/strict'
import { test } from 'node:test'
const { tocEntries, editTocEntry, readToc, updateToc, readPanels, writePanels, replaceWidget } =
  (await import(
    new URL('./widget-parts.ts', import.meta.url).href
  )) as typeof import('./widget-parts')

test('visual edits keep blank columns, escaped dividers and multiline code in their panels', () => {
  const parts = ['First\nHello', '', 'yaml\n---\nname: abc\n---\n', '\\---', '']
  assert.deepEqual(readPanels(writePanels(parts)), parts)
  assert.deepEqual(readPanels('A\nOne\n---\nB\nTwo'), ['A\nOne', 'B\nTwo'])
})

test('pasting a nested fence expands only the widget fence and keeps CRLF and adjacent notes', () => {
  const before = 'Before\r\n'
  const after = '\r\nAfter'
  const original = '```nv-tabs\r\nOld\r\n```'
  const block = {
    start: before.length,
    end: before.length + original.length,
    contentStart: before.length + original.indexOf('Old')
  }
  assert.equal(
    replaceWidget(before + original + after, block, 'New\n```js\n42\n```'),
    before + '````nv-tabs\r\nNew\r\n```js\r\n42\r\n```\r\n````' + after
  )
})

test('empty legacy contents blocks keep all levels and source edits preserve other settings', () => {
  assert.deepEqual(readToc(''), { title: 'Table of contents', levels: [1, 2, 3, 4, 5, 6] })
  const source = 'title: Index\nlevels: 2, 4\nextra: preserved'
  const renamed = updateToc(source, 'title', 'Costs $& benefits')
  assert.deepEqual(readToc(renamed), { title: 'Costs $& benefits', levels: [2, 4] })
  assert.equal(
    updateToc(renamed, 'levels', '1, 3'),
    'title: Costs $& benefits\nlevels: 1, 3\nextra: preserved'
  )
  assert.deepEqual(readToc('levels: 0, 7').levels, [1, 2, 3, 4, 5, 6])
  assert.deepEqual(readToc('levels: 4 2 4').levels, [2, 4])
})

test('adding, renaming and removing contents entries never writes a document heading', () => {
  const original = 'title: Index\nlevels: 1, 3\nextra: keep'
  const body = editTocEntry(original, 0, 'Only here')
  const next = editTocEntry(body, 1, 'Two')
  assert.deepEqual(tocEntries(next), ['Only here', 'Two'])
  assert.deepEqual(tocEntries(editTocEntry(next, 1, 'Second')), ['Only here', 'Second'])
  assert.equal(editTocEntry(editTocEntry(next, 0, null), 0, null), original)
  const before = '# Intro\r\n\r\n'
  const opening = '```nv-toc\r\n'
  const after = '```\r\n\r\n## Unchanged\r\nText'
  const source = before + opening + after
  const start = before.length
  const edited = replaceWidget(
    source,
    { start, contentStart: start + opening.length, end: start + opening.length + 3 },
    editTocEntry('', 0, 'New')
  )
  assert.equal(edited, before + opening + 'entry: New\r\n' + after)
})
