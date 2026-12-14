import { useEffect, useMemo, useRef, useState, type JSX, type ReactNode } from 'react'
import { Color } from '@tiptap/extension-color'
import { FontFamily } from '@tiptap/extension-font-family'
import Highlight from '@tiptap/extension-highlight'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import { Table } from '@tiptap/extension-table'
import { TableCell } from '@tiptap/extension-table-cell'
import { TableHeader } from '@tiptap/extension-table-header'
import { TableRow } from '@tiptap/extension-table-row'
import TaskItem from '@tiptap/extension-task-item'
import TaskList from '@tiptap/extension-task-list'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import Underline from '@tiptap/extension-underline'
import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { findTextRanges } from './docx-find'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  CheckSquare,
  ChevronDown,
  Code2,
  Download,
  Expand,
  ExternalLink,
  FileText,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTree,
  Minus,
  Printer,
  Quote,
  Redo2,
  RemoveFormatting,
  Search,
  Settings2,
  Shrink,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table2,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Upload,
  X
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { HintTooltip } from '@/components/ui/tooltip'

export type DocxPaperSize = 'A4' | 'A3' | 'A5' | 'B5' | 'Letter' | 'Legal' | 'Executive' | 'Tabloid'

export interface DocxPageSetup {
  orientation?: 'portrait' | 'landscape'
  paperSize?: DocxPaperSize
  headerText?: string
  footerText?: string
  showPageNumbers?: boolean
}

const PAPER_DIMENSIONS: Record<DocxPaperSize, { label: string; w: number; h: number }> = {
  A4: { label: 'A4 (210 × 297 mm)', w: 794, h: 1123 },
  A3: { label: 'A3 (297 × 420 mm)', w: 1123, h: 1587 },
  A5: { label: 'A5 (148 × 210 mm)', w: 559, h: 794 },
  B5: { label: 'B5 (176 × 250 mm)', w: 665, h: 945 },
  Letter: { label: 'Letter (8.5 × 11 in)', w: 816, h: 1056 },
  Legal: { label: 'Legal (8.5 × 14 in)', w: 816, h: 1344 },
  Executive: { label: 'Executive (7.25 × 10.5 in)', w: 696, h: 1008 },
  Tabloid: { label: 'Tabloid (11 × 17 in)', w: 1056, h: 1632 }
}
const PAPER_SIZE_KEYS = Object.keys(PAPER_DIMENSIONS) as DocxPaperSize[]

interface DocxDocumentProps {
  noteId: string
  fileName: string
  heading: ReactNode
  value: string
  readOnly?: boolean
  sourcePath?: string
  onReplaceOriginal?: () => Promise<void>
  onChange: (value: string) => void
}

export function createDefaultDocxBody(fileName: string): string {
  const title = fileName.replace(/\.docx$/i, '') || 'Document'
  return JSON.stringify({
    version: 1,
    html: `<h1>${title}</h1><p>Start writing your Word document here. Use the toolbar above for headings, lists, tables, links, images, and page setup.</p>`,
    pageSetup: { orientation: 'portrait', paperSize: 'A4', showPageNumbers: true }
  })
}

function parseDocxPayload(raw: string): { html: string; pageSetup: DocxPageSetup } {
  const trimmed = raw.trim()
  if (!trimmed) return { html: '<p></p>', pageSetup: {} }
  try {
    const parsed = JSON.parse(trimmed) as { html?: unknown; pageSetup?: DocxPageSetup }
    if (parsed && typeof parsed.html === 'string') {
      return { html: parsed.html || '<p></p>', pageSetup: parsed.pageSetup ?? {} }
    }
  } catch {
    // Fallback to raw HTML
  }
  return { html: trimmed, pageSetup: {} }
}

const ResizableImage = Image.extend({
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
        renderHTML: (attrs) => attrs.imageWidth ? { 'data-image-width': attrs.imageWidth } : {}
      },
      imageHeight: {
        default: null,
        parseHTML: (el) => Number(el.getAttribute('data-image-height')) || null,
        renderHTML: (attrs) => attrs.imageHeight ? { 'data-image-height': attrs.imageHeight } : {}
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
  }
})

const DocxTitleStyle = Extension.create({
  name: 'docxTitleStyle',
  addGlobalAttributes() {
    return [{
      types: ['paragraph'],
      attributes: {
        docxTitle: {
          default: false,
          keepOnSplit: false,
          parseHTML: (element) => element.getAttribute('data-docx-style') === 'title',
          renderHTML: (attrs) => attrs.docxTitle ? { 'data-docx-style': 'title' } : {}
        }
      }
    }]
  }
})

const PAGE_BREAK_PLUGIN_KEY = new PluginKey<DecorationSet>('docxPageBreaks')

interface BreakSpec {
  pos: number
  height: number
  gapOffset: number
  pageNum: number
  totalPages: number
  headerText?: string
  footerText?: string
  showPageNumbers?: boolean
}

