import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { executeSqlQuery as ExecuteSqlQueryFn } from './sql-service'

const { executeSqlQuery } = (await import(new URL('./sql-service.ts', import.meta.url).href)) as {
  executeSqlQuery: typeof ExecuteSqlQueryFn
}

test('returns error on empty or whitespace query', async () => {
  const res = await executeSqlQuery('   \n  ')
  assert.equal(res.ok, false)
  assert.match(res.error ?? '', /No SQL statements/i)
})

test('handles non-string query safely without throwing', async () => {
  const res = await executeSqlQuery(null as unknown as string)
  assert.equal(res.ok, false)
  assert.match(res.error ?? '', /No SQL statements/i)
})

test('executes CREATE, INSERT, and SELECT statements', async () => {
  const res = await executeSqlQuery(`
    CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT);
    INSERT INTO users (name) VALUES ('Alice'), ('Bob');
    SELECT id, name FROM users ORDER BY id;
  `)
  assert.equal(res.ok, true)
  assert.equal(res.results?.length, 1)
  assert.deepEqual(res.results?.[0].columns, ['id', 'name'])
  assert.deepEqual(res.results?.[0].values, [
    [1, 'Alice'],
    [2, 'Bob']
  ])
  assert.equal(res.results?.[0].totalRows, 2)
  assert.equal(res.results?.[0].truncated, false)
})

test('returns SQLite syntax error cleanly', async () => {
  const res = await executeSqlQuery('SELEC * FORM missing_table;')
  assert.equal(res.ok, false)
  assert.ok(res.error && res.error.length > 0)
})

test('caps rows and marks result as truncated', async () => {
  const res = await executeSqlQuery(
    'WITH RECURSIVE cnt(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM cnt WHERE x < 20) SELECT x FROM cnt;',
    { maxRows: 5 }
  )
  assert.equal(res.ok, true)
  assert.equal(res.results?.[0].values.length, 5)
  assert.equal(res.results?.[0].totalRows, undefined)
  assert.equal(res.results?.[0].truncated, true)
})

test('terminates infinite recursive query on timeout', async () => {
  const res = await executeSqlQuery(
    'WITH RECURSIVE inf(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM inf) SELECT SUM(x) FROM inf;',
    { timeoutMs: 200 }
  )
  assert.equal(res.ok, false)
  assert.match(res.error ?? '', /timed out/i)
})

test('stops a large result at the cap and still executes the next statement', async () => {
  const res = await executeSqlQuery(
    'WITH RECURSIVE inf(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM inf) SELECT x FROM inf; SELECT 42 AS answer;',
    { maxRows: 3 }
  )
  assert.deepEqual(res.results?.[0].values, [[1], [2], [3]])
  assert.equal(res.results?.[0].truncated, true)
  assert.deepEqual(res.results?.[1].values, [[42]])
})
