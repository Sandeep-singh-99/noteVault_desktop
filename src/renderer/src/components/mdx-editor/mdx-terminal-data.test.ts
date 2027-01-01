import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
const { tokenizeTerminalLine } = (await import(
  new URL('./mdx-terminal-data.ts', import.meta.url).href
)) as typeof import('./mdx-terminal-data')

describe('tokenizeTerminalLine', () => {
  it('highlights comments as a single comment token', () => {
    assert.deepEqual(tokenizeTerminalLine('# install dependencies'), [
      { kind: 'comment', text: '# install dependencies' }
    ])
  })

  it('highlights commands, flags, strings, variables, operators, and numbers', () => {
    const tokens = tokenizeTerminalLine('git commit -m "init" && node --port 3000 $HOME # done')
    const meaningful = tokens.filter((t) => t.kind !== 'text')
    assert.deepEqual(meaningful, [
      { kind: 'cmd', text: 'git' },
      { kind: 'flag', text: '-m' },
      { kind: 'string', text: '"init"' },
      { kind: 'operator', text: '&&' },
      { kind: 'cmd', text: 'node' },
      { kind: 'flag', text: '--port' },
      { kind: 'number', text: '3000' },
      { kind: 'var', text: '$HOME' },
      { kind: 'comment', text: '# done' }
    ])
  })
})
