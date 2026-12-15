import assert from 'node:assert/strict'
import { test } from 'node:test'

const { envToJson, parseEnv, serializeEnvEntries, sortEnvEntries } = (await import(
  new URL('./env-helpers.ts', import.meta.url).href
)) as typeof import('./env-helpers')

test('parseEnv handles export, quotes, comments, duplicates, and invalid lines', () => {
  const res = parseEnv('# comment\nexport PORT=3000\nAPI_KEY="secret val"\nPORT=4000\n')
  assert.equal(res.valid, true)
  assert.deepEqual(res.duplicates, ['PORT'])
  assert.equal(res.entries[0].key, 'PORT')
  assert.equal(res.entries[1].value, 'secret val')

  const bad = parseEnv('NOT_A_PAIR')
  assert.equal(bad.valid, false)
  assert.ok(bad.error?.includes('Line 1'))
})

test('sortEnvEntries, serializeEnvEntries, and envToJson work', () => {
  const sorted = sortEnvEntries('Z_KEY=1\nA_KEY=hello world\n')
  assert.ok(sorted.startsWith('A_KEY="hello world"\nZ_KEY=1'))

  const json = JSON.parse(envToJson('PORT=8080\nNAME="App"')) as Record<string, string>
  assert.deepEqual(json, { PORT: '8080', NAME: 'App' })

  assert.equal(serializeEnvEntries([{ line: 1, key: 'FOO', value: 'bar' }]), 'FOO=bar\n')
})
