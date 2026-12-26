import { useRef, useState, type JSX } from 'react'
import { Extension, Mark, Node, mergeAttributes } from '@tiptap/core'
import CodeBlock from '@tiptap/extension-code-block'
import Image from '@tiptap/extension-image'
import { Table } from '@tiptap/extension-table'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { codeLanguageLabel } from './docx-code-highlight'
import type { DocxCalloutTone } from './docx-helpers'

export const DocxIndent = Extension.create({
  name: 'docxIndent',
  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (el) => {
              const attr = Number(el.getAttribute('data-indent'))
              if (Number.isFinite(attr) && attr > 0) return Math.min(8, Math.floor(attr))
              const ml = parseFloat(el.style.marginLeft || '')
              return Number.isFinite(ml) && ml > 0 ? Math.min(8, Math.round(ml / 32)) : 0
            },
            renderHTML: (attrs) =>
              attrs.indent > 0
                ? { 'data-indent': String(attrs.indent), style: `margin-left: ${attrs.indent * 32}px` }
                : {}
          }
        }
      }
    ]
  },
  addKeyboardShortcuts() {
    return {
      Tab: ({ editor }) => {
        const { state } = editor
        const { $from, from, to, empty } = state.selection
        if ($from.parent.type.name === 'codeBlock') {
          if (empty) return editor.commands.insertContent('    ')
          const text = state.doc.textBetween(from, to, '\n', '\n')
          const indented = text
            .split('\n')
            .map((line) => `    ${line}`)
            .join('\n')
          editor.view.dispatch(state.tr.insertText(indented, from, to))
          return true
        }
        if (editor.isActive('listItem')) {
          return editor.commands.sinkListItem('listItem')
        }
        if (editor.isActive('taskItem')) {
          return editor.commands.sinkListItem('taskItem')
        }
        const typeName = $from.parent.type.name
        if (typeName === 'paragraph' || typeName === 'heading') {
          const current = Number($from.parent.attrs.indent) || 0
          return editor.commands.updateAttributes(typeName, { indent: Math.min(8, current + 1) })
        }
        return false
      },
      'Shift-Tab': ({ editor }) => {
        const { state } = editor
        const { $from, from, to, empty } = state.selection
        if ($from.parent.type.name === 'codeBlock') {
          const blockStart = $from.start()
          const targetFrom = empty ? blockStart + state.doc.textBetween(blockStart, from).lastIndexOf('\n') + 1 : from
          const text = state.doc.textBetween(targetFrom, to, '\n', '\n')
          const outdented = text
            .split('\n')
            .map((line) => line.replace(/^ {1,4}|\t/, ''))
            .join('\n')
          if (outdented !== text) {
            editor.view.dispatch(state.tr.insertText(outdented, targetFrom, to))
          }
          return true
        }
        if (editor.isActive('listItem')) {
          return editor.commands.liftListItem('listItem')
        }
        if (editor.isActive('taskItem')) {
          return editor.commands.liftListItem('taskItem')
        }
        const typeName = $from.parent.type.name
        if (typeName === 'paragraph' || typeName === 'heading') {
          const current = Number($from.parent.attrs.indent) || 0
          if (current > 0) {
            return editor.commands.updateAttributes(typeName, { indent: current - 1 })
          }
        }
        return false
      }
    }
  }
})

function CodeBlockNodeView({ node }: NodeViewProps): JSX.Element {
  const [copied, setCopied] = useState(false)
  const language = typeof node.attrs.language === 'string' ? node.attrs.language : null
  const label = codeLanguageLabel(language)

  function handleCopy(): void {
    void navigator.clipboard.writeText(node.textContent || '')
    setCopied(true)
    toast.success('Copied code block')
    window.setTimeout(() => setCopied(false), 1500)
  }

  return (
    <NodeViewWrapper as="div" className="vault-docx-code-wrap" data-language={language || undefined}>
      <div className="vault-docx-code-toolbar" contentEditable={false}>
        <span className="vault-docx-code-lang">{label}</span>
        <button
          type="button"
          className="vault-docx-code-copy"
          aria-label="Copy code block"
          onClick={handleCopy}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="vault-docx-code-pre">
        <NodeViewContent
          as={'code' as 'div'}
          className={language ? `language-${language}` : undefined}
        />
      </pre>
    </NodeViewWrapper>
  )
}

export const DocxCodeBlock = CodeBlock.extend({
  addNodeView: () => ReactNodeViewRenderer(CodeBlockNodeView)
})

