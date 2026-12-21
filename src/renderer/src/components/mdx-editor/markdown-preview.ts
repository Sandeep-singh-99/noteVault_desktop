import { micromark } from 'micromark'
import { preparePreviewCode } from './code-highlighting'
import { markdownBlocks } from './markdown-blocks'
import { imageUrl } from './markdown-media'
import { tableHtml } from './markdown-table'

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const mdHtml = (markdown: string): string => micromark(markdown, { allowDangerousHtml: true })

const dropTags = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'FORM',
  'BASE',
  'META',
  'LINK',
  'NOSCRIPT',
  'TEMPLATE',
  'SVG',
  'MATH'
])

const allowedTags = new Set([
  'DIV',
  'SPAN',
  'P',
  'BR',
  'HR',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'DEL',
  'INS',
  'MARK',
  'SMALL',
  'SUB',
  'SUP',
  'CODE',
  'PRE',
  'BLOCKQUOTE',
  'Q',
  'CITE',
  'ABBR',
  'KBD',
  'SAMP',
  'VAR',
  'UL',
  'OL',
  'LI',
  'DL',
  'DT',
  'DD',
  'TABLE',
  'THEAD',
  'TBODY',
  'TFOOT',
  'TR',
  'TH',
  'TD',
  'CAPTION',
  'COLGROUP',
  'COL',
  'DETAILS',
  'SUMMARY',
  'FIGURE',
  'FIGCAPTION',
  'IMG',
  'A',
  'ASIDE',
  'SECTION',
  'ARTICLE',
  'HEADER',
  'FOOTER',
  'NAV',
  'MAIN',
  'INPUT'
])

const globalAttrs = new Set([
  'id',
  'class',
  'title',
  'align',
  'dir',
  'lang',
  'role',
  'hidden',
  'open'
])

const tagAttrs: Record<string, Set<string>> = {
  A: new Set(['href', 'target', 'rel']),
  IMG: new Set(['src', 'alt', 'width', 'height', 'loading', 'referrerpolicy']),
  TD: new Set(['colspan', 'rowspan', 'scope']),
  TH: new Set(['colspan', 'rowspan', 'scope']),
  OL: new Set(['start', 'type', 'reversed']),
  INPUT: new Set(['type', 'checked', 'disabled']),
  BLOCKQUOTE: new Set(['cite']),
  Q: new Set(['cite'])
}

function isSafeUrl(value: string, allowDataImage = false): boolean {
  const trimmed = value.trim()
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('/')) return true
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|gif|webp|avif);/i.test(trimmed)) return true
  try {
    const parsed = new URL(trimmed)
    return (
      parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:'
    )
  } catch {
    return false
  }
}

function sanitizeNode(node: Node): void {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.COMMENT_NODE) {
      child.remove()
      continue
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue
    const el = child as HTMLElement
    const tag = el.tagName.toUpperCase()

    if (dropTags.has(tag)) {
      el.remove()
      continue
    }

    if (!allowedTags.has(tag)) {
      sanitizeNode(el)
      el.replaceWith(...Array.from(el.childNodes))
      continue
    }

    if (tag === 'INPUT' && el.getAttribute('type')?.toLowerCase() !== 'checkbox') {
      el.remove()
      continue
    }

    const allowedForTag = tagAttrs[tag]
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name)
        continue
      }
      if (name === 'style') {
        if (/url\s*\(|expression\s*\(|javascript:|@import/i.test(attr.value)) {
          el.removeAttribute(attr.name)
        }
        continue
      }
      if (name.startsWith('aria-') || name.startsWith('data-') || globalAttrs.has(name)) {
        continue
      }
      if (!allowedForTag?.has(name)) {
        el.removeAttribute(attr.name)
        continue
      }
      if (name === 'href' || name === 'cite') {
        if (!isSafeUrl(attr.value, false)) el.removeAttribute(attr.name)
      } else if (name === 'src') {
        if (!isSafeUrl(attr.value, true)) el.removeAttribute(attr.name)
      }
    }

    sanitizeNode(el)
  }
}

