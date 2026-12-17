import hljs from 'highlight.js/lib/common'

const languageNames: Record<string, string> = {
  html: 'HTML',
  xml: 'XML',
  ini: 'INI',
  toml: 'TOML',
  php: 'PHP',
  'python-repl': 'Python REPL',
  mdx: 'MDX',
  mermaid: 'Mermaid'
}
export const codeLanguages = [...new Set([...hljs.listLanguages(), ...Object.keys(languageNames)])]
  .map((id) => ({ id, name: languageNames[id] ?? hljs.getLanguage(id)?.name ?? id }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))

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

export interface PreviewCodeBlock {
  value: string
  language?: string
}

export function preparePreviewCode(html: string): { html: string; codeBlocks: PreviewCodeBlock[] } {
  const codeBlocks: PreviewCodeBlock[] = []
  // Micromark escapes code text before rendering it. Decode only those entities before tokenizing.
  const decode = (text: string): string =>
    text.replace(/&(amp|lt|gt|quot);/g, (_match, name: string) => entities[name])
  const markup = html.replace(
    /(<pre><code(?: class="language-([^"\s]+)")?>)([\s\S]*?)(<\/code><\/pre>)/g,
    (
      _original,
      open: string,
      encodedLanguage: string | undefined,
      encoded: string,
      close: string
    ) => {
      const code = encoded.replace(/\r\n?/g, '\n').replace(/\n$/, '')
      const value = decode(code)
      const language = encodedLanguage ? decode(encodedLanguage) : undefined
      const slot = codeBlocks.push({ value, language }) - 1
      if (language === 'nv-file'||language==='nv-gallery')
        return `<div class="vault-preview-code-slot" data-vault-code-slot="${slot}"></div>`
      const highlighted = highlightCode(value, language) ?? code
      return `<div class="vault-preview-code-slot" data-vault-code-slot="${slot}">${open}${highlighted}${close}</div>`
    }
  )
  return { html: markup, codeBlocks }
}
