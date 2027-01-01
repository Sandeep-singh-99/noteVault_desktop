export const slashCommands = [
  { id: 'heading-1', title: 'Heading 1', search: 'h1 title large', prefix: '# ' },
  { id: 'heading-2', title: 'Heading 2', search: 'h2 subtitle medium', prefix: '## ' },
  { id: 'heading-3', title: 'Heading 3', search: 'h3 subtitle small', prefix: '### ' },
  { id: 'bullet-list', title: 'Bulleted list', search: 'bullet unordered list', prefix: '- ' },
  { id: 'number-list', title: 'Numbered list', search: 'number ordered list', prefix: '1. ' },
  { id: 'code-block', title: 'Code block', search: 'code snippet fence', prefix: '```' },
  { id: 'table', title: 'Table', search: 'table grid cells rows', prefix: '|' },
  { id: 'quote', title: 'Quote', search: 'blockquote quote citation', prefix: '> ' },
  { id: 'divider', title: 'Divider', search: 'divider separator horizontal rule', prefix: '---' },
  { id: 'image', title: 'Image', search: 'image photo picture url', prefix: '![]()' },
  {
    id: 'checklist',
    title: 'Checklist',
    search: 'checklist checkbox task to-do',
    prefix: '- [ ] '
  },
  {
    id: 'callout',
    title: 'Callout',
    search: 'callout note tip alert warning',
    prefix: '> [!NOTE]'
  },
  {
    id: 'toggle',
    title: 'Toggle list',
    search: 'toggle collapse details',
    prefix: '/toggle',
    language: 'nv-toggle',
    body: 'Summary\nHidden content'
  },
  {
    id: 'toc',
    title: 'Table of contents',
    search: 'toc outline headings',
    prefix: '/toc',
    language: 'nv-toc',
    body: 'title: Table of contents\nlevels: 1, 2, 3, 4, 5, 6'
  },
  {
    id: 'mermaid',
    title: 'Mermaid diagram',
    search: 'mermaid flowchart graph',
    prefix: '/mermaid',
    language: 'mermaid',
    body: 'flowchart LR\n  A[Start] --> B[Finish]'
  },
  {
    id: 'math',
    title: 'Math equation',
    search: 'math latex formula',
    prefix: '/math',
    language: 'math',
    body: 'E = mc^2'
  },
  {
    id: 'tabs',
    title: 'Tabs',
    search: 'tabs panels',
    prefix: '/tabs',
    language: 'nv-tabs',
    body: 'First tab\nFirst panel\n---\nSecond tab\nSecond panel'
  },
  {
    id: 'note',
    title: 'Link to note',
    search: 'note vault note',
    prefix: '/note',
    language: 'nv-note'
  },
  {
    id: 'excalidraw',
    title: 'Excalidraw embed',
    search: 'excalidraw drawing board',
    prefix: '/excalidraw',
    language: 'nv-excalidraw'
  },
  {
    id: 'file',
    title: 'File attachment',
    search: 'file attach upload',
    prefix: '/file',
    language: 'nv-file'
  },
  {
    id: 'date',
    title: 'Date and time',
    search: 'date today tomorrow time now timestamp calendar',
    prefix: '/date',
    language: 'nv-date'
  },
  {
    id: 'bookmark',
    title: 'Web bookmark',
    search: 'bookmark url website',
    prefix: '/bookmark',
    language: 'nv-bookmark',
    body: ''
  },
  {
    id: 'codegroup',
    title: 'Code group',
    search: 'codegroup code tabs',
    prefix: '/codegroup',
    language: 'nv-codegroup',
    body: 'javascript\nconsole.log("Hello")\n---\npython\nprint("Hello")'
  },
  { id: 'emoji', title: 'Emoji', search: 'smiley symbols reactions', prefix: '/emoji' },
  {
    id: 'highlight',
    title: 'Highlight',
    search: 'mark emphasis color',
    prefix: '/highlight',
    language: 'nv-highlight',
    body: 'yellow\nHighlighted text'
  },
  {
    id: 'steps',
    title: 'Steps',
    search: 'instructions guide process',
    prefix: '/steps',
    language: 'nv-steps',
    body: 'First step\nDescribe the first step.\n---\nNext step\nDescribe the next step.'
  },
  {
    id: 'card',
    title: 'Card',
    search: 'panel content box',
    prefix: '/card',
    language: 'nv-card',
    body: 'Card title\nAdd a description.'
  },
  {
    id: 'badge',
    title: 'Badge',
    search: 'label status tag',
    prefix: '/badge',
    language: 'nv-badge',
    body: 'blue\nIn progress'
  },
  {
    id: 'progress',
    title: 'Progress',
    search: 'percent completion bar',
    prefix: '/progress',
    language: 'nv-progress',
    body: '50\nProgress'
  },
  {
    id: 'timeline',
    title: 'Timeline',
    search: 'events milestones history',
    prefix: '/timeline',
    language: 'nv-timeline',
    body: 'Day 1\nKickoff\nProject started.\n---\nDay 2\nReview\nCheck the results.'
  },
  {
    id: 'terminal',
    title: 'Terminal',
    search: 'console bash commands',
    prefix: '/terminal',
    language: 'nv-terminal',
    body: 'npm run dev'
  },
  {
    id: 'filetree',
    title: 'File tree',
    search: 'filetree directory folder structure',
    prefix: '/filetree',
    language: 'nv-filetree',
    body: 'project/\n  src/\n    index.ts\n  README.md'
  },
  {
    id: 'diff',
    title: 'Diff',
    search: 'changes patch compare',
    prefix: '/diff',
    language: 'nv-diff',
    body: '-const ready = false\n+const ready = true'
  },
  {
    id: 'youtube',
    title: 'YouTube',
    search: 'video embed youtube link',
    prefix: '/youtube',
    language: 'nv-youtube'
  },
  {
    id: 'gallery',
    title: 'Gallery',
    search: 'images photos grid',
    prefix: '/gallery',
    language: 'nv-gallery',
    body: ''
  }
] as const

