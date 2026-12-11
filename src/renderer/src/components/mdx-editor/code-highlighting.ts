import hljs from 'highlight.js/lib/common'

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"' }

export function highlightCode(code: string, language?: string): string | null {
  const name = language?.trim().toLowerCase()
  const grammar = name === 'mdx' ? 'markdown' : name
  if (
    !code ||
    !grammar ||
    ['plaintext', 'text', 'txt'].includes(grammar) ||
    !hljs.getLanguage(grammar)
  ) {
    return null
  }
  return hljs.highlight(code, { language: grammar, ignoreIllegals: true }).value
}

export function highlightPreviewCode(html: string): string {
  // Micromark escapes code text before rendering it. Decode only those entities before tokenizing.
  return html.replace(
    /(<pre><code class="language-([^"\s]+)">)([\s\S]*?)(<\/code><\/pre>)/g,
    (original, open: string, language: string, encoded: string, close: string) => {
      const code = encoded.replace(/&(amp|lt|gt|quot);/g, (_match, name: string) => entities[name])
      const highlighted = highlightCode(code, language)
      return highlighted === null ? original : `${open}${highlighted}${close}`
    }
  )
}
