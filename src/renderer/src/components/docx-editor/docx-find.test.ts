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
