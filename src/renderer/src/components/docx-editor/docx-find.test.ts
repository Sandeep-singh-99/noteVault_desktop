import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Schema } from '@tiptap/pm/model'
import { EditorState } from '@tiptap/pm/state'

const { findTextRanges } = (await import(
  new URL('./docx-find.ts', import.meta.url).href
)) as typeof import('./docx-find')

test('finds visible text across marks and supports literal replacement', () => {
  const schema = new Schema({
    nodes: { doc: { content: 'paragraph+' }, paragraph: { content: 'text*' }, text: {} },
    marks: { bold: {} }
  })
  const doc = schema.nodes.doc.create(null, [
    schema.nodes.paragraph.create(null, [
      schema.text('A '),
      schema.text('&', [schema.marks.bold.create()]),
      schema.text(' B')
    ]),
    schema.nodes.paragraph.create(null, schema.text('A & B'))
  ])
  const ranges = findTextRanges(doc, 'a & b')
  assert.equal(ranges.length, 2)

  const { tr } = EditorState.create({ doc })
  for (const { from, to } of ranges.reverse()) tr.insertText('<b>$&</b>', from, to)
  assert.equal(tr.doc.child(0).textContent, '<b>$&</b>')
  assert.equal(tr.doc.child(1).textContent, '<b>$&</b>')
})

test('docx helpers compute stats, convert markdown round-trip, and provide templates', async () => {
  const { computeDocStats, getDocxTemplateHtml, htmlToMarkdown, markdownToHtml } = (await import(
    new URL('./docx-helpers.ts', import.meta.url).href
  )) as typeof import('./docx-helpers')

  const stats = computeDocStats('Hello world. Second sentence!', '<p>Hello world.</p><p>Second sentence!</p>')
  assert.equal(stats.words, 4)
  assert.equal(stats.paragraphs, 2)
  assert.equal(stats.sentences, 2)

  const md = htmlToMarkdown('<h1>Title</h1><p>Hello <strong>bold</strong> and <em>italic</em>.</p><ul><li>One</li></ul>')
  assert.ok(md.includes('# Title'))
  assert.ok(md.includes('**bold**'))
  assert.ok(md.includes('- One'))

  const html = markdownToHtml('# Title\n\n- Item 1\n- Item 2')
  assert.ok(html.includes('<h1>Title</h1>'))
  assert.ok(html.includes('<li>Item 1</li>'))

  assert.ok(getDocxTemplateHtml('meeting').includes('Meeting Notes'))
})

test('findTextRanges supports matchCase, wholeWord, regex, and computeLineDiff works', async () => {
  const { computeLineDiff } = (await import(
    new URL('./docx-helpers.ts', import.meta.url).href
  )) as typeof import('./docx-helpers')

  const schema = new Schema({
    nodes: { doc: { content: 'paragraph+' }, paragraph: { content: 'text*' }, text: {} }
  })
  const doc = schema.nodes.doc.create(null, [
    schema.nodes.paragraph.create(null, schema.text('Cat catalog CAT 123'))
  ])
  assert.equal(findTextRanges(doc, 'cat', { matchCase: true }).length, 1)
  assert.equal(findTextRanges(doc, 'cat', { wholeWord: true, matchCase: true }).length, 0)
  assert.equal(findTextRanges(doc, 'Cat', { wholeWord: true, matchCase: true }).length, 1)
  assert.equal(findTextRanges(doc, '\\d+', { regex: true }).length, 1)
  assert.equal(findTextRanges(doc, '[unclosed', { regex: true }).length, 0)

  const diff = computeLineDiff('a\nb', 'a\nc')
  assert.deepEqual(diff, [
    { kind: 'same', text: 'a' },
    { kind: 'add', text: 'c' },
    { kind: 'del', text: 'b' }
  ])
})
