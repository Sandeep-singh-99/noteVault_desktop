export const VOID_HTML_TAGS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr'
])

export const HTML_TAGS = [
  'div',
  'span',
  'p',
  'a',
  'button',
  'input',
  'label',
  'form',
  'img',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'section',
  'article',
  'header',
  'footer',
  'nav',
  'main',
  'aside',
  'code',
  'pre',
  'blockquote',
  'strong',
  'em',
  'br',
  'hr',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'details',
  'summary',
  'figure',
  'figcaption'
] as const

export interface HtmlTagQuery {
  start: number
  end: number
  query: string
}

export function getHtmlTagQuery(textBeforeCaret: string): HtmlTagQuery | null {
  const match = /<([a-z][a-z0-9-]*)?$/i.exec(textBeforeCaret)
  if (!match) return null
  return {
    start: textBeforeCaret.length - match[0].length,
    end: textBeforeCaret.length,
    query: (match[1] ?? '').toLowerCase()
  }
}

export function filterHtmlTags(query: string): string[] {
  if (!query) return HTML_TAGS.slice(0, 8)
  const prefix = HTML_TAGS.filter((tag) => tag.startsWith(query))
  const contains = HTML_TAGS.filter((tag) => !tag.startsWith(query) && tag.includes(query))
  return [...prefix, ...contains].slice(0, 8)
}

export function completeHtmlTag(tag: string): { text: string; caretOffset: number } {
  if (VOID_HTML_TAGS.has(tag.toLowerCase())) {
    return { text: `<${tag} />`, caretOffset: tag.length + 4 }
  }
  return { text: `<${tag}></${tag}>`, caretOffset: tag.length + 2 }
}

export function findAutoCloseTag(textBeforeCaret: string): string | null {
  const match = /<([a-z][a-z0-9-]*)([^>]*)$/i.exec(textBeforeCaret)
  if (!match) return null
  const [, tag, attrs] = match
  if (attrs.trimEnd().endsWith('/') || VOID_HTML_TAGS.has(tag.toLowerCase())) return null
  return `</${tag}>`
}
