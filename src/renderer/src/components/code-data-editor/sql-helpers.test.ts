import assert from 'node:assert/strict'
import { test } from 'node:test'

const { formatSqlBasic } = (await import(
  new URL('./sql-helpers.ts', import.meta.url).href
)) as typeof import('./sql-helpers')

test('formatSqlBasic uppercases clauses without modifying strings or comments', () => {
  const input = `select 'select from where' as txt, "order by" -- keep where comment
from users /* and or limit */ where active = 1 and name <> 'foo from bar'`
  const formatted = formatSqlBasic(input)
  assert.ok(formatted.includes("'select from where'"))
  assert.ok(formatted.includes('"order by"'))
  assert.ok(formatted.includes('-- keep where comment\n'))
  assert.ok(formatted.includes('/* and or limit */'))
  assert.ok(formatted.includes("'foo from bar'"))
  assert.ok(formatted.startsWith('SELECT '))
  assert.ok(formatted.includes('\nFROM users'))
  assert.ok(formatted.includes('\nWHERE active = 1 AND'))
})
