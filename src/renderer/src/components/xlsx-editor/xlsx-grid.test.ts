import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import type { XlsxSheet } from './xlsx-workbook'

const { evaluateCell } = (await import(
  new URL('./xlsx-workbook.ts', import.meta.url).href
)) as typeof import('./xlsx-workbook')

test('spreadsheet arithmetic uses precedence and cell references', () => {
  const sheet: XlsxSheet = {
    id: 'test',
    name: 'Test',
    rows: 5,
    cols: 1,
    cells: {
      A1: { v: '2' },
      A2: { v: '=A1+3*4' },
      A3: { v: '=-(A2-4)/2' },
      A4: { v: '=1/0' },
      A5: { v: '=1 2' }
    }
  }
  assert.equal(evaluateCell('A2', sheet), '14')
  assert.equal(evaluateCell('A3', sheet), '-5')
  assert.equal(evaluateCell('A4', sheet), '#ERR!')
  assert.equal(evaluateCell('A5', sheet), '#ERR!')
})

test('large sheets keep only visible, frozen, merged, and editing rows mounted', async (t) => {
  const hook = registerHooks({
    resolve: (specifier, context, nextResolve) =>
      nextResolve(specifier === './xlsx-workbook' ? './xlsx-workbook.ts' : specifier, context)
  })
  t.after(() => hook.deregister())
  const { sheetRowWindow } = (await import(
    new URL('./xlsx-row-window.ts', import.meta.url).href
  )) as typeof import('./xlsx-row-window')
  const rows = Array.from({ length: 10_000 }, (_, index) => ({
    index,
    start: index * 28,
    end: (index + 1) * 28
  }))
  const ranges = sheetRowWindow(rows, 140_000, 500, 2, ['A4980:B5002'], 100)
  assert.deepEqual(ranges.slice(0, 2), [
    { start: 0, end: 2 },
    { start: 100, end: 101 }
  ])
  assert.equal(ranges[2].start, 4979)
  assert.ok(ranges.reduce((sum, range) => sum + range.end - range.start, 0) < 100)
})
