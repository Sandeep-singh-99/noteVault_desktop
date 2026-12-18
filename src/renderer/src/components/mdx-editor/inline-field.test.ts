import assert from 'node:assert/strict'
import { test } from 'node:test'

const { readEditorField, focusEditorField } = (await import(
  new URL('./inline-field.ts', import.meta.url).href
)) as typeof import('./inline-field')

test('the caret after inline code maps past the invisible stop without saving it', (t) => {
  if (typeof Node === 'undefined') {
    Reflect.set(globalThis, 'Node', { TEXT_NODE: 3 })
    t.after(() => {
      Reflect.deleteProperty(globalThis, 'Node')
    })
  }
  const code = {
    textContent: 'x',
    dataset: { mdxOpen: '`', mdxClose: '`' },
    childNodes: [{ nodeType: 3, textContent: 'x' }]
  }
  const stop = {
    nodeType: 3,
    textContent: '\u200b',
    parentElement: { hasAttribute: (name: string) => name === 'data-mdx-caret' }
  }
  const range = {
    collapsed: true,
    startContainer: stop,
    endContainer: stop,
    startOffset: 0,
    endOffset: 0,
    setStart(node: unknown, index: number) {
      assert.equal(node, stop)
      this.startOffset = this.endOffset = index
    },
    collapse() {}
  }
  const field = {
    focus() {},
    childNodes: [code, stop],
    ownerDocument: {
      createRange: () => range,
      getSelection: () => ({
        rangeCount: 1,
        getRangeAt: () => range,
        removeAllRanges() {},
        addRange() {}
      })
    }
  } as unknown as HTMLDivElement
  focusEditorField(field, 3)
  assert.equal(range.startOffset, 1)
  stop.textContent += ' next'
  range.setStart(stop, stop.textContent.length)
  const { text, start } = readEditorField(field)
  assert.equal(text, '`x` next')
  assert.equal(start, text.length)
})
