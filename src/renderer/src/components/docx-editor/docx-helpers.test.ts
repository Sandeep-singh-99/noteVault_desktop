import assert from 'node:assert/strict'
import test from 'node:test'

const { transformTextCase, toRoman, slugifyHeading, formatDocxDate } = (await import(
  new URL('./docx-helpers.ts', import.meta.url).href
)) as typeof import('./docx-helpers')

test('transformTextCase, toRoman, slugifyHeading, and formatDocxDate handle common inputs', () => {
  assert.equal(transformTextCase('hello WORLD', 'upper'), 'HELLO WORLD')
  assert.equal(transformTextCase('hello WORLD', 'lower'), 'hello world')
  assert.equal(transformTextCase('hello WORLD test', 'title'), 'Hello World Test')
  assert.equal(toRoman(1), 'i')
  assert.equal(toRoman(4), 'iv')
  assert.equal(toRoman(9), 'ix')
  assert.equal(toRoman(14), 'xiv')
  assert.equal(slugifyHeading('1. Project Overview!'), '1-project-overview')
  assert.equal(formatDocxDate('iso', new Date('2026-12-26T00:00:00Z')), '2026-12-26')
})
