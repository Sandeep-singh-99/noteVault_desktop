import assert from 'node:assert/strict'
import { test } from 'node:test'

const { hasTag, inView, isTagViewId, mdxFileName, normalizeTag, noteExtension, tagFromView, tagView } =
  (await import(new URL('./notes.ts', import.meta.url).href)) as typeof import('./notes')

test('tagView isolates tag views from built-in folder and library IDs', () => {
  assert.equal(normalizeTag('  #Work  '), 'work')
  assert.equal(normalizeTag('Finance'), 'finance')
  assert.equal(hasTag(['#Work', ' Finance '], 'work'), true)
  assert.equal(hasTag(['#Work'], 'missing'), false)
  assert.equal(tagView('Work'), 'tag:work')
  assert.equal(isTagViewId('tag:work'), true)
  assert.equal(isTagViewId('work'), false)
  assert.equal(tagFromView('tag:work'), 'work')

  const note = {
    id: 'n1',
    title: 'Q1',
    body: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    folder: null,
    tags: ['#Work', ' Finance '],
    favorite: false
  }
  // Clicking #work tag opens tag:work and matches tagged notes.
  assert.equal(inView(note, tagView('work')), true)
  assert.equal(inView(note, tagView('finance')), true)
  assert.equal(inView(note, tagView('#WORK')), true)
  // Built-in folder view 'work' only matches notes inside that folder.
  assert.equal(inView(note, 'work'), false)
  assert.equal(inView({ ...note, folder: 'work' }, 'work'), true)
  assert.equal(inView({ ...note, trashed: true }, tagView('work')), false)
})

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
