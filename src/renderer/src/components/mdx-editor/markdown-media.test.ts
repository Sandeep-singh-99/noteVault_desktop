import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { test } from 'node:test'

const { readMarkdownImage, writeMarkdownImage, imageUrl } = (await import(
  new URL('./markdown-media.ts', import.meta.url).href
)) as typeof import('./markdown-media')

test('center wrappers apply to sized images only inside the wrapper in both MDX views', async (t) => {
  const hook = registerHooks({
    resolve: (name, context, next) =>
      next(
        /^\.\/(markdown-(blocks|media|table)|code-highlighting)$/.test(name) ? name + '.ts' : name,
        context
      )
  })
  t.after(() => hook.deregister())
  const { markdownBlocks } = (await import(
    new URL('./markdown-blocks.ts', import.meta.url).href
  )) as typeof import('./markdown-blocks')
  const { markdownPreview } = (await import(
    new URL('./markdown-preview.ts', import.meta.url).href
  )) as typeof import('./markdown-preview')
  const image = '![Tomb king ](<https://example.org/photo.jpeg>) <!-- nv-width=203 -->'
  for (const item of [
    image,
    '[' + image.split(' <!--')[0] + '](https://example.org) <!-- nv-width=203 -->'
  ]) {
    const source = ['<div align="center">', '', item, '', '</div>', '', image].join('\r\n')
    const images = markdownBlocks(source).filter((block) => block.image)
    assert.deepEqual(
      images.map((block) => !!block.centeredImage),
      [true, false]
    )
    const { html } = markdownPreview(source)
    assert.match(
      html,
      /<div class="vault-mdx-centered">\s*<figure class="vault-mdx-image">.*width="203".*<\/figure>\s*<\/div>/
    )
  }
})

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

test('linked and resized images preserve the source, title and caption across edits', () => {
  for (const url of [
    'https://example.org/photo.png',
    'data:image/png;base64,' + 'aB+/'.repeat(262144)
  ]) {
    const image = {
      url,
      alt: 'Photo [1]',
      title: 'Photo title',
      link: 'https://example.org/a(b)?x=1&y=2',
      width: 360
    }
    const parsed = readMarkdownImage(writeMarkdownImage(image))
    assert.deepEqual(parsed, image)
    const reset = writeMarkdownImage({ ...parsed, link: undefined, width: undefined })
    assert.equal(reset, writeMarkdownImage({ url, alt: image.alt, title: image.title }))
  }
})

test('plain linked images work and unrelated or unsafe links are not image blocks', () => {
  const img = '![Photo](https://example.org/a.png)'
  assert.equal(
    readMarkdownImage('[' + img + '](https://example.org)')?.link,
    'https://example.org/'
  )
  assert.equal(readMarkdownImage(img + ' <!-- nv-width=200 -->')?.width, 200)
  for (const target of [
    'javascript:alert(1)',
    'data:image/png;base64,AAAA',
    'https://user:pass@example.org'
  ]) {
    assert.equal(readMarkdownImage('[' + img + '](<' + target + '>)'), undefined)
  }
  assert.equal(readMarkdownImage('[' + img + ' text](https://example.org)'), undefined)
})
