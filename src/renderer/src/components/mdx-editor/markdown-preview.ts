import { micromark } from 'micromark'
import { preparePreviewCode } from './code-highlighting'
import { markdownBlocks } from './markdown-blocks'
import { imageUrl } from './markdown-media'
import { tableHtml } from './markdown-table'

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const centeredStart = /^[ \t]*\\?<div[ \t]+align[ \t]*=[ \t]*(?:"center"|'center')[ \t]*>[ \t]*$/i
const centeredEnd = /^[ \t]*\\?<\/div>[ \t]*$/i
const pastedBadge =
  /\[([^\]\n]+)\]\((https?:\/\/[^\s()<>]+)\)[ \t]*\(\[image\]\((https:\/\/img\.shields\.io\/[^\s()<>]+)\)\)/g

function renderMarkdown(source: string, centered = false): string {
  const blocks = markdownBlocks(source)
  const replacements: { start: number; end: number; html: string }[] = []
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index]
    let end = block.end
    let html = ''
    if (!centered && block.kind === 'text' && centeredStart.test(source.slice(block.start, end))) {
      const close = blocks.findIndex(
        (candidate, next) =>
          next > index &&
          candidate.kind === 'text' &&
          centeredEnd.test(source.slice(candidate.start, candidate.end))
      )
      if (close !== -1) {
        const body = renderMarkdown(source.slice(end, blocks[close].start), true)
        end = blocks[close].end
        html = `<div class="vault-mdx-centered">${body}</div>`
        index = close
      }
    }
    if (centered && block.kind === 'text') {
      const text = source.slice(block.start, end)
      const badges = text.replace(pastedBadge, '[![$1]($3)]($2)')
      if (badges !== text) html = micromark(badges)
    }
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
    if (block.kind === 'code') {
      const start = index + 1
      let next = start
      while (
        blocks[next]?.kind === 'text' &&
        !source.slice(blocks[next].start, blocks[next].end).trim()
      )
        next++
      if (next > start && blocks[next]?.kind === 'code') {
        const blank =
          '<div class="vault-mdx-block vault-preview-code-gap" aria-hidden="true"></div>'
        replacements.push({
          start: blocks[start].start,
          end: blocks[next - 1].end,
          html: blank.repeat(next - start)
        })
        index = next - 1
      }
    }
  }
  if (!replacements.length) return micromark(source)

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

  return micromark(document).replace(
    new RegExp(`<p>${placeholder}(\\d+)</p>`, 'g'),
    (_match, index: string) => {
      return replacements[Number(index)]?.html ?? ''
    }
  )
}

export function markdownPreview(source: string): ReturnType<typeof preparePreviewCode> {
  return preparePreviewCode(renderMarkdown(source))
}