function ResizableImageNodeView({
  node,
  selected,
  editor,
  updateAttributes
}: NodeViewProps): JSX.Element {
  const imgRef = useRef<HTMLImageElement>(null)
  const align = (node.attrs.align as string) || 'left'
  const caption = (node.attrs.caption as string) || ''
  const width = (node.attrs.width as string) || undefined

  function startResize(e: React.PointerEvent<HTMLDivElement>): void {
    if (!editor.isEditable || !imgRef.current) return
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    const startWidth = imgRef.current.getBoundingClientRect().width
    const handle = e.currentTarget
    handle.setPointerCapture(e.pointerId)

    const onMove = (ev: PointerEvent): void => {
      const next = Math.max(60, Math.min(720, Math.round(startWidth + (ev.clientX - startX))))
      updateAttributes({ width: `${next}px`, imageWidth: next })
    }
    const onUp = (ev: PointerEvent): void => {
      handle.releasePointerCapture(ev.pointerId)
      handle.removeEventListener('pointermove', onMove)
      handle.removeEventListener('pointerup', onUp)
    }
    handle.addEventListener('pointermove', onMove)
    handle.addEventListener('pointerup', onUp)
  }

  const alignClass =
    align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto mr-0' : 'mr-auto ml-0'

  return (
    <NodeViewWrapper
      as="figure"
      className={`vault-docx-figure my-3 ${alignClass}`}
      style={{ width: width || 'fit-content', maxWidth: '100%' }}
      data-align={align}
    >
      <div className={`relative inline-block max-w-full ${selected ? 'ring-2 ring-ring rounded' : ''}`}>
        <img
          ref={imgRef}
          src={node.attrs.src as string}
          alt={(node.attrs.alt as string) || caption || ''}
          className="block h-auto max-w-full rounded"
          style={{ width: width ? '100%' : undefined, margin: 0 }}
          draggable={false}
        />
        {editor.isEditable && selected && (
          <div
            role="presentation"
            className="vault-docx-img-handle"
            title="Drag to resize"
            onPointerDown={startResize}
          />
        )}
      </div>
      {(caption || (editor.isEditable && selected)) && (
        <input
          type="text"
          contentEditable={false}
          readOnly={!editor.isEditable}
          value={caption}
          placeholder="Add image caption…"
          onChange={(e) => updateAttributes({ caption: e.target.value })}
          onKeyDown={(e) => e.stopPropagation()}
          className="mt-1 block w-full bg-transparent text-center text-xs italic text-muted-foreground outline-none placeholder:text-muted-foreground/60"
        />
      )}
    </NodeViewWrapper>
  )
}

export const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el) => {
          const width = el.getAttribute('width')
          return el.style.width || (width && /^\d+(?:\.\d+)?$/.test(width) ? `${width}px` : width)
        },
        renderHTML: (attrs) => (attrs.width ? { style: `width: ${attrs.width}` } : {})
      },
      imageWidth: {
        default: null,
        parseHTML: (el) => Number(el.getAttribute('data-image-width')) || null,
        renderHTML: (attrs) => (attrs.imageWidth ? { 'data-image-width': attrs.imageWidth } : {})
      },
      imageHeight: {
        default: null,
        parseHTML: (el) => Number(el.getAttribute('data-image-height')) || null,
        renderHTML: (attrs) => (attrs.imageHeight ? { 'data-image-height': attrs.imageHeight } : {})
      },
      caption: {
        default: '',
        parseHTML: (el) => el.getAttribute('data-caption') || '',
        renderHTML: (attrs) => (attrs.caption ? { 'data-caption': attrs.caption } : {})
      },
      align: {
        default: 'left',
        parseHTML: (el) =>
          el.getAttribute('data-align') ||
          (el.style.marginLeft === 'auto' && el.style.marginRight === 'auto'
            ? 'center'
            : el.style.marginLeft === 'auto'
              ? 'right'
              : 'left'),
        renderHTML: (attrs) => {
          const align = attrs.align || 'left'
          const margin =
            align === 'center'
              ? 'display: block; margin-left: auto; margin-right: auto;'
              : align === 'right'
                ? 'display: block; margin-left: auto; margin-right: 0;'
                : 'display: block; margin-left: 0; margin-right: auto;'
          return { 'data-align': align, style: margin }
        }
      }
    }
  },
  addNodeView: () => ReactNodeViewRenderer(ResizableImageNodeView)
})

export const DocxCallout = Node.create({
  name: 'docxCallout',
  group: 'block',
  content: 'block+',
  addAttributes: () => ({
    tone: {
      default: 'info' as DocxCalloutTone,
      parseHTML: (el) => (el.getAttribute('data-docx-callout') as DocxCalloutTone) || 'info'
    }
  }),
  parseHTML: () => [{ tag: 'div[data-docx-callout]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    {
      'data-docx-callout': HTMLAttributes.tone || 'info',
      class: 'vault-docx-callout'
    },
    0
  ]
})