function createBreakWidget(spec: BreakSpec): HTMLElement {
  const wrap = document.createElement('div')
  wrap.className = 'vault-docx-break-spacer'
  wrap.contentEditable = 'false'
  wrap.style.height = `${spec.height}px`

  const footerTop = Math.max(8, spec.gapOffset - 30)
  if (spec.footerText?.trim() || spec.showPageNumbers) {
    const footer = document.createElement('div')
    footer.className = 'vault-docx-break-footer'
    footer.style.top = `${footerTop}px`
    const parts: string[] = []
    if (spec.footerText?.trim()) parts.push(spec.footerText.trim())
    if (spec.showPageNumbers) parts.push(`Page ${spec.pageNum} of ${spec.totalPages}`)
    footer.textContent = parts.join(' · ')
    wrap.appendChild(footer)
  }

  const band = document.createElement('div')
  band.className = 'vault-docx-page-break'
  band.style.top = `${spec.gapOffset}px`
  wrap.appendChild(band)

  if (spec.headerText?.trim()) {
    const header = document.createElement('div')
    header.className = 'vault-docx-break-header'
    header.style.top = `${spec.gapOffset + 24 + 18}px`
    header.textContent = spec.headerText.trim()
    wrap.appendChild(header)
  }

  return wrap
}

const PageBreakExtension = Extension.create({
  name: 'docxPageBreaks',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: PAGE_BREAK_PLUGIN_KEY,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, old) {
            const nextSpecs = tr.getMeta(PAGE_BREAK_PLUGIN_KEY) as BreakSpec[] | undefined
            if (nextSpecs) {
              return DecorationSet.create(
                tr.doc,
                nextSpecs.map((spec) =>
                  Decoration.widget(spec.pos, () => createBreakWidget(spec), {
                    side: -1,
                    ignoreSelection: true,
                    key: `brk-${spec.pageNum}-${spec.pos}-${spec.height}`
                  })
                )
              )
            }
            return tr.docChanged ? old.map(tr.mapping, tr.doc) : old
          }
        },
        props: {
          decorations(state) {
            return PAGE_BREAK_PLUGIN_KEY.getState(state) ?? DecorationSet.empty
          }
        }
      })
    ]
  }
})

