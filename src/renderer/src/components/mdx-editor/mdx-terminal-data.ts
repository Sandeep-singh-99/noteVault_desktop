export type TerminalTokenKind =
  | 'comment'
  | 'cmd'
  | 'flag'
  | 'string'
  | 'var'
  | 'operator'
  | 'number'
  | 'text'

export interface TerminalToken {
  kind: TerminalTokenKind
  text: string
}

const TOKEN_PATTERN =
  /(\s+|&&|\|\||>>|[|><;]|"(?:\\.|[^"\\])*"|'[^']*'|\$\{[^}]+\}|\$[A-Za-z_]\w*)/g

export function tokenizeTerminalLine(line: string): TerminalToken[] {
  if (!line) return [{ kind: 'text', text: ' ' }]
  const trimmed = line.trimStart()
  if (trimmed.startsWith('#')) {
    return [{ kind: 'comment', text: line }]
  }

  const tokens: TerminalToken[] = []
  let expectCommand = true
  let cursor = 0

  while (cursor < line.length) {
    const rest = line.slice(cursor)

    // Inline comment preceded by whitespace
    if (cursor > 0 && /\s/.test(line[cursor - 1]) && rest.startsWith('#')) {
      tokens.push({ kind: 'comment', text: rest })
      break
    }

    TOKEN_PATTERN.lastIndex = cursor
    const match = TOKEN_PATTERN.exec(line)

    if (match && match.index === cursor) {
      const part = match[0]
      if (/^\s+$/.test(part)) {
        tokens.push({ kind: 'text', text: part })
      } else if (/^(&&|\|\||>>|[|><;])$/.test(part)) {
        tokens.push({ kind: 'operator', text: part })
        expectCommand = part !== '>' && part !== '>>' && part !== '<'
      } else if (part.startsWith('"') || part.startsWith("'")) {
        tokens.push({ kind: 'string', text: part })
        expectCommand = false
      } else if (part.startsWith('$')) {
        tokens.push({ kind: 'var', text: part })
        expectCommand = false
      }
      cursor += part.length
      continue
    }

    const nextSpecial = match ? match.index : line.length
    const word = line.slice(cursor, nextSpecial)
    if (word.startsWith('-') && word.length > 1) {
      tokens.push({ kind: 'flag', text: word })
      expectCommand = false
    } else if (/^\d+(\.\d+)?$/.test(word)) {
      tokens.push({ kind: 'number', text: word })
      expectCommand = false
    } else if (expectCommand) {
      tokens.push({ kind: 'cmd', text: word })
      expectCommand = false
    } else {
      tokens.push({ kind: 'text', text: word })
    }
    cursor = nextSpecial
  }

  return tokens
}
