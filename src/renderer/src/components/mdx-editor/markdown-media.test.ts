import assert from 'node:assert/strict'
import { test } from 'node:test'

const { readMarkdownImage, writeMarkdownImage, imageUrl } = (await import(
  new URL('./markdown-media.ts', import.meta.url).href
)) as typeof import('./markdown-media')

test('large gallery images retain their data, escaped captions and titles after editing', () => {
  const url = 'data:image/png;base64,' + 'aB+/'.repeat(262144)
  const image = { url, alt: 'Photo [1] \\ original', title: 'A "sample"' }
  const parsed = readMarkdownImage(writeMarkdownImage(image))
  assert.deepEqual(parsed, image)
  assert.equal(imageUrl(parsed.url), url)
  const changed = { ...parsed, alt: 'Updated' }
  assert.deepEqual(readMarkdownImage(writeMarkdownImage(changed)), changed)
})

test('gallery parsing keeps normal Markdown and URL validation intact', () => {
  assert.equal(readMarkdownImage('![test](https://example.org/a.png)')?.alt, 'test')
  assert.equal(readMarkdownImage('![test](<data:image/png;base64,AAAA>) more'), undefined)
  assert.equal(imageUrl('data:image/png;base64,AAAA<script>'), undefined)
})
