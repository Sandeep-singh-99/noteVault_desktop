import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const { formatInline, inlineHtml } = (await import(
  new URL('./markdown-inline.ts', import.meta.url).href
)) as typeof import('./markdown-inline')

describe('inline highlight with nested bold', () => {
  it('renders nested highlight inside bold without corrupting attributes', () => {
    const html = inlineHtml('**<mark>configuration</mark>**')
    assert.equal(
      html,
      '<strong data-mdx-format="strong" data-mdx-open="**" data-mdx-close="**"><mark data-mdx-format="highlight" data-color="yellow" data-mdx-open="&lt;mark&gt;" data-mdx-close="&lt;/mark&gt;">configuration</mark></strong>'
    )
  })

  it('renders colored highlight nested inside bold cleanly', () => {
    const html = inlineHtml('**<mark data-color="green">configuration</mark>**')
    assert.equal(
      html,
      '<strong data-mdx-format="strong" data-mdx-open="**" data-mdx-close="**"><mark data-mdx-format="highlight" data-color="green" data-mdx-open="&lt;mark data-color=&quot;green&quot;&gt;" data-mdx-close="&lt;/mark&gt;">configuration</mark></strong>'
    )
  })

  it('switches highlight color and clears highlight in place', () => {
    const green = formatInline('**<mark>configuration</mark>**', 8, 21, 'highlight', 'green')
    assert.equal(green?.value, '**<mark data-color="green">configuration</mark>**')

    const cleared = formatInline(green!.value, 27, 40, 'highlight', 'clear')
    assert.equal(cleared?.value, '**configuration**')
  })
})
