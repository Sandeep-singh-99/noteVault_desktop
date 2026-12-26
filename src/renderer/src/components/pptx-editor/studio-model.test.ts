import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { PptxSlide } from './pptx-deck'

const { detach, replaceText, resizeDeck } = (await import(
  new URL('./studio-model.ts', import.meta.url).href
)) as typeof import('./studio-model')

test('replaceText updates slide text, tables, charts, and objects without altering icon names', () => {
  const slide: PptxSlide = {
    id: 's1',
    layout: 'content',
    title: 'Old Title',
    body: 'Old body text',
    notes: 'Old note',
    tableData: [['Old col', 'Keep']],
    chart: { type: 'bar', title: 'Old chart', categories: ['Old Q1'], series: [{ name: 'Old S1', values: [1] }] },
    objects: [
      { id: 'i1', kind: 'icon', text: 'Old', x: 1, y: 1, w: 5, h: 5 },
      { id: 't1', kind: 'text', text: 'Old box', x: 10, y: 10, w: 20, h: 10 }
    ]
  }
  const next = replaceText(slide, 'Old', 'New')
  assert.equal(next.title, 'New Title')
  assert.equal(next.body, 'New body text')
  assert.equal(next.notes, 'New note')
  assert.deepEqual(next.tableData, [['New col', 'Keep']])
  assert.equal(next.chart?.title, 'New chart')
  assert.deepEqual(next.chart?.categories, ['New Q1'])
  assert.equal(next.chart?.series[0].name, 'New S1')
  assert.equal(next.objects?.[0].text, 'Old')
  assert.equal(next.objects?.[1].text, 'New box')
})

test('detach converts structured slide fields to freeform objects and resizeDeck clamps dimensions', () => {
  const detached = detach({
    id: 's2',
    layout: 'two-column',
    title: 'Compare',
    leftHeading: 'Before',
    rightHeading: 'After',
    body: 'Slow',
    rightBody: 'Fast'
  })
  assert.equal(detached.freeform, true)
  assert.deepEqual(
    detached.objects?.map((o) => o.text),
    ['Compare', 'Before', 'After', 'Slow', 'Fast']
  )
  assert.deepEqual(detach({ id: 's3', layout: 'content', title: 'Free', body: '', freeform: true }), {})
  assert.deepEqual(resizeDeck({}, 0.5, 99), { width: 2, height: 56 })
})
