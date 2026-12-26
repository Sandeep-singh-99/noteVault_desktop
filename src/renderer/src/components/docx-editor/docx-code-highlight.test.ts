import assert from 'node:assert/strict'
import test from 'node:test'

const { docxCodeLanguages, highlightTokens, codeLanguageLabel } = (await import(
  new URL('./docx-code-highlight.ts', import.meta.url).href
)) as typeof import('./docx-code-highlight')

test('docxCodeLanguages exposes the full highlight.js language catalog', () => {
  assert.ok(docxCodeLanguages.length > 150)
  assert.ok(docxCodeLanguages.some((l) => l.id === 'typescript'))
  assert.ok(docxCodeLanguages.some((l) => l.id === 'python'))
  assert.ok(docxCodeLanguages.some((l) => l.id === 'rust'))
  assert.equal(codeLanguageLabel(null), 'Auto')
  assert.equal(codeLanguageLabel('plaintext'), 'Plain text')
  assert.equal(codeLanguageLabel('javascript'), 'JavaScript')
})

test('highlightTokens maps explicit, auto-detected, and entity-escaped code spans accurately', () => {
  const js = 'const x = "<hi>";'
  const spans = highlightTokens(js, 'javascript')
  assert.ok(spans.length > 0)
  for (const s of spans) {
    assert.ok(s.from >= 0 && s.to <= js.length && s.from < s.to)
  }
  const kw = spans.find((s) => js.slice(s.from, s.to) === 'const')
  assert.ok(kw?.className.includes('hljs-keyword'))
  const str = spans.find((s) => js.slice(s.from, s.to) === '"<hi>"')
  assert.ok(str?.className.includes('hljs-string'))

  assert.deepEqual(highlightTokens(js, 'plaintext'), [])
  assert.ok(highlightTokens('def greet(name):\n    return name', null).length > 0)
})