function SelectMenu<T extends string>({
  value,
  options,
  label,
  disabled,
  align = 'start',
  className,
  onChange
}: {
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  label: string
  disabled?: boolean
  align?: 'start' | 'end'
  className?: string
  onChange: (next: T) => void
}): JSX.Element {
  const currentLabel = options.find((o) => o.value === value)?.label ?? value
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            aria-label={label}
            className={`h-7 cursor-pointer justify-between gap-1.5 px-2 text-xs font-normal ${className ?? ''}`}
          />
        }
      >
        <span className="truncate">{currentLabel}</span>
        <ChevronDown size={12} className="shrink-0 opacity-60" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="min-w-36">
        {options.map((opt) => (
          <DropdownMenuItem
            key={opt.value}
            className="cursor-pointer text-xs"
            onClick={() => onChange(opt.value)}
          >
            <span className="truncate">{opt.label}</span>
            {opt.value === value && <Check size={13} className="ml-auto shrink-0" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function DocxDocument({
  noteId,
  fileName,
  heading,
  value,
  readOnly,
  sourcePath,
  onReplaceOriginal,
  onChange
}: DocxDocumentProps): JSX.Element {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showOutline, setShowOutline] = useState(false)
  const [showFind, setShowFind] = useState(false)
  const [findText, setFindText] = useState('')
  const [replaceText, setReplaceText] = useState('')
  const [pageSetupOpen, setPageSetupOpen] = useState(false)
  const [imageUrlOpen, setImageUrlOpen] = useState(false)
  const [imageUrlInput, setImageUrlInput] = useState('')
  const [zoomScale, setZoomScale] = useState(100)
  const [pageCount, setPageCount] = useState(1)
  const [headings, setHeadings] = useState<Array<{ level: number; text: string; pos: number }>>([])
  const containerRef = useRef<HTMLElement>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const proseWrapRef = useRef<HTMLDivElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const insertedImageUrls = useRef(new Set<string>())
  const lastSerializedRef = useRef<string>(value)

  const [initialPayload] = useState(() => parseDocxPayload(value))
  const [pageSetup, setPageSetup] = useState<DocxPageSetup>(initialPayload.pageSetup)
  const paperKey: DocxPaperSize =
    pageSetup.paperSize && pageSetup.paperSize in PAPER_DIMENSIONS ? pageSetup.paperSize : 'A4'
  const baseDims = PAPER_DIMENSIONS[paperKey]
  const pageW = pageSetup.orientation === 'landscape' ? baseDims.h : baseDims.w
  const pageH = pageSetup.orientation === 'landscape' ? baseDims.w : baseDims.h

  const serializeDoc = (html: string, ps: DocxPageSetup) =>
    JSON.stringify({ version: 1, html, pageSetup: ps })

  const editor = useEditor({
    editable: !readOnly,
    extensions: [
      StarterKit,
      DocxTitleStyle,
      Underline,
      TextStyle,
      FontFamily,
      Color,
      Subscript,
      Superscript,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Link.configure({ openOnClick: false }),
      ResizableImage.configure({ allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      PageBreakExtension
    ],
    content: initialPayload.html,
    onUpdate: ({ editor: ed }) => {
      const nextHeadings: Array<{ level: number; text: string; pos: number }> = []
      ed.state.doc.descendants((node, pos) => {
        if (node.type.name === 'heading' && node.textContent.trim()) {
          nextHeadings.push({
            level: Number(node.attrs.level) || 1,
            text: node.textContent.trim(),
            pos
          })
        }
      })
      setHeadings(nextHeadings)

      if (readOnly) return
      const serialized = serializeDoc(ed.getHTML(), pageSetup)
      if (serialized !== lastSerializedRef.current) {
        lastSerializedRef.current = serialized
        onChange(serialized)
      }
    }
  })
  const selectionStyle = useEditorState({
    editor,
    selector: ({ editor }) => {
      const heading = editor?.getAttributes('heading').level
      return {
        image: editor?.isActive('image') ? editor.getAttributes('image') : null,
        block: editor?.isActive('paragraph', { docxTitle: true })
          ? 'title'
          : editor?.isActive('codeBlock')
            ? 'code'
            : heading >= 1 && heading <= 3 && editor?.isActive('heading') ? `h${heading}` : 'p'
      }
    }
  })
  const selectedImage = selectionStyle?.image

  const PAGE_PAD_Y = 64
  const PAGE_GAP = 24
  const pageStride = pageH + PAGE_GAP
  const footerReserve = pageSetup.footerText?.trim() || pageSetup.showPageNumbers ? 32 : 0
  const headerReserve = pageSetup.headerText?.trim() ? 28 : 0

  useEffect(() => {
    const pageEl = pageRef.current
    const host = proseWrapRef.current
    if (!pageEl || !host || !editor) return

    let rafId = 0
    const paginate = (): void => {
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        const tiptapEl = host.querySelector('.tiptap') as HTMLElement | null
        if (!tiptapEl || editor.isDestroyed) return

        const scale = zoomScale / 100
        const pageTop = pageEl.getBoundingClientRect().top

        // Single-pass layout read across all top-level blocks, skipping existing break widgets
        const rawBlocks: Array<{ el: HTMLElement; top: number; height: number }> = []
        let activeBreakOffset = 0
        for (const node of Array.from(tiptapEl.children) as HTMLElement[]) {
          if (node.classList.contains('vault-docx-break-spacer')) {
            activeBreakOffset += node.offsetHeight
            continue
          }
          const rect = node.getBoundingClientRect()
          rawBlocks.push({
            el: node,
            top: (rect.top - pageTop) / scale - activeBreakOffset,
            height: rect.height / scale
          })
        }

        const maxBlockH = pageH - PAGE_PAD_Y * 2 - footerReserve - headerReserve
        const rawBreaks: Array<Omit<BreakSpec, 'totalPages'>> = []
        let pushedOffset = 0
        let currentPage = 0

        const findTextLineBreak = (
          blockEl: HTMLElement,
          usableBottom: number
        ): { pos: number; lineTop: number } | null => {
          const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT)
          let textNode = walker.nextNode() as Text | null
          while (textNode) {
            const len = textNode.textContent?.length ?? 0
            if (len > 0) {
              const range = document.createRange()
              range.selectNodeContents(textNode)
              const rects = range.getClientRects()
              const lastRect = rects[rects.length - 1]
              if (
                lastRect &&
                (lastRect.bottom - pageTop) / scale - activeBreakOffset + pushedOffset > usableBottom
              ) {
                // Binary search character index where line crosses usableBottom
                let lo = 0
                let hi = len
                while (lo < hi) {
                  const mid = (lo + hi) >> 1
                  range.setStart(textNode, mid)
                  range.setEnd(textNode, Math.min(len, mid + 1))
                  const r = range.getBoundingClientRect()
                  const lineBottom = (r.bottom - pageTop) / scale - activeBreakOffset + pushedOffset
                  if (lineBottom > usableBottom) hi = mid
                  else lo = mid + 1
                }
                if (lo > 0) {
                  range.setStart(textNode, lo)
                  range.setEnd(textNode, Math.min(len, lo + 1))
                  const lineRect = range.getBoundingClientRect()
                  const docPos = editor.view.posAtDOM(textNode, lo)
                  return {
                    pos: docPos,
                    lineTop: (lineRect.top - pageTop) / scale - activeBreakOffset + pushedOffset
                  }
                }
              }
            }
            textNode = walker.nextNode() as Text | null
          }
          return null
        }

        for (const block of rawBlocks) {
          const top = block.top + pushedOffset
          const height = block.height
          const p = Math.max(currentPage, Math.floor(top / pageStride))
          const usableBottom = p * pageStride + pageH - PAGE_PAD_Y - footerReserve

          if (top + height <= usableBottom) continue

          if (height <= maxBlockH) {
            const nextStart = (p + 1) * pageStride + PAGE_PAD_Y + headerReserve
            const push = Math.ceil(nextStart - top)
            if (push > 0) {
              const docPos = Math.max(0, editor.view.posAtDOM(block.el, 0) - 1)
              rawBreaks.push({
                pos: docPos,
                height: push,
                gapOffset: Math.max(0, p * pageStride + pageH - top),
                pageNum: p + 1,
                headerText: pageSetup.headerText,
                footerText: pageSetup.footerText,
                showPageNumbers: pageSetup.showPageNumbers
              })
              pushedOffset += push
              currentPage = p + 1
            }
          } else {
            // Tall paragraph/block: split at the first text line crossing usableBottom
            const lineHit = findTextLineBreak(block.el, usableBottom)
            if (lineHit) {
              const nextStart = (p + 1) * pageStride + PAGE_PAD_Y + headerReserve
              const push = Math.ceil(nextStart - lineHit.lineTop)
              if (push > 0) {
                rawBreaks.push({
                  pos: lineHit.pos,
                  height: push,
                  gapOffset: Math.max(0, p * pageStride + pageH - lineHit.lineTop),
                  pageNum: p + 1,
                  headerText: pageSetup.headerText,
                  footerText: pageSetup.footerText,
                  showPageNumbers: pageSetup.showPageNumbers
                })
                pushedOffset += push
                currentPage = p + 1
              }
            }
          }
        }

        const lastBlock = rawBlocks[rawBlocks.length - 1]
        const lastBottom = lastBlock ? lastBlock.top + lastBlock.height + pushedOffset : PAGE_PAD_Y
        const nextCount = Math.max(1, Math.ceil((lastBottom + PAGE_PAD_Y + footerReserve) / pageStride))
        const specs: BreakSpec[] = rawBreaks.map((b) => ({ ...b, totalPages: nextCount }))

        const currentDecos = PAGE_BREAK_PLUGIN_KEY.getState(editor.state)
        const currentCount = currentDecos?.find().length ?? 0
        if (specs.length > 0 || currentCount > 0) {
          editor.view.dispatch(editor.state.tr.setMeta(PAGE_BREAK_PLUGIN_KEY, specs))
        }
        setPageCount((prev) => (prev === nextCount ? prev : nextCount))
      })
    }

    paginate()
    let updateTimer: number | null = null
    const schedulePaginate = (): void => {
      if (updateTimer !== null) window.clearTimeout(updateTimer)
      updateTimer = window.setTimeout(() => {
        updateTimer = null
        paginate()
      }, 80)
    }
    const observer = new ResizeObserver(paginate)
    observer.observe(host)
    editor.on('update', schedulePaginate)

    return () => {
      if (updateTimer !== null) window.clearTimeout(updateTimer)
      cancelAnimationFrame(rafId)
      observer.disconnect()
      editor.off('update', schedulePaginate)
    }
  }, [editor, pageH, pageStride, zoomScale, noteId, footerReserve, headerReserve, pageSetup.headerText, pageSetup.footerText, pageSetup.showPageNumbers])

  useEffect(() => {
    if (!editor) return
    const nextHeadings: Array<{ level: number; text: string; pos: number }> = []
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading' && node.textContent.trim()) {
        nextHeadings.push({
          level: Number(node.attrs.level) || 1,
          text: node.textContent.trim(),
          pos
        })
      }
    })
    setHeadings(nextHeadings)
  }, [editor, noteId])

  useEffect(() => {
    if (!editor) return
    editor.setEditable(!readOnly)
  }, [editor, readOnly])

  useEffect(() => {
    const host = proseWrapRef.current
    if (!host || !editor || readOnly) return

    const measureImage = (image: HTMLImageElement): void => {
      if (
        editor.isDestroyed ||
        !image.naturalWidth ||
        !image.naturalHeight ||
        image.hasAttribute('data-image-width')
      ) return
      const view = editor.view
      if (!view.dom.contains(image)) return
      const pos = view.posAtDOM(image, 0)
      const node = editor.state.doc.nodeAt(pos)
      if (node?.type.name !== 'image') return
      const persist = insertedImageUrls.current.delete(node.attrs.src)
      view.dispatch(editor.state.tr.setNodeMarkup(pos, undefined, {
        ...node.attrs,
        imageWidth: image.naturalWidth,
        imageHeight: image.naturalHeight
      }).setMeta('addToHistory', false).setMeta('preventUpdate', !persist))
    }
    const onLoad = (event: Event): void => {
      if (event.target instanceof HTMLImageElement) measureImage(event.target)
    }
    host.addEventListener('load', onLoad, true)
    const frame = requestAnimationFrame(() => host.querySelectorAll('img').forEach(measureImage))
    return () => {
      cancelAnimationFrame(frame)
      host.removeEventListener('load', onLoad, true)
    }
  }, [editor, readOnly])

  useEffect(() => {
    if (!editor || value === lastSerializedRef.current) return
    lastSerializedRef.current = value
    const next = parseDocxPayload(value)
    setPageSetup(next.pageSetup)
    editor.commands.setContent(next.html, { emitUpdate: false })
  }, [editor, value])

  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement
      setIsFullscreen(!!fsEl && fsEl === containerRef.current)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false)
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (containerRef.current?.contains(document.activeElement)) {
          e.preventDefault()
          setShowFind(true)
        }
      }
    }
    document.addEventListener('fullscreenchange', onFsChange)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [isFullscreen])

  async function toggleFullscreen(): Promise<void> {
    const el = containerRef.current
    if (!el) return
    if (document.fullscreenElement === el) {
      await document.exitFullscreen().catch(() => setIsFullscreen(false))
      return
    }
    if (isFullscreen) {
      setIsFullscreen(false)
      return
    }
    try {
      await el.requestFullscreen()
      setIsFullscreen(true)
    } catch {
      setIsFullscreen(true)
    }
  }

  function updatePageSetup(next: DocxPageSetup): void {
    setPageSetup(next)
    if (!editor || readOnly) return
    const serialized = serializeDoc(editor.getHTML(), next)
    lastSerializedRef.current = serialized
    onChange(serialized)
  }

  async function handleImportDocx(): Promise<void> {
    if (!window.api?.docx?.importFile) {
      toast.info('Import .docx requires desktop mode')
      return
    }
    const res = await window.api.docx.importFile()
    if (res.canceled) return
    if (!res.ok || !res.json) {
      toast.error(res.error || 'Failed to import .docx')
      return
    }
    const imported = parseDocxPayload(res.json)
    setPageSetup(imported.pageSetup)
    const serialized = serializeDoc(imported.html, imported.pageSetup)
    lastSerializedRef.current = serialized
    editor?.commands.setContent(imported.html, { emitUpdate: false })
    onChange(serialized)
    toast.success('Imported .docx')
  }

  async function handleExportDocx(): Promise<void> {
    if (!window.api?.docx?.exportFile) {
      toast.info('Export .docx requires desktop mode')
      return
    }
    const rawBody = editor ? serializeDoc(editor.getHTML(), pageSetup) : value
    const res = await window.api.docx.exportFile({
      rawBody,
      defaultName: sourcePath && !/ \(copy\)\.docx$/i.test(fileName)
        ? fileName.replace(/\.docx$/i, ' (copy).docx')
        : fileName || 'document.docx',
      sourcePath
    })
    if (res.canceled) return
    if (!res.ok) {
      toast.error(res.error || 'Failed to export .docx')
      return
    }
    toast.success('Exported .docx')
  }

  function handleInsertLink(): void {
    if (!editor) return
    const prev = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('Enter URL:', prev || 'https://')
    if (url === null) return
    if (!url.trim()) {
      editor.chain().focus().unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }

  function handleImageFile(file: File): void {
    if (!editor) return
    const reader = new FileReader()
    reader.onload = () => {
      const src = String(reader.result ?? '')
      if (src) editor.chain().focus().setImage({ src }).run()
    }
    reader.readAsDataURL(file)
  }

  function handleInsertImageUrl(): void {
    if (!editor) return
    const url = URL.parse(imageUrlInput.trim())
    if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      toast.error('Enter a valid http:// or https:// image URL')
      return
    }
    insertedImageUrls.current.add(url.href)
    editor.chain().focus().setImage({ src: url.href }).run()
    setImageUrlInput('')
    setImageUrlOpen(false)
  }

  async function embedLinkedImage(): Promise<void> {
    if (!editor || readOnly) return
    const { from } = editor.state.selection
    const node = editor.state.doc.nodeAt(from)
    if (node?.type.name !== 'image' || !/^https?:\/\//i.test(node.attrs.src)) return
    const image = new window.Image()
    image.crossOrigin = 'anonymous'
    image.src = node.attrs.src
    try {
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Could not read the image.')
      context.drawImage(image, 0, 0)
      const src = canvas.toDataURL('image/png')
      if (!src.startsWith('data:image/png;')) throw new Error('Could not save the image.')
      const current = editor.state.doc.nodeAt(from)
      if (editor.isDestroyed || !editor.isEditable || current?.type.name !== 'image' ||
        current.attrs.src !== node.attrs.src) {
        toast.info('The image changed. Select it and try again.')
        return
      }
      editor.view.dispatch(editor.state.tr.setNodeMarkup(from, undefined, {
        ...current.attrs,
        src,
        imageWidth: current.attrs.imageWidth || image.naturalWidth,
        imageHeight: current.attrs.imageHeight || image.naturalHeight
      }))
      toast.success('Embedded image for offline use')
    } catch {
      toast.error('This image could not be embedded. Save it locally and use Insert image → From file.')
    }
  }

  function handleReplaceAll(): void {
    if (!editor || !findText || readOnly) return
    const { doc, tr } = editor.state
    const ranges = findTextRanges(doc, findText)
    if (!ranges.length) {
      toast.info('No matches found')
      return
    }
    for (const { from, to } of ranges.reverse()) tr.insertText(replaceText, from, to)
    editor.view.dispatch(tr)
    toast.success(`Replaced ${ranges.length} ${ranges.length === 1 ? 'match' : 'matches'}`)
  }

  const plainText = editor?.getText() ?? ''
  const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0
  const charCount = plainText.length
  const readMins = Math.max(1, Math.ceil(wordCount / 200))
  const searchDoc = editor?.state.doc
  const matchCount = useMemo(
    () => searchDoc && showFind ? findTextRanges(searchDoc, findText).length : 0,
    [searchDoc, findText, showFind]
  )

  return (
    <article
      ref={containerRef}
      className="vault-docx-document"
      data-fullscreen={isFullscreen || undefined}
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleImageFile(f)
          e.target.value = ''
        }}
      />

      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon">
            <FileText size={20} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>

        <div className="vault-pptx-header-cta flex flex-wrap items-center gap-1.5">
          {!readOnly && onReplaceOriginal && (
            <Button type="button" variant="outline" size="sm" onClick={() => void onReplaceOriginal()}>
              Replace original…
            </Button>
          )}
          <HintTooltip label="Document Outline">
            <Button
              type="button"
              variant={showOutline ? 'secondary' : 'ghost'}
              size="icon-sm"
              aria-pressed={showOutline}
              onClick={() => setShowOutline((v) => !v)}
            >
              <ListTree size={14} />
            </Button>
          </HintTooltip>
          <HintTooltip label="Find & Replace (Ctrl+F)">
            <Button
              type="button"
              variant={showFind ? 'secondary' : 'ghost'}
              size="icon-sm"
              aria-pressed={showFind}
              onClick={() => setShowFind((v) => !v)}
            >
              <Search size={14} />
            </Button>
          </HintTooltip>
          {!readOnly && (
            <HintTooltip label="Page Setup & Headers/Footers">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setPageSetupOpen(true)}
              >
                <Settings2 size={14} />
              </Button>
            </HintTooltip>
          )}
          {!readOnly && (
            <HintTooltip label="Import .docx file">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                onClick={() => void handleImportDocx()}
              >
                <Upload size={13} /> Import
              </Button>
            </HintTooltip>
          )}
          <HintTooltip label="Export .docx file">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              onClick={() => void handleExportDocx()}
            >
              <Download size={13} /> {sourcePath ? 'Save copy' : '.docx'}
            </Button>
          </HintTooltip>
          <HintTooltip label="Print / Save PDF">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Print document"
              onClick={() => window.print()}
            >
              <Printer size={14} />
            </Button>
          </HintTooltip>
          <HintTooltip label={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Enter Fullscreen'}>
            <Button
              type="button"
              variant={isFullscreen ? 'secondary' : 'outline'}
              size="sm"
              className="h-7 cursor-pointer gap-1 px-2 text-xs"
              aria-pressed={isFullscreen}
              onClick={() => void toggleFullscreen()}
            >
              {isFullscreen ? <Shrink size={13} /> : <Expand size={13} />}
              <span>{isFullscreen ? 'Exit' : 'Fullscreen'}</span>
            </Button>
          </HintTooltip>
          {window.api?.vault?.openNoteFile && (
            <HintTooltip label="Open .docx file in Word">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 cursor-pointer gap-1 px-2 text-xs"
                onClick={() => void window.api.vault.openNoteFile(noteId)}
              >
                <ExternalLink size={13} /> Open
              </Button>
            </HintTooltip>
          )}
        </div>
      </header>

      {!readOnly && editor && (
        <div className="vault-xlsx-ribbon" role="toolbar" aria-label="Document formatting">
          <div className="vault-pptx-ribbon-group">
            <HintTooltip label="Undo">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={!editor.can().undo()}
                onClick={() => editor.chain().focus().undo().run()}
              >
                <Undo2 size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Redo">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={!editor.can().redo()}
                onClick={() => editor.chain().focus().redo().run()}
              >
                <Redo2 size={14} />
              </Button>
            </HintTooltip>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            <SelectMenu
              label="Block style"
              value={selectionStyle?.block ?? 'p'}
              options={[
                { value: 'p', label: 'Normal' },
                { value: 'title', label: 'Title' },
                { value: 'h1', label: 'Heading 1' },
                { value: 'h2', label: 'Heading 2' },
                { value: 'h3', label: 'Heading 3' },
                { value: 'code', label: 'Code Block' }
              ]}
              onChange={(v) => {
                if (v === 'p' || v === 'title') {
                  editor.chain().focus().setParagraph()
                    .updateAttributes('paragraph', { docxTitle: v === 'title' }).run()
                } else if (v === 'code') {
                  editor.chain().focus().setCodeBlock().run()
                } else {
                  editor.chain().focus().setHeading({ level: Number(v.slice(1)) as 1 | 2 | 3 }).run()
                }
              }}
            />
            <SelectMenu
              label="Font family"
              value={(editor.getAttributes('textStyle').fontFamily as string) || ''}
              options={[
                { value: '', label: 'Default Font' },
                { value: 'Georgia, serif', label: 'Georgia' },
                { value: 'Arial, sans-serif', label: 'Arial' },
                { value: 'Calibri, sans-serif', label: 'Calibri' },
                { value: 'Consolas, monospace', label: 'Consolas' }
              ]}
              onChange={(f) => {
                if (!f) editor.chain().focus().unsetFontFamily().run()
                else editor.chain().focus().setFontFamily(f).run()
              }}
            />
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            <HintTooltip label="Bold">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('bold')}
                onClick={() => editor.chain().focus().toggleBold().run()}
              >
                <Bold size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Italic">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('italic')}
                onClick={() => editor.chain().focus().toggleItalic().run()}
              >
                <Italic size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Underline">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('underline')}
                onClick={() => editor.chain().focus().toggleUnderline().run()}
              >
                <UnderlineIcon size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Strikethrough">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('strike')}
                onClick={() => editor.chain().focus().toggleStrike().run()}
              >
                <Strikethrough size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Subscript">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('subscript')}
                onClick={() => editor.chain().focus().toggleSubscript().run()}
              >
                <SubscriptIcon size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Superscript">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('superscript')}
                onClick={() => editor.chain().focus().toggleSuperscript().run()}
              >
                <SuperscriptIcon size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Highlight">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('highlight')}
                onClick={() => editor.chain().focus().toggleHighlight().run()}
              >
                <Highlighter size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Text color">
              <input
                type="color"
                aria-label="Text color"
                className="h-7 w-7 cursor-pointer rounded border border-border bg-background p-0.5"
                value={(editor.getAttributes('textStyle').color as string) || '#2d2830'}
                onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
              />
            </HintTooltip>
            <HintTooltip label="Clear formatting">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
              >
                <RemoveFormatting size={14} />
              </Button>
            </HintTooltip>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            {(
              [
                ['left', AlignLeft, 'Align left'],
                ['center', AlignCenter, 'Align center'],
                ['right', AlignRight, 'Align right'],
                ['justify', AlignJustify, 'Justify']
              ] as const
            ).map(([align, Icon, label]) => (
              <HintTooltip key={align} label={label}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-pressed={editor.isActive({ textAlign: align })}
                  onClick={() => editor.chain().focus().setTextAlign(align).run()}
                >
                  <Icon size={14} />
                </Button>
              </HintTooltip>
            ))}
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            <HintTooltip label="Bullet list">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('bulletList')}
                onClick={() => editor.chain().focus().toggleBulletList().run()}
              >
                <List size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Numbered list">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('orderedList')}
                onClick={() => editor.chain().focus().toggleOrderedList().run()}
              >
                <ListOrdered size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Checklist">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('taskList')}
                onClick={() => editor.chain().focus().toggleTaskList().run()}
              >
                <CheckSquare size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Blockquote">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('blockquote')}
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
              >
                <Quote size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Code block">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('codeBlock')}
                onClick={() => editor.chain().focus().toggleCodeBlock().run()}
              >
                <Code2 size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Horizontal rule">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => editor.chain().focus().setHorizontalRule().run()}
              >
                <Minus size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Insert 3×3 Table">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() =>
                  editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
                }
              >
                <Table2 size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Insert link">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={editor.isActive('link')}
                onClick={handleInsertLink}
              >
                <Link2 size={14} />
              </Button>
            </HintTooltip>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Insert image"
                    title="Insert image"
                  />
                }
              >
                <ImagePlus size={14} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => imageInputRef.current?.click()}
                >
                  <Upload size={14} />
                  <span>Upload from device</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="cursor-pointer"
                  onClick={() => {
                    setImageUrlInput('')
                    setImageUrlOpen(true)
                  }}
                >
                  <Link2 size={14} />
                  <span>From image URL…</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      )}

      {!readOnly && editor && selectedImage && (
        <div className="vault-xlsx-ribbon bg-accent/30 py-1 text-xs">
          <span className="px-1 font-medium text-muted-foreground">Image:</span>
          {(['25%', '50%', '75%', '100%'] as const).map((w) => (
            <Button
              key={w}
              type="button"
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-xs"
              aria-pressed={selectedImage.width === w}
              onClick={() => editor.chain().updateAttributes('image', { width: w }).focus().run()}
            >
              {w}
            </Button>
          ))}
          {/^https?:\/\//i.test(selectedImage.src ?? '') && (
            <Button type="button" size="sm" variant="ghost" onClick={() => void embedLinkedImage()}>
              Embed for offline use
            </Button>
          )}
          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
          {(
            [
              ['left', AlignLeft, 'Align image left'],
              ['center', AlignCenter, 'Center image'],
              ['right', AlignRight, 'Align image right']
            ] as const
          ).map(([align, Icon, label]) => (
            <HintTooltip key={align} label={label}>
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                className="h-6 w-6"
                aria-pressed={(selectedImage.align || 'left') === align}
                onClick={() => editor.chain().updateAttributes('image', { align }).focus().run()}
              >
                <Icon size={13} />
              </Button>
            </HintTooltip>
          ))}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="ml-auto h-6 px-2 text-xs text-destructive"
            onClick={() => editor.chain().focus().deleteSelection().run()}
          >
            <Trash2 size={12} className="mr-1" /> Delete
          </Button>
        </div>
      )}

      {!readOnly && editor?.isActive('table') && (
        <div className="vault-xlsx-ribbon bg-accent/30 py-1 text-xs">
          <span className="px-1 font-medium text-muted-foreground">Table:</span>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().addRowBefore().run()}>+Row Above</Button>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().addRowAfter().run()}>+Row Below</Button>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().deleteRow().run()}>-Row</Button>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().addColumnBefore().run()}>+Col Left</Button>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().addColumnAfter().run()}>+Col Right</Button>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().deleteColumn().run()}>-Col</Button>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().mergeOrSplit().run()}>Merge/Split</Button>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs text-destructive" onClick={() => editor.chain().focus().deleteTable().run()}>
            <Trash2 size={12} className="mr-1" /> Delete
          </Button>
        </div>
      )}

      {showFind && (
        <div className="vault-xlsx-ribbon py-1.5">
          <Input
            placeholder="Find text…"
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            className="h-7 w-44 text-xs"
          />
          <span className="text-xs text-muted-foreground">{matchCount} matches</span>
          {!readOnly && (
            <>
              <Input
                placeholder="Replace with…"
                value={replaceText}
                onChange={(e) => setReplaceText(e.target.value)}
                className="h-7 w-44 text-xs"
              />
              <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={handleReplaceAll}>
                Replace All
              </Button>
            </>
          )}
          <Button size="icon-sm" variant="ghost" className="ml-auto h-6 w-6" onClick={() => setShowFind(false)}>
            <X size={13} />
          </Button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 gap-2">
        {showOutline && (
          <aside className="w-52 shrink-0 overflow-auto rounded-lg border border-border bg-card p-2.5">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Outline
            </div>
            {headings.length === 0 ? (
              <p className="text-xs text-muted-foreground">No headings yet.</p>
            ) : (
              <ul className="space-y-1">
                {headings.map((h, i) => (
                  <li key={`${h.pos}-${i}`}>
                    <button
                      type="button"
                      className="w-full cursor-pointer truncate rounded px-1.5 py-1 text-left text-xs hover:bg-accent"
                      style={{ paddingLeft: `${(h.level - 1) * 10 + 6}px` }}
                      onClick={() => editor?.chain().focus().setTextSelection(h.pos + 1).scrollIntoView().run()}
                    >
                      {h.text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        )}

        <div className="vault-docx-page-wrap flex-1">
          <div
            ref={pageRef}
            className="vault-docx-page"
            style={{
              width: `${pageW}px`,
              maxWidth: `${pageW}px`,
              minHeight: `${pageCount * pageH + (pageCount - 1) * PAGE_GAP}px`,
              zoom: zoomScale !== 100 ? `${zoomScale}%` : undefined
            }}
          >
            {pageSetup.headerText?.trim() && (
              <div className="mb-6 shrink-0 border-b border-border/60 pb-1.5 text-right text-xs text-muted-foreground">
                {pageSetup.headerText}
              </div>
            )}
            <div ref={proseWrapRef} className="min-h-0 flex-1">
              <EditorContent editor={editor} className="vault-docx-prose" />
            </div>
            {(pageSetup.footerText?.trim() || pageSetup.showPageNumbers) && (
              <div className="mt-auto shrink-0 border-t border-border/60 pt-2.5 text-center text-xs text-muted-foreground">
                {pageSetup.footerText?.trim()}
                {pageSetup.footerText?.trim() && pageSetup.showPageNumbers ? ' · ' : ''}
                {pageSetup.showPageNumbers ? `Page ${pageCount} of ${pageCount}` : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="vault-xlsx-footer-bar text-xs text-muted-foreground">
        <span>
          {pageCount} {pageCount === 1 ? 'page' : 'pages'} · {wordCount} words · {charCount} characters · ~{readMins} min read
        </span>
        <div className="flex items-center gap-2">
          <SelectMenu
            label="Paper size"
            align="end"
            value={paperKey}
            disabled={readOnly}
            className="h-6"
            options={PAPER_SIZE_KEYS.map((key) => ({
              value: key,
              label: PAPER_DIMENSIONS[key].label
            }))}
            onChange={(nextSize) =>
              updatePageSetup({
                ...pageSetup,
                paperSize: nextSize
              })
            }
          />
          <SelectMenu
            label="Document zoom"
            align="end"
            value={String(zoomScale)}
            className="h-6"
            options={[75, 90, 100, 125, 150].map((z) => ({
              value: String(z),
              label: `${z}%`
            }))}
            onChange={(z) => setZoomScale(Number(z))}
          />
        </div>
      </div>

      <Dialog open={imageUrlOpen} onOpenChange={setImageUrlOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Insert Image from URL</DialogTitle>
            <DialogDescription>Paste an image URL (https:// or http://) to link it in the document.</DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-3 py-2"
            onSubmit={(e) => {
              e.preventDefault()
              handleInsertImageUrl()
            }}
          >
            <div className="grid gap-1.5">
              <Label htmlFor="docx-image-url">Image URL</Label>
              <Input
                id="docx-image-url"
                autoFocus
                placeholder="https://example.com/image.png"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setImageUrlOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Insert</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={pageSetupOpen} onOpenChange={setPageSetupOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Page Setup & Headers/Footers</DialogTitle>
            <DialogDescription>Configure page layout for preview and .docx export.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Orientation</Label>
              <SelectMenu
                label="Orientation"
                value={pageSetup.orientation ?? 'portrait'}
                className="h-8 w-full"
                options={[
                  { value: 'portrait', label: 'Portrait' },
                  { value: 'landscape', label: 'Landscape' }
                ]}
                onChange={(nextOrientation) =>
                  updatePageSetup({
                    ...pageSetup,
                    orientation: nextOrientation
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Paper Size</Label>
              <SelectMenu
                label="Paper Size"
                value={paperKey}
                className="h-8 w-full"
                options={PAPER_SIZE_KEYS.map((key) => ({
                  value: key,
                  label: PAPER_DIMENSIONS[key].label
                }))}
                onChange={(nextSize) =>
                  updatePageSetup({
                    ...pageSetup,
                    paperSize: nextSize
                  })
                }
              />
            </div>
            <div className="col-span-2 space-y-1">
              <Label className="text-xs">Header Text</Label>
              <Input
                value={pageSetup.headerText ?? ''}
                placeholder="e.g. Confidential — Q4 Report"
                onChange={(e) => updatePageSetup({ ...pageSetup, headerText: e.target.value })}
                className="h-8 text-xs"
              />
            </div>
            <div className="col-span-2 space-y-1">
              <Label className="text-xs">Footer Text</Label>
              <Input
                value={pageSetup.footerText ?? ''}
                placeholder="e.g. NoteVault"
                onChange={(e) => updatePageSetup({ ...pageSetup, footerText: e.target.value })}
                className="h-8 text-xs"
              />
            </div>
            <label className="col-span-2 flex items-center gap-2 text-xs">
              <Checkbox
                checked={!!pageSetup.showPageNumbers}
                onCheckedChange={(v) => updatePageSetup({ ...pageSetup, showPageNumbers: Boolean(v) })}
              />
              Show page numbers in footer
            </label>
          </div>
          <DialogFooter>
            <Button size="sm" onClick={() => setPageSetupOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  )
}
