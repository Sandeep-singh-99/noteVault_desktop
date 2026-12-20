import assert from 'node:assert/strict'
import { test } from 'node:test'

const { mdxFileName, noteExtension } = (await import(
  new URL('./notes.ts', import.meta.url).href
)) as typeof import('./notes')

test('noteExtension detects .archflow and falls back to mdx', () => {
  assert.equal(noteExtension('commerce.archflow'), 'archflow')
  assert.equal(noteExtension('SCHEMA.ARCHFLOW'), 'archflow')
  assert.equal(noteExtension('drawing.excalidraw'), 'excalidraw')
  assert.equal(noteExtension(undefined), 'mdx')
  assert.equal(noteExtension('plain-note'), 'mdx')
})

test('mdxFileName normalizes .archflow and default extensions', () => {
  assert.equal(mdxFileName('analytics', '.archflow'), 'analytics.archflow')
  assert.equal(mdxFileName('analytics.ARCHFLOW', '.mdx'), 'analytics.archflow')
  assert.equal(mdxFileName('analytics.archflow.archflow', '.archflow'), 'analytics.archflow')
  assert.equal(mdxFileName('   ', '.archflow'), undefined)
  assert.equal(mdxFileName('bad/name', '.archflow'), undefined)
})
