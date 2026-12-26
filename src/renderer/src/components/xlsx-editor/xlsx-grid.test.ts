import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'
import type { XlsxSheet } from './xlsx-workbook'

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      (specifier.startsWith('./') || specifier.startsWith('../')) &&
      !specifier.endsWith('.ts') &&
      context.parentURL?.includes('/src/')
    ) {
      return nextResolve(`${specifier}.ts`, context)
    }
    return nextResolve(specifier, context)
  }
})

const {
  autoFillCells,
  buildPivotSummary,
  createTemplateSheet,
  evaluateCell,
  exportRangeToMarkdown,
  importMarkdownTable,
  parseRangeRef,
  removeDuplicateRows,
  resolveListOptions,
  shiftFormulaRefs,
  textToColumns
} = (await import(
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

test('large sheets keep only visible, frozen, merged, and editing rows mounted', async () => {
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

test('cross-sheet, nested, lookup, conditional, text, and date formulas evaluate', () => {
  const sheet2: XlsxSheet = {
    id: 's2',
    name: 'Rates',
    rows: 5,
    cols: 3,
    cells: {
      A1: { v: 'USD' },
      B1: { v: '1' },
      A2: { v: 'EUR' },
      B2: { v: '1.1' }
    }
  }
  const sheet1: XlsxSheet = {
    id: 's1',
    name: 'Main',
    rows: 12,
    cols: 5,
    cells: {
      A1: { v: 'EUR' },
      B1: { v: '=VLOOKUP(A1,Rates!A1:B2,2,FALSE)' },
      B2: { v: '=XLOOKUP("USD",Rates!A1:A2,Rates!B1:B2,"?")' },
      B3: { v: '=INDEX(Rates!B1:B2,MATCH("EUR",Rates!A1:A2,0),1)' },
      C1: { v: '10' },
      C2: { v: '25' },
      C3: { v: '30' },
      D1: { v: '=SUMIF(C1:C3,">15")' },
      D2: { v: '=COUNTIF(C1:C3,">=25")' },
      D3: { v: '=IFERROR(1/0,99)' },
      D4: { v: '=ROUND(AVERAGE(C1:C3),1)' },
      E1: { v: '=TEXTJOIN("-",TRUE,TRIM("  hi "),LEFT("world",3))' },
      E2: { v: '=DATEDIF(DATE(2026,1,1),DATE(2026,1,11),"D")' },
      E3: { v: '=AND(1=1,OR(2>5,3<4))' }
    }
  }
  const all = [sheet1, sheet2]
  assert.equal(evaluateCell('B1', sheet1, new Set(), undefined, all), '1.1')
  assert.equal(evaluateCell('B2', sheet1, new Set(), undefined, all), '1')
  assert.equal(evaluateCell('B3', sheet1, new Set(), undefined, all), '1.1')
  assert.equal(evaluateCell('D1', sheet1, new Set(), undefined, all), '55')
  assert.equal(evaluateCell('D2', sheet1, new Set(), undefined, all), '2')
  assert.equal(evaluateCell('D3', sheet1, new Set(), undefined, all), '99')
  assert.equal(evaluateCell('D4', sheet1, new Set(), undefined, all), '21.7')
  assert.equal(evaluateCell('E1', sheet1, new Set(), undefined, all), 'hi-wor')
  assert.equal(evaluateCell('E2', sheet1, new Set(), undefined, all), '10')
  assert.equal(evaluateCell('E3', sheet1, new Set(), undefined, all), 'TRUE')
})

test('autoFill, deduplication, textToColumns, markdown, pivot, and templates work', () => {
  assert.equal(shiftFormulaRefs('=A1+$B$1', 2, 1), '=B3+$B$1')
  const base: XlsxSheet = {
    id: 's1',
    name: 'Data',
    rows: 6,
    cols: 4,
    cells: {
      A1: { v: 'Dept' },
      B1: { v: 'Spend' },
      A2: { v: 'Eng' },
      B2: { v: '100' },
      A3: { v: 'Eng' },
      B3: { v: '100' },
      A4: { v: 'Sales' },
      B4: { v: '50' },
      C1: { v: 'a,b,c' }
    }
  }
  const filled = autoFillCells(
    { ...base, cells: { A1: { v: '2' }, A2: { v: '4' } } },
    { minR: 0, maxR: 1, minC: 0, maxC: 0 },
    { minR: 0, maxR: 3, minC: 0, maxC: 0 }
  )
  assert.equal(filled.cells.A3?.v, '6')
  assert.equal(filled.cells.A4?.v, '8')

  const { sheet: deduped, removed } = removeDuplicateRows(base, { minR: 1, maxR: 3, minC: 0, maxC: 1 })
  assert.equal(removed, 1)
  assert.equal(deduped.cells.A3?.v, 'Sales')

  const split = textToColumns(base, 2, 0, 0, ',')
  assert.equal(split.cells.C1?.v, 'a')
  assert.equal(split.cells.D1?.v, 'b')
  assert.equal(split.cells.E1?.v, 'c')

  const md = exportRangeToMarkdown(deduped, { minR: 0, maxR: 2, minC: 0, maxC: 1 })
  assert.ok(md.includes('| Dept | Spend |'))
  const imported = importMarkdownTable(base, 4, 0, md)
  assert.equal(imported.cells.A5?.v, 'Dept')
  assert.equal(imported.cells.B6?.v, '100')

  const pivot = buildPivotSummary(base, { minR: 0, maxR: 3, minC: 0, maxC: 1 }, 0, 1, 'SUM')
  assert.equal(pivot.cells.A2?.v, 'Eng')
  assert.equal(pivot.cells.B2?.v, '200')

  const tmpl = createTemplateSheet('budget')
  assert.equal(tmpl.name, 'Budget')

  assert.equal(parseRangeRef(undefined), null)
  assert.equal(parseRangeRef(''), null)
  assert.deepEqual(parseRangeRef('A1:C5'), { minR: 0, maxR: 4, minC: 0, maxC: 2 })

  // COUNTIFS, SUMIFS, cached fallback, and per-render cache
  const multiSheet: XlsxSheet = {
    id: 'multi',
    name: 'Plan',
    rows: 6,
    cols: 5,
    cells: {
      A1: { v: 'NA' }, B1: { v: 'Ent' }, C1: { v: '100' },
      A2: { v: 'NA' }, B2: { v: 'SMB' }, C2: { v: '50' },
      A3: { v: 'NA' }, B3: { v: 'Ent' }, C3: { v: '200' },
      A4: { v: 'EMEA' }, B4: { v: 'Ent' }, C4: { v: '300' },
      D1: { v: '=COUNTIFS(A1:A4,"NA",B1:B4,"Ent")' },
      D2: { v: '=SUMIFS(C1:C4,A1:A4,"NA",B1:B4,"Ent")' },
      D3: { v: '=FUTURE_EXCEL_FN(A1)', cached: '42' }
    }
  }
  const cache = new Map<string, string>()
  assert.equal(evaluateCell('D1', multiSheet, new Set(), undefined, [multiSheet], cache), '2')
  assert.equal(evaluateCell('D2', multiSheet, new Set(), undefined, [multiSheet], cache), '300')
  assert.equal(evaluateCell('D3', multiSheet, new Set(), undefined, [multiSheet], cache), '42')
  assert.equal(cache.get('multi:D2'), '300')

  // List dropdown options (comma list & range reference)
  assert.deepEqual(
    resolveListOptions({ type: 'list', formulae: ['"High, Medium, Low"'] }),
    ['High', 'Medium', 'Low']
  )
  assert.deepEqual(
    resolveListOptions({ type: 'list', formulae: ['=A1:A4'] }, multiSheet),
    ['NA', 'EMEA']
  )

  // Approximate VLOOKUP, cross-sheet subtraction, local TODAY/NOW, and CONCAT cache
  const tiersSheet: XlsxSheet = {
    id: 'tiers',
    name: 'Tiers',
    rows: 5,
    cols: 3,
    cells: {
      A1: { v: '0' }, B1: { v: 'F' },
      A2: { v: '60' }, B2: { v: 'D' },
      A3: { v: '80' }, B3: { v: 'B' },
      A4: { v: '90' }, B4: { v: 'A' },
      C1: { v: '=VLOOKUP(85,A1:B4,2,TRUE)' },
      C2: { v: '=VLOOKUP(-5,A1:B4,2,TRUE)' },
      C3: { v: '=100-Base!A1' },
      C4: { v: '=TODAY()' },
      C5: { v: '=CONCAT(B1,C1)' }
    }
  }
  const baseSheet: XlsxSheet = { id: 'base', name: 'Base', rows: 2, cols: 2, cells: { A1: { v: '35' } } }
  const vCache = new Map<string, string>()
  assert.equal(evaluateCell('C1', tiersSheet, new Set(), undefined, [tiersSheet, baseSheet], vCache), 'B')
  assert.equal(evaluateCell('C2', tiersSheet, new Set(), undefined, [tiersSheet, baseSheet], vCache), '#N/A')
  assert.equal(evaluateCell('C3', tiersSheet, new Set(), undefined, [tiersSheet, baseSheet], vCache), '65')
  const now = new Date()
  const expectedToday = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  assert.equal(evaluateCell('C4', tiersSheet, new Set(), undefined, [tiersSheet, baseSheet], vCache), expectedToday)
  const concatCache = new Map<string, string>()
  assert.equal(evaluateCell('C5', tiersSheet, new Set(), undefined, [tiersSheet, baseSheet], concatCache), 'FB')
  assert.equal(concatCache.get('tiers:C1'), 'B')
})
