export type DocxTemplateKey = 'meeting' | 'brief' | 'spec' | 'resume'

export interface DocxStats {
  words: number
  chars: number
  charsNoSpaces: number
  paragraphs: number
  sentences: number
  readingMinutes: number
}

export function computeDocStats(text: string, html: string): DocxStats {
  const trimmed = text.trim()
  const words = trimmed ? trimmed.split(/\s+/).length : 0
  const chars = text.length
  const charsNoSpaces = text.replace(/\s+/g, '').length
  const paragraphs = (html.match(/<(?:p|h[1-6]|li|blockquote)\b/gi) ?? []).length || (trimmed ? 1 : 0)
  const sentences = trimmed ? trimmed.split(/[.!?]+(?:\s|$)/).filter(Boolean).length : 0
  return {
    words,
    chars,
    charsNoSpaces,
    paragraphs,
    sentences,
    readingMinutes: Math.max(1, Math.ceil(words / 200))
  }
}

export function htmlToMarkdown(html: string): string {
  return html
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, '# $1\n\n')
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, '## $1\n\n')
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, '### $1\n\n')
    .replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**')
    .replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**')
    .replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*')
    .replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*')
    .replace(/<s[^>]*>([\s\S]*?)<\/s>/gi, '~~$1~~')
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, '`$1`')
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)')
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_m, inner: string) =>
      inner
        .replace(/<[^>]+>/g, '')
        .split(/\r?\n/)
        .map((l) => `> ${l.trim()}`)
        .join('\n') + '\n\n'
    )
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, '- $1\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function markdownToHtml(md: string): string {
  const esc = (s: string): string =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const inline = (s: string): string =>
    esc(s)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')

  const lines = md.split(/\r?\n/)
  const out: string[] = []
  let inList = false
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) {
      if (inList) {
        out.push('</ul>')
        inList = false
      }
      continue
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (!inList) {
        out.push('<ul>')
        inList = true
      }
      out.push(`<li>${inline(line.slice(2))}</li>`)
      continue
    }
    if (inList) {
      out.push('</ul>')
      inList = false
    }
    if (line.startsWith('### ')) out.push(`<h3>${inline(line.slice(4))}</h3>`)
    else if (line.startsWith('## ')) out.push(`<h2>${inline(line.slice(3))}</h2>`)
    else if (line.startsWith('# ')) out.push(`<h1>${inline(line.slice(2))}</h1>`)
    else if (line.startsWith('> ')) out.push(`<blockquote><p>${inline(line.slice(2))}</p></blockquote>`)
    else out.push(`<p>${inline(line)}</p>`)
  }
  if (inList) out.push('</ul>')
  return out.join('') || '<p></p>'
}

export function getDocxTemplateHtml(key: DocxTemplateKey): string {
  switch (key) {
    case 'meeting':
      return '<h1>Meeting Notes</h1><p><strong>Date:</strong> 2026-12-15 · <strong>Attendees:</strong> </p><h2>Agenda</h2><ul><li>Topic 1</li><li>Topic 2</li></ul><h2>Action Items</h2><ul data-type="taskList"><li data-type="taskItem" data-checked="false"><p>Follow up on deliverables</p></li></ul>'
    case 'brief':
      return '<p data-docx-style="title">Project Brief</p><h2>Overview</h2><p>Summarize the problem, goals, and target users.</p><h2>Scope &amp; Milestones</h2><ul><li>Phase 1: Discovery</li><li>Phase 2: Implementation</li></ul>'
    case 'spec':
      return '<h1>Technical Specification</h1><h2>1. Context</h2><p>Background and constraints.</p><h2>2. Architecture</h2><p>Key components, interfaces, and data flow.</p><h2>3. Risks &amp; Open Questions</h2><ul><li>Open question 1</li></ul>'
    case 'resume':
      return '<p data-docx-style="title">Full Name</p><p>email@example.com · City, Country · github.com/username</p><h2>Experience</h2><p><strong>Role — Company</strong> (2024 – Present)</p><ul><li>Delivered key impact metric</li></ul><h2>Education</h2><p>Degree — University</p>'
  }
}

export function computeLineDiff(
  baseText: string,
  targetText: string
): Array<{ kind: 'same' | 'add' | 'del'; text: string }> {
  const a = baseText.split(/\r?\n/)
  const b = targetText.split(/\r?\n/)
  const out: Array<{ kind: 'same' | 'add' | 'del'; text: string }> = []
  let i = 0
  let j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i] })
      i++
      j++
    } else if (j < b.length && (i >= a.length || a.slice(i, i + 4).indexOf(b[j]) === -1)) {
      out.push({ kind: 'add', text: b[j] })
      j++
    } else if (i < a.length) {
      out.push({ kind: 'del', text: a[i] })
      i++
    }
  }
  return out
}

export type DocxCalloutTone = 'info' | 'warning' | 'tip' | 'note' | 'danger'

export const DOCX_CALLOUT_TONES: ReadonlyArray<{ value: DocxCalloutTone; label: string }> = [
  { value: 'info', label: 'Info' },
  { value: 'note', label: 'Note' },
  { value: 'tip', label: 'Tip' },
  { value: 'warning', label: 'Warning' },
  { value: 'danger', label: 'Danger' }
]

export type DocxMarginPreset = 'normal' | 'narrow' | 'wide' | 'custom'

export const DOCX_MARGIN_PRESETS: Record<
  Exclude<DocxMarginPreset, 'custom'>,
  { top: number; right: number; bottom: number; left: number; label: string }
> = {
  normal: { top: 0.75, right: 0.75, bottom: 0.75, left: 0.75, label: 'Normal (0.75")' },
  narrow: { top: 0.5, right: 0.5, bottom: 0.5, left: 0.5, label: 'Narrow (0.5")' },
  wide: { top: 1, right: 1.5, bottom: 1, left: 1.5, label: 'Wide (1" / 1.5")' }
}

export const DOCX_SYMBOLS: ReadonlyArray<string> = [
  '©', '®', '™', '§', '¶', '•', '—', '…', '→', '←', '↔', '↑', '↓',
  '≤', '≥', '≠', '±', '×', '÷', '°', '∞', '√', 'π', '€', '£', '₹', '¥',
  '✅', '⚠️', '💡', '📌', '📝', '🔥', '🚀', '⭐', '❓', 'ℹ️', '🎯', '📎'
]

export function transformTextCase(
  text: string,
  mode: 'upper' | 'lower' | 'title'
): string {
  if (mode === 'upper') return text.toUpperCase()
  if (mode === 'lower') return text.toLowerCase()
  return text
    .replace(/\b\p{L}/gu, (ch) => ch.toUpperCase())
    .replace(/\B\p{L}+/gu, (rest) => rest.toLowerCase())
}

export function toRoman(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return String(num)
  const table: Array<[number, string]> = [
    [1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'],
    [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'],
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']
  ]
  let n = Math.floor(num)
  let out = ''
  for (const [val, sym] of table) {
    while (n >= val) {
      out += sym
      n -= val
    }
  }
  return out
}

export function slugifyHeading(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .replace(/\s+/g, '-')
      .slice(0, 64) || 'section'
  )
}

export function formatDocxDate(
  kind: 'iso' | 'long' | 'datetime' | 'time',
  now = new Date()
): string {
  if (kind === 'iso') return now.toISOString().slice(0, 10)
  if (kind === 'time') return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  if (kind === 'datetime') {
    return `${now.toISOString().slice(0, 10)} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
  }
  return now.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })
}