export const StyledTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      tableStyle: {
        default: 'bordered',
        parseHTML: (el) => el.getAttribute('data-table-style') || 'bordered',
        renderHTML: (attrs) => ({ 'data-table-style': attrs.tableStyle || 'bordered' })
      }
    }
  }
})

export const StyledTableCell = TableCell.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: (el) => el.style.backgroundColor || null,
        renderHTML: (attrs) =>
          attrs.backgroundColor ? { style: `background-color: ${attrs.backgroundColor}` } : {}
      },
      textAlign: {
        default: null,
        parseHTML: (el) => el.style.textAlign || null,
        renderHTML: (attrs) =>
          attrs.textAlign ? { style: `text-align: ${attrs.textAlign}` } : {}
      }
    }
  }
})

export const StyledTableHeader = TableHeader.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      backgroundColor: {
        default: null,
        parseHTML: (el) => el.style.backgroundColor || null,
        renderHTML: (attrs) =>
          attrs.backgroundColor ? { style: `background-color: ${attrs.backgroundColor}` } : {}
      },
      textAlign: {
        default: null,
        parseHTML: (el) => el.style.textAlign || null,
        renderHTML: (attrs) =>
          attrs.textAlign ? { style: `text-align: ${attrs.textAlign}` } : {}
      }
    }
  }
})

export const DocxInsertion = Mark.create({
  name: 'docxInsertion',
  addAttributes: () => ({
    changeId: {
      default: null,
      parseHTML: (el) => el.getAttribute('data-change-id'),
      renderHTML: (attrs) => (attrs.changeId ? { 'data-change-id': attrs.changeId } : {})
    },
    author: {
      default: 'You',
      parseHTML: (el) => el.getAttribute('data-author') || 'You',
      renderHTML: (attrs) => ({ 'data-author': attrs.author || 'You' })
    },
    timestamp: {
      default: null,
      parseHTML: (el) => el.getAttribute('data-timestamp'),
      renderHTML: (attrs) => (attrs.timestamp ? { 'data-timestamp': attrs.timestamp } : {})
    }
  }),
  parseHTML: () => [{ tag: 'ins[data-track-change="true"]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'ins',
    mergeAttributes(HTMLAttributes, {
      'data-track-change': 'true',
      class: 'bg-emerald-500/20 underline decoration-emerald-600'
    }),
    0
  ]
})

export const DocxDeletion = Mark.create({
  name: 'docxDeletion',
  addAttributes: () => ({
    changeId: {
      default: null,
      parseHTML: (el) => el.getAttribute('data-change-id'),
      renderHTML: (attrs) => (attrs.changeId ? { 'data-change-id': attrs.changeId } : {})
    },
    author: {
      default: 'You',
      parseHTML: (el) => el.getAttribute('data-author') || 'You',
      renderHTML: (attrs) => ({ 'data-author': attrs.author || 'You' })
    },
    timestamp: {
      default: null,
      parseHTML: (el) => el.getAttribute('data-timestamp'),
      renderHTML: (attrs) => (attrs.timestamp ? { 'data-timestamp': attrs.timestamp } : {})
    }
  }),
  parseHTML: () => [{ tag: 'del[data-track-change="true"]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'del',
    mergeAttributes(HTMLAttributes, {
      'data-track-change': 'true',
      class: 'bg-rose-500/20 line-through text-rose-700'
    }),
    0
  ]
})

export const DocxFootnoteRef = Node.create({
  name: 'docxFootnoteRef',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({
    id: { default: '' },
    num: { default: 1 }
  }),
  parseHTML: () => [
    {
      tag: 'sup[data-docx-footnote]',
      getAttrs: (el) => ({
        id: (el as HTMLElement).getAttribute('data-docx-footnote') || '',
        num: Number((el as HTMLElement).getAttribute('data-footnote-num')) || 1
      })
    }
  ],
  renderHTML: ({ node }) => [
    'sup',
    {
      'data-docx-footnote': node.attrs.id,
      'data-footnote-num': String(node.attrs.num || 1),
      class: 'vault-docx-footnote-ref',
      title: `Jump to footnote ${node.attrs.num || 1}`
    },
    `[${node.attrs.num || 1}]`
  ]
})

export const DocxFootnoteDef = Node.create({
  name: 'docxFootnoteDef',
  group: 'block',
  content: 'inline*',
  addAttributes: () => ({
    id: { default: '' },
    num: { default: 1 }
  }),
  parseHTML: () => [
    {
      tag: 'div[data-docx-footnote-def]',
      getAttrs: (el) => ({
        id: (el as HTMLElement).getAttribute('data-docx-footnote-def') || '',
        num: Number((el as HTMLElement).getAttribute('data-footnote-num')) || 1
      })
    }
  ],
  renderHTML: ({ node }) => [
    'div',
    {
      'data-docx-footnote-def': node.attrs.id,
      'data-footnote-num': String(node.attrs.num || 1),
      class: 'vault-docx-footnote-def'
    },
    0
  ]
})

export const DocxBookmark = Node.create({
  name: 'docxBookmark',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({
    name: { default: 'bookmark' }
  }),
  parseHTML: () => [
    {
      tag: 'span[data-docx-bookmark]',
      getAttrs: (el) => ({
        name: (el as HTMLElement).getAttribute('data-docx-bookmark') || 'bookmark'
      })
    }
  ],
  renderHTML: ({ node }) => [
    'span',
    {
      'data-docx-bookmark': node.attrs.name,
      class: 'vault-docx-bookmark',
      title: `Bookmark: #${node.attrs.name}`
    },
    `#${node.attrs.name}`
  ]
})

export const FIND_HIGHLIGHT_PLUGIN_KEY = new PluginKey<DecorationSet>('docxFindHighlight')

export interface FindHighlightMeta {
  ranges: Array<{ from: number; to: number }>
  activeIndex: number
}

export const DocxFindHighlight = Extension.create({
  name: 'docxFindHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: FIND_HIGHLIGHT_PLUGIN_KEY,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            const meta = tr.getMeta(FIND_HIGHLIGHT_PLUGIN_KEY) as FindHighlightMeta | undefined
            if (meta) {
              return DecorationSet.create(
                tr.doc,
                meta.ranges.map((r, i) =>
                  Decoration.inline(r.from, r.to, {
                    class: i === meta.activeIndex ? 'vault-docx-find-active' : 'vault-docx-find-match'
                  })
                )
              )
            }
            return tr.docChanged ? old.map(tr.mapping, tr.doc) : old
          }
        },
        props: {
          decorations(state) {
            return FIND_HIGHLIGHT_PLUGIN_KEY.getState(state) ?? DecorationSet.empty
          }
        }
      })
    ]
  }
})