export type SlashCommand = (typeof slashCommands)[number]

export function widgetTitle(language: string): string | undefined {
  // Existing column blocks remain editable after removing the insertion command.
  if (language === 'nv-columns') return 'Columns'
  return slashCommands.find((c) => 'language' in c && c.language === language)?.title
}

type CommandId = SlashCommand['id']
const categories = {
  'Basic blocks': [
    'heading-1',
    'heading-2',
    'heading-3',
    'bullet-list',
    'number-list',
    'checklist',
    'toggle',
    'quote',
    'divider',
    'callout',
    'date',
    'emoji',
    'highlight'
  ],
  'Advanced blocks': ['table', 'toc', 'tabs', 'steps', 'card', 'badge', 'progress', 'timeline'],
  'Code & math': ['code-block', 'codegroup', 'mermaid', 'math', 'terminal', 'filetree', 'diff'],
  'Media & files': ['image', 'file', 'bookmark', 'youtube', 'gallery'],
  NoteVault: ['note', 'excalidraw']
} satisfies Record<string, CommandId[]>

export interface SlashGroup {
  label: string
  commands: SlashCommand[]
}

export function recentCommands(ids: unknown): CommandId[] {
  if (!Array.isArray(ids)) return []
  const valid = (id: unknown): id is CommandId => slashCommands.some((command) => command.id === id)
  return [...new Set(ids.filter(valid))].slice(0, 4)
}

export function slashGroups(query: string, recent: readonly CommandId[]): SlashGroup[] {
  const remaining = new Map(filterSlashCommands(query).map((command) => [command.id, command]))
  const groups: SlashGroup[] = []
  function add(label: string, ids: readonly CommandId[]): void {
    const commands: SlashCommand[] = []
    for (const id of ids) {
      const command = remaining.get(id)
      if (command) {
        commands.push(command)
        remaining.delete(id)
      }
    }
    if (commands.length) groups.push({ label, commands })
  }
  if (!query) add('Recently used', recent)
  for (const [label, ids] of Object.entries(categories)) add(label, ids)
  return groups
}

export interface SlashQuery {
  start: number
  end: number
  text: string
  indent: string
}

export function getSlashQuery(value: string, start: number, end: number): SlashQuery | null {
  if (start !== end) return null

  const beforeCaret = value.slice(0, start)
  const lineStart = beforeCaret.lastIndexOf('\n') + 1
  const match = /^( {0,3})\/([a-z0-9 -]{0,64})$/i.exec(beforeCaret.slice(lineStart))
  if (!match) return null

  let fence = ''
  for (const line of beforeCaret.slice(0, lineStart).split('\n')) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (!marker) continue
    if (!fence) fence = marker[1]
    else if (marker[1].startsWith(fence) && !marker[2].trim()) fence = ''
  }
  if (fence) return null

  const [, indent, text] = match
  return { start: lineStart + indent.length, end, text: text.trim().toLowerCase(), indent }
}

export function filterSlashCommands(query: string): readonly SlashCommand[] {
  if (!query) return slashCommands
  const exact = slashCommands.find((command) => command.id === query)
  if (exact) return [exact]
  return slashCommands.filter((command) =>
    `${command.title.toLowerCase()} ${command.search}`.includes(query)
  )
}

export function insertSlashCommand(
  value: string,
  query: SlashQuery,
  command: SlashCommand,
  payload?: string
): { value: string; caret: number } {
  const before = value.slice(0, query.start)
  const after = value.slice(query.end)
  if (command.id === 'emoji') {
    if (!payload) return { value, caret: query.end }
    return { value: before + payload + after, caret: before.length + payload.length }
  }
  if ('language' in command) {
    const nl = /\r\n|\n|\r/.exec(value)?.[0] ?? '\n'
    const body = 'body' in command ? command.body : payload
    if (body === undefined) return { value, caret: query.end }
    const start = before + '```' + command.language + nl
    const end = start + body.replace(/\n/g, nl) + nl + '```' + nl + nl
    return {
      value: end + after.replace(/^(?:\r\n|\r|\n)/, ''),
      caret: 'body' in command && body ? start.length : end.length
    }
  }
  if (command.id === 'image' || command.id === 'callout') {
    const newline = /\r\n|\n|\r/.exec(value)?.[0] ?? '\n'
    const lead = before.trimEnd() && !before.endsWith(newline.repeat(2)) ? before + newline : before
    const block = command.id === 'callout' ? command.prefix + newline + '> ' : command.prefix
    return {
      value: lead + block + newline.repeat(2) + after.replace(/^\r\n|^\n|^\r/, ''),
      caret: lead.length
    }
  }
  if (command.id === 'table' || command.id === 'divider') {
    const lead = before.trimEnd() ? `${before}\n` : before
    const block = command.id === 'table' ? '| Column 1 | Column 2 |\n| --- | --- |\n|  |  |' : '---'
    const next = lead + block + '\n\n' + after.replace(/^\r?\n/, '')
    return {
      value: next,
      caret: command.id === 'table' ? lead.length : lead.length + block.length + 2
    }
  }
  if (command.id === 'code-block') {
    const opening = `${command.prefix}\n${query.indent}`
    const closing = `\n${query.indent}${command.prefix}`
    const separator = after && !after.startsWith('\n') ? '\n' : ''
    return {
      value: before + opening + closing + separator + after,
      caret: before.length + opening.length
    }
  }
  const prefix = before + command.prefix
  return { value: prefix + after, caret: prefix.length }
}
