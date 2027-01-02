import assert from 'node:assert/strict'
import { test } from 'node:test'

const { validateDocumentBody } = (await import(
  new URL('./safe-parse.ts', import.meta.url).href
)) as typeof import('./safe-parse')

test('validateDocumentBody accepts valid JSON documents, empty drafts, and non-JSON files', () => {
  assert.deepEqual(validateDocumentBody('board.excalidraw', ''), { ok: true })
  assert.deepEqual(validateDocumentBody('board.excalidraw', '{"elements":[]}'), { ok: true })
  assert.deepEqual(validateDocumentBody('arch.archflow', '{"nodes":[]}'), { ok: true })
  assert.deepEqual(validateDocumentBody('data.json', '[1,2,3]'), { ok: true })
  assert.deepEqual(validateDocumentBody('note.md', '{not json is fine in markdown'), { ok: true })
  assert.deepEqual(validateDocumentBody(undefined, '{bad'), { ok: true })
})

test('validateDocumentBody rejects corrupted JSON-backed files without throwing', () => {
  const excal = validateDocumentBody('broken.excalidraw', '{bad json')
  assert.equal(excal.ok, false)
  if (!excal.ok) assert.equal(excal.format, 'Excalidraw drawing')

  const archArray = validateDocumentBody('broken.archflow', '[]')
  assert.equal(archArray.ok, false)
  if (!archArray.ok) assert.equal(archArray.format, 'ArchFlow diagram')

  const json = validateDocumentBody('broken.json', '{"a": }')
  assert.equal(json.ok, false)
  if (!json.ok) assert.equal(json.format, 'JSON file')
})
