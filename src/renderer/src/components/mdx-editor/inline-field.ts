export type EditorField = HTMLTextAreaElement | HTMLDivElement

export function isSourceField(field: EditorField): field is HTMLTextAreaElement {
  return field.tagName === 'TEXTAREA'
}

function inspectInline(field: HTMLDivElement): { text: string; positions: Map<Node, number[]> } {
  let text = ''
  const positions = new Map<Node, number[]>()

  function walk(node: Node): void {
    if (node.nodeType === Node.TEXT_NODE) {
      const content = node.textContent ?? ''
      positions.set(
        node,
        Array.from({ length: content.length + 1 }, (_, index) => text.length + index)
      )
      text += content
      return
    }

    const element = node as HTMLElement
    const marks = node.textContent ? element.dataset : undefined
    text += marks?.mdxOpen ?? ''
    const offsets = [text.length]
    for (const child of node.childNodes) {
      walk(child)
      offsets.push(text.length)
    }
    positions.set(node, offsets)
    text += marks?.mdxClose ?? ''
  }

  walk(field)
  return { text, positions }
}

export function readEditorField(field: EditorField): {
  text: string
  start: number
  end: number
  rect?: DOMRect
} {
  if (isSourceField(field)) {
    return { text: field.value, start: field.selectionStart, end: field.selectionEnd }
  }
  const { text, positions } = inspectInline(field)
  const selection = field.ownerDocument.getSelection()
  if (!selection?.rangeCount) return { text, start: text.length, end: text.length }

  const range = selection.getRangeAt(0)
  const start = positions.get(range.startContainer)?.[range.startOffset]
  const end = positions.get(range.endContainer)?.[range.endOffset]
  if (start === undefined || end === undefined)
    return { text, start: text.length, end: text.length }
  return { text, start, end, rect: range.collapsed ? undefined : range.getBoundingClientRect() }
}

export function focusEditorField(field: EditorField, offset: number): void {
  field.focus()
  if (isSourceField(field)) {
    field.setSelectionRange(offset, offset)
    return
  }
  const { positions } = inspectInline(field)
  let best = { node: field as Node, index: 0, distance: Infinity }
  for (const [node, offsets] of positions) {
    offsets.forEach((position, index) => {
      const distance = Math.abs(position - offset)
      if (distance < best.distance) best = { node, index, distance }
    })
  }
  const range = field.ownerDocument.createRange()
  range.setStart(best.node, best.index)
  range.collapse(true)
  const selection = field.ownerDocument.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}
