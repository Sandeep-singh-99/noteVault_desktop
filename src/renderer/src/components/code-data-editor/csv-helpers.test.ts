import assert from 'node:assert/strict'
import { test } from 'node:test'
const { detectCsvDelimiter, isLegacyWorkbookJson, parseCsv, serializeCsv, workbookJsonToCsv } =
  (await import(new URL('./csv-helpers.ts', import.meta.url).href)) as typeof import('./csv-helpers')

test('detectCsvDelimiter picks comma, semicolon, tab, or pipe from first non-empty line', () => {
  assert.equal(detectCsvDelimiter('a,b,c\n1,2,3'), ',')
  assert.equal(detectCsvDelimiter('\uFEFFa;b;c\n1;2;3'), ';')
  assert.equal(detectCsvDelimiter('\na\tb\tc\n1\t2\t3'), '\t')
  assert.equal(detectCsvDelimiter('a|b|c\n1|2|3'), '|')
  assert.equal(detectCsvDelimiter(''), ',')
})

test('parseCsv strips UTF-8 BOM and parses CRLF rows', () => {
  const rows = parseCsv('\uFEFFName,Role\r\nAlice,"Lead, Dev"\r\nBob,Designer\r\n', ',')
  assert.deepEqual(rows, [
    ['Name', 'Role'],
    ['Alice', 'Lead, Dev'],
    ['Bob', 'Designer']
  ])
})

test('parseCsv recovers all rows when a field contains an unclosed quote', () => {
  const rows = parseCsv('Item,Size\nMonitor,27"\nDesk,60in\n', ',')
  assert.equal(rows.length, 3)
  assert.deepEqual(rows[0], ['Item', 'Size'])
  assert.deepEqual(rows[1], ['Monitor', '27"'])
  assert.deepEqual(rows[2], ['Desk', '60in'])
})

test('workbookJsonToCsv converts legacy ExcelJS workbook JSON back to CSV', () => {
  const workbook = JSON.stringify({
    version: 1,
    properties: {},
    sheets: [
      {
        name: 'Sheet1',
        cells: {
          A1: { v: 'Name', t: 'string' },
          B1: { v: 'Count', t: 'string' },
          A2: { v: 'Alice, Jr', t: 'string' },
          B2: { v: '42', t: 'number' }
        }
      }
    ]
  })
  assert.equal(isLegacyWorkbookJson(workbook), true)
  const csv = workbookJsonToCsv(workbook)
  assert.equal(csv, 'Name,Count\n"Alice, Jr",42')
  assert.deepEqual(parseCsv(csv!, ','), [
    ['Name', 'Count'],
    ['Alice, Jr', '42']
  ])
  assert.equal(isLegacyWorkbookJson('Name,Count\nAlice,42'), false)
  assert.equal(workbookJsonToCsv('{"hello":"world"}'), null)
})

test('parseCsv keeps all 500 rows when mid-field quotes appear on two rows', () => {
  const data = Array.from({ length: 500 }, (_, idx) => {
    const n = idx + 1
    const label = n === 200 ? 'Monitor 24"' : n === 500 ? 'TV 55"' : `Item ${n}`
    return `${n},${label},ok`
  })
  const rows = parseCsv(['id,name,status', ...data].join('\n'), ',')
  assert.equal(rows.length, 501)
  assert.deepEqual(rows[200], ['200', 'Monitor 24"', 'ok'])
  assert.deepEqual(rows[500], ['500', 'TV 55"', 'ok'])
})

test('serializeCsv quotes fields containing delimiters, quotes, or newlines', () => {
  assert.equal(serializeCsv([['a', 'b,c'], ['d"e', 'f']], ','), 'a,"b,c"\n"d""e",f')
})