export const FOLD_PLUGIN_KEY = new PluginKey<DecorationSet>('docxFoldSections')

export interface FoldMeta {
  collapsedPositions: number[]
  onToggle: (pos: number) => void
}

export const DocxFoldExtension = Extension.create({
  name: 'docxFoldSections',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: FOLD_PLUGIN_KEY,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            const meta = tr.getMeta(FOLD_PLUGIN_KEY) as FoldMeta | undefined
            if (meta) {
              const collapsedSet = new Set(meta.collapsedPositions)
              const decos: Decoration[] = []
              let hideUntilLevel = 0
              tr.doc.forEach((node, offset) => {
                const isHeading = node.type.name === 'heading'
                const level = isHeading ? Number(node.attrs.level) || 1 : 0
                if (isHeading && level <= hideUntilLevel) {
                  hideUntilLevel = 0
                }
                if (hideUntilLevel > 0) {
                  decos.push(
                    Decoration.node(offset, offset + node.nodeSize, {
                      class: 'vault-docx-folded'
                    })
                  )
                  return
                }
                if (isHeading && level >= 1 && level <= 3) {
                  const isCollapsed = collapsedSet.has(offset)
                  decos.push(
                    Decoration.widget(
                      offset + 1,
                      (view) => {
                        const btn = document.createElement('button')
                        btn.type = 'button'
                        btn.contentEditable = 'false'
                        btn.className = 'vault-docx-fold-btn'
                        btn.setAttribute('aria-label', isCollapsed ? 'Expand section' : 'Collapse section')
                        btn.textContent = isCollapsed ? '▸' : '▾'
                        btn.onmousedown = (e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          try {
                            const domPos = view.posAtDOM(btn, 0)
                            const $pos = view.state.doc.resolve(domPos)
                            meta.onToggle($pos.depth >= 1 ? $pos.before(1) : offset)
                          } catch {
                            meta.onToggle(offset)
                          }
                        }
                        return btn
                      },
                      { side: -1, ignoreSelection: true, key: `fold-${offset}-${isCollapsed}` }
                    )
                  )
                  if (isCollapsed) hideUntilLevel = level
                }
              })
              return DecorationSet.create(tr.doc, decos)
            }
            return tr.docChanged ? old.map(tr.mapping, tr.doc) : old
          }
        },
        props: {
          decorations(state) {
            return FOLD_PLUGIN_KEY.getState(state) ?? DecorationSet.empty
          }
        }
      })
    ]
  }
})