function sanitizeHtml(html: string): string {
  if (typeof DOMParser === 'undefined') return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  sanitizeNode(doc.body)
  return doc.body.innerHTML
}

const pastedBadge =
  /\[([^\]\n]+)\]\((https?:\/\/[^\s()<>]+)\)[ \t]*\(\[image\]\((https:\/\/img\.shields\.io\/[^\s()<>]+)\)\)/g

function renderMarkdown(source: string, galleries: Map<string, string>, centered = false): string {
  const blocks = markdownBlocks(source, centered)
  const replacements: { start: number; end: number; html: string }[] = []
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index]
    let end = block.end
    let html = ''
    if (!centered && block.centeredEnd !== undefined) {
      const close = blocks[block.centeredEnd]
      const body = renderMarkdown(source.slice(end, close.start), galleries, true)
      end = close.end
      html = `<div class="vault-mdx-centered">${body}</div>`
      index = block.centeredEnd
    }
    if (centered && block.kind === 'text') {
      const text = source.slice(block.start, end)
      const badges = text.replace(pastedBadge, '[![$1]($3)]($2)')
      if (badges !== text) html = mdHtml(badges)
    }
    if (block.table) html = tableHtml(block.table)
    if (block.image) {
      const url = imageUrl(block.image.url)
      const title = block.image.title ? ` title="${escape(block.image.title)}"` : ''
      if (url) {
        const { width, link, alt } = block.image
        const size = width ? ` width="${width}"` : ''
        const img = `<img src="${escape(url)}" alt="${escape(alt)}"${title}${size} loading="lazy" referrerpolicy="no-referrer">`
        const content = link
          ? `<a href="${escape(link)}" aria-label="${escape(alt || link)}">${img}</a>`
          : img
        html = `<figure class="vault-mdx-image">${content}</figure>`
      } else if (!block.image.url) {
        html = `<p>${escape(block.image.alt || 'Image URL missing')}</p>`
      }
    }
    if (block.imageRow) {
      if (!blocks[index - 1]?.imageRow) html = '<div class="vault-mdx-image-row">' + html
      if (!blocks[index + 1]?.imageRow) html += '</div>'
    }
    if (block.callout) {
      const kind = block.callout.kind
      html = `<aside class="vault-mdx-callout" data-tone="${kind}"><strong>${kind[0] + kind.slice(1).toLowerCase()}</strong>${mdHtml(block.callout.body)}</aside>`
    }
    if (block.kind === 'checklist') {
      const items: string[] = []
      let item = block
      for (;;) {
        const text = mdHtml(source.slice(item.contentStart, item.contentEnd)).replace(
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
    // Keep embedded photos out of both the Markdown parser and the HTML sanitizer.
    // Only the gallery widget receives the original text, never the HTML renderer.
    if (block.language === 'nv-gallery' && block.contentEnd - block.contentStart > 4096) {
      const key = crypto.randomUUID()
      galleries.set(key, source.slice(block.contentStart, block.contentEnd).replace(/\r\n?/g, '\n'))
      html = `<pre><code class="language-nv-gallery">${key}</code></pre>`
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
      if (
        next > start &&
        blocks[next]?.kind === 'code' &&
        !(block.language?.startsWith('nv-') && blocks[next].language?.startsWith('nv-'))
      ) {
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
  if (!replacements.length) return mdHtml(source)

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

  return mdHtml(document).replace(
    new RegExp(`<p>${placeholder}(\\d+)</p>`, 'g'),
    (_match, index: string) => {
      return replacements[Number(index)]?.html ?? ''
    }
  )
}

export function markdownPreview(source: string): ReturnType<typeof preparePreviewCode> {
  const galleries = new Map<string, string>()
  const preview = preparePreviewCode(sanitizeHtml(renderMarkdown(source, galleries)))
  for (const block of preview.codeBlocks) {
    if (block.language === 'nv-gallery') block.value = galleries.get(block.value) ?? block.value
  }
  return preview
}
