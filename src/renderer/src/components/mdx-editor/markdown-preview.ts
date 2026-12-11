import { micromark } from 'micromark'
import { highlightPreviewCode } from './code-highlighting'
import { markdownBlocks } from './markdown-blocks'
import { imageUrl } from './markdown-media'
import { tableHtml } from './markdown-table'

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function markdownPreview(source: string): string {
  const blocks = markdownBlocks(source)
  const replacements: { start: number; end: number; html: string }[] = []
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index]
    let end = block.end
    let html = ''
    if (block.table) html = tableHtml(block.table)
    if (block.image) {
      const url = imageUrl(block.image.url)
      const title = block.image.title ? ` title="${escape(block.image.title)}"` : ''
      if (url) {
        html = `<figure class="vault-mdx-image"><img src="${escape(url)}" alt="${escape(block.image.alt)}"${title} loading="lazy" referrerpolicy="no-referrer"></figure>`
      } else if (!block.image.url) {
        html = `<p>${escape(block.image.alt || 'Image URL missing')}</p>`
      }
    }
    if (block.callout) {
      const kind = block.callout.kind
      html = `<aside class="vault-mdx-callout" data-tone="${kind}"><strong>${kind[0] + kind.slice(1).toLowerCase()}</strong>${micromark(block.callout.body)}</aside>`
    }
    if (block.kind === 'checklist') {
      const items: string[] = []
      let item = block
      for (;;) {
        const text = micromark(source.slice(item.contentStart, item.contentEnd)).replace(
          /^<p>([\s\S]*)<\/p>$/,
          '$1'
        )
        items.push(
          `<li><input type="checkbox" disabled${item.checked ? ' checked' : ''} aria-label="Task"> <span>${text}</span></li>`
        )
        end = item.end
        const next = blocks[index + 1]
        if (next?.kind !== 'checklist') break
        item = next
        index++
      }
      html = `<ul class="vault-mdx-checklist">${items.join('')}</ul>`
    }
    if (html) replacements.push({ start: block.start, end, html })
  }
  if (!replacements.length) return highlightPreviewCode(micromark(source))

  let placeholder = 'NoteVaultBlock'
  while (source.includes(placeholder)) placeholder += 'X'
  let cursor = 0
  const document =
    replacements
      .map((block, index) => {
        const before = source.slice(cursor, block.start)
        cursor = block.end
        return `${before}\n\n${placeholder}${index}\n\n`
      })
      .join('') + source.slice(cursor)

  const html = micromark(document).replace(
    new RegExp(`<p>${placeholder}(\\d+)</p>`, 'g'),
    (_match, index: string) => {
      return replacements[Number(index)]?.html ?? ''
    }
  )
  return highlightPreviewCode(html)
}
