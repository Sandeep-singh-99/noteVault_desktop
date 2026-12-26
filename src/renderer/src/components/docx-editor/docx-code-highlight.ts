import hljs from 'highlight.js'
import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node as ProseMirrorNode } from '@tiptap/pm/model'

export interface CodeHighlightSpan {
  from: number
  to: number
  className: string
}

const DISPLAY_NAMES: Record<string, string> = {
  html: 'HTML',
  xml: 'XML',
  css: 'CSS',
  scss: 'SCSS',
  less: 'LESS',
  json: 'JSON',
  yaml: 'YAML',
  toml: 'TOML',
  ini: 'INI',
  sql: 'SQL',
  php: 'PHP',
  cpp: 'C++',
  csharp: 'C#',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  python: 'Python',
  'python-repl': 'Python REPL',
  bash: 'Bash',
  shell: 'Shell',
  powershell: 'PowerShell',
  graphql: 'GraphQL',
  wasm: 'WebAssembly'
}

export const docxCodeLanguages: Array<{ id: string; name: string }> = hljs
  .listLanguages()
  .map((id) => ({
    id,
    name: DISPLAY_NAMES[id] ?? hljs.getLanguage(id)?.name ?? id
  }))
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))

export function codeLanguageLabel(language?: string | null): string {
  const norm = language?.trim().toLowerCase()
  if (!norm) return 'Auto'
  if (norm === 'plaintext' || norm === 'text' || norm === 'txt') return 'Plain text'
  const canonical = hljs.getLanguage(norm)?.name
  return DISPLAY_NAMES[norm] ?? canonical ?? norm
}

function decodeHtmlEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#x([0-9a-fA-F]+)|#(\d+));/g, (_m, ent: string, hex?: string, dec?: string) => {
    if (ent === 'amp') return '&'
    if (ent === 'lt') return '<'
    if (ent === 'gt') return '>'
    if (ent === 'quot') return '"'
    if (hex) return String.fromCodePoint(parseInt(hex, 16))
    if (dec) return String.fromCodePoint(parseInt(dec, 10))
    return _m
  })
}

const SPAN_TAG_RE = /<span class="([^"]+)">|<\/span>/g

export function highlightTokens(code: string, language?: string | null): CodeHighlightSpan[] {
  if (!code) return []
  const norm = language?.trim().toLowerCase()
  if (norm === 'plaintext' || norm === 'text' || norm === 'txt') return []

  let html = ''
  if (norm && hljs.getLanguage(norm)) {
    html = hljs.highlight(code, { language: norm, ignoreIllegals: true }).value
  } else if (code.trim()) {
    html = hljs.highlightAuto(code).value
  } else {
    return []
  }

  const spans: CodeHighlightSpan[] = []
  const stack: Array<{ className: string; start: number }> = []
  let offset = 0
  let lastIndex = 0
  SPAN_TAG_RE.lastIndex = 0

  let match: RegExpExecArray | null
  while ((match = SPAN_TAG_RE.exec(html)) !== null) {
    if (match.index > lastIndex) {
      offset += decodeHtmlEntities(html.slice(lastIndex, match.index)).length
    }
    if (match[1] !== undefined) {
      stack.push({ className: match[1], start: offset })
    } else {
      const open = stack.pop()
      if (open && offset > open.start) {
        spans.push({ from: open.start, to: offset, className: open.className })
      }
    }
    lastIndex = SPAN_TAG_RE.lastIndex
  }

  return spans
}

const codeHighlightKey = new PluginKey<DecorationSet>('docxCodeHighlight')

function buildCodeDecorations(doc: ProseMirrorNode): DecorationSet {
  const decorations: Decoration[] = []
  doc.descendants((node, pos) => {
    if (node.type.name !== 'codeBlock') return
    const language = typeof node.attrs.language === 'string' ? node.attrs.language : null
    const base = pos + 1
    for (const span of highlightTokens(node.textContent, language)) {
      decorations.push(Decoration.inline(base + span.from, base + span.to, { class: span.className }))
    }
    return false
  })
  return DecorationSet.create(doc, decorations)
}

export const DocxCodeHighlight = Extension.create({
  name: 'docxCodeHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: codeHighlightKey,
        state: {
          init: (_config, state) => buildCodeDecorations(state.doc),
          apply: (tr, oldSet) => (tr.docChanged ? buildCodeDecorations(tr.doc) : oldSet)
        },
        props: {
          decorations(state) {
            return codeHighlightKey.getState(state)
          }
        }
      })
    ]
  }
})
