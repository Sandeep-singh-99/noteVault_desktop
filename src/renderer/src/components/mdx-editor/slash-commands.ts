export const slashCommands = [
  { id: 'heading-1', title: 'Heading 1', search: 'h1 title large', prefix: '# ' },
  { id: 'heading-2', title: 'Heading 2', search: 'h2 subtitle medium', prefix: '## ' },
  { id: 'heading-3', title: 'Heading 3', search: 'h3 subtitle small', prefix: '### ' },
  { id: 'bullet-list', title: 'Bulleted list', search: 'bullet unordered list', prefix: '- ' },
  { id: 'number-list', title: 'Numbered list', search: 'number ordered list', prefix: '1. ' },
  { id: 'code-block', title: 'Code block', search: 'code snippet fence', prefix: '```' },
  { id: 'table', title: 'Table', search: 'table grid cells rows columns', prefix: '|' },
  { id: 'quote', title: 'Quote', search: 'blockquote quote citation', prefix: '> ' },
  { id: 'divider', title: 'Divider', search: 'divider separator horizontal rule', prefix: '---' },
  { id: 'image', title: 'Image', search: 'image photo picture url', prefix: '![]()' },
  {
    id: 'checklist',
    title: 'Checklist',
    search: 'checklist checkbox task to-do',
    prefix: '- [ ] '
  },
  { id: 'callout', title: 'Callout', search: 'callout note tip alert warning', prefix: '> [!NOTE]' }
] as const

export type SlashCommand = (typeof slashCommands)[number]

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
  return slashCommands.filter((command) =>
    `${command.title.toLowerCase()} ${command.search}`.includes(query)
  )
}

export function insertSlashCommand(
  value: string,
  query: SlashQuery,
  command: SlashCommand
): { value: string; caret: number } {
  const before = value.slice(0, query.start)
  const after = value.slice(query.end)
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
