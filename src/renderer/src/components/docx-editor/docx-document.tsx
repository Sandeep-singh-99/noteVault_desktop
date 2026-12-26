import { useCallback, useEffect, useMemo, useRef, useState, type JSX, type ReactNode } from 'react'
import katex from 'katex'
import mermaid from 'mermaid'
import { Color } from '@tiptap/extension-color'
import { FontFamily } from '@tiptap/extension-font-family'
import Highlight from '@tiptap/extension-highlight'
import Link from '@tiptap/extension-link'
import Subscript from '@tiptap/extension-subscript'
import Superscript from '@tiptap/extension-superscript'
import { TableRow } from '@tiptap/extension-table-row'
import TaskItem from '@tiptap/extension-task-item'
import TaskList from '@tiptap/extension-task-list'
import TextAlign from '@tiptap/extension-text-align'
import { TextStyle } from '@tiptap/extension-text-style'
import { FontSize } from '@tiptap/extension-text-style/font-size'
import Underline from '@tiptap/extension-underline'
import { Extension, Mark, Node } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { findTextRanges } from './docx-find'
import { DocxCodeHighlight, codeLanguageLabel, docxCodeLanguages } from './docx-code-highlight'
import {
  DocxBookmark,
  DocxCallout,
  DocxCodeBlock,
  DocxDeletion,
  DocxFindHighlight,
  DocxFoldExtension,
  DocxFootnoteDef,
  DocxFootnoteRef,
  DocxIndent,
  DocxInsertion,
  FIND_HIGHLIGHT_PLUGIN_KEY,
  FOLD_PLUGIN_KEY,
  ResizableImage,
  StyledTable,
  StyledTableCell,
  StyledTableHeader
} from './docx-extensions'
import {
  DOCX_CALLOUT_TONES,
  DOCX_MARGIN_PRESETS,
  DOCX_SYMBOLS,
  computeDocStats,
  computeLineDiff,
  formatDocxDate,
  getDocxTemplateHtml,
  htmlToMarkdown,
  markdownToHtml,
  slugifyHeading,
  toRoman,
  transformTextCase,
  type DocxMarginPreset,
  type DocxTemplateKey
} from './docx-helpers'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { EditorContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  BarChart2,
  Bold,
  Bookmark,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronDown,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  GitCompareArrows,
  Globe,
  Highlighter,
  History,
  ImagePlus,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  ListTree,
  MessageSquarePlus,
  Minus,
  Paintbrush,
  Pencil,
  Printer,
  Quote,
  Redo2,
  RemoveFormatting,
  Ruler,
  ScissorsLineDashed,
  Search,
  Settings2,
  Smile,
  SpellCheck,
  Strikethrough,
  Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon,
  Table2,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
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

export interface DocxMargins {
  top?: number
  right?: number
  bottom?: number
  left?: number
}

export interface DocxPageSetup {
  orientation?: 'portrait' | 'landscape'
  paperSize?: DocxPaperSize
  headerText?: string
  footerText?: string
  showPageNumbers?: boolean
  theme?: 'default' | 'serif' | 'sans' | 'academic' | 'compact'
  margins?: DocxMargins
  columns?: 1 | 2 | 3
  watermark?: string
  pageBorder?: boolean
  differentFirstPage?: boolean
  firstPageHeaderText?: string
  firstPageFooterText?: string
  pageNumberStyle?: 'plain' | 'page-of-total' | 'roman'
  exportCodeColors?: boolean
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
const DOCX_FONT_SIZES = [
  '8pt',
  '9pt',
  '10pt',
  '11pt',
  '12pt',
  '14pt',
  '16pt',
  '18pt',
  '20pt',
  '24pt',
  '28pt',
  '32pt',
  '36pt',
  '48pt',
  '72pt'
] as const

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

export function createDefaultDocxBody(_fileName: string): string {
  return JSON.stringify({
    version: 1,
    html: '<p></p>',
    pageSetup: { orientation: 'portrait', paperSize: 'A4', showPageNumbers: true }
  })
}

export interface DocxCommentReply {
  id: string
  text: string
  author?: string
  createdAt?: string
}

export interface DocxCommentItem {
  id: string
  quote: string
  text: string
  resolved?: boolean
  author?: string
  createdAt?: string
  replies?: DocxCommentReply[]
}

export interface DocxSnapshot {
  id: string
  label: string
  createdAt: string
  html: string
}

function parseDocxPayload(raw: string): {
  html: string
  pageSetup: DocxPageSetup
  comments: DocxCommentItem[]
  snapshots: DocxSnapshot[]
} {
  const trimmed = raw.trim()
  if (!trimmed) return { html: '<p></p>', pageSetup: {}, comments: [], snapshots: [] }
  try {
    const parsed = JSON.parse(trimmed) as {
      html?: unknown
      pageSetup?: DocxPageSetup
      comments?: DocxCommentItem[]
      snapshots?: DocxSnapshot[]
    }
    if (parsed && typeof parsed.html === 'string') {
      return {
        html: parsed.html || '<p></p>',
        pageSetup: parsed.pageSetup ?? {},
        comments: Array.isArray(parsed.comments) ? parsed.comments : [],
        snapshots: Array.isArray(parsed.snapshots) ? parsed.snapshots : []
      }
    }
  } catch {
    // Fallback to raw HTML
  }
  return { html: trimmed, pageSetup: {}, comments: [], snapshots: [] }
}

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

const DocxParagraphSpacing = Extension.create({
  name: 'docxParagraphSpacing',
  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          lineHeight: {
            default: null,
            parseHTML: (el) => el.style.lineHeight || null,
            renderHTML: (attrs) => (attrs.lineHeight ? { style: `line-height: ${attrs.lineHeight}` } : {})
          },
          spaceAfter: {
            default: null,
            parseHTML: (el) => el.style.marginBottom || null,
            renderHTML: (attrs) => (attrs.spaceAfter ? { style: `margin-bottom: ${attrs.spaceAfter}` } : {})
          }
        }
      }
    ]
  }
})

const ManualPageBreak = Node.create({
  name: 'manualPageBreak',
  group: 'block',
  atom: true,
  parseHTML: () => [{ tag: 'div[data-docx-page-break="true"]' }],
  renderHTML: () => [
    'div',
    {
      'data-docx-page-break': 'true',
      class: 'my-4 border-t-2 border-dashed border-muted-foreground/40 pt-1 text-center text-[10px] text-muted-foreground select-none'
    },
    'Page Break'
  ]
})

function RichBlockView({ node }: { node: { attrs: Record<string, string> } }): JSX.Element {
  const kind = node.attrs.kind || 'math'
  const code = node.attrs.code || ''
  const [svg, setSvg] = useState('')
  const mathHtml = useMemo(() => {
    if (kind !== 'math') return ''
    try {
      return katex.renderToString(code, { displayMode: true, throwOnError: false })
    } catch {
      return code
    }
  }, [kind, code])

  useEffect(() => {
    if (kind !== 'mermaid' || !code.trim()) return
    let cancelled = false
    mermaid
      .render(`mmd-${Math.random().toString(36).slice(2, 8)}`, code)
      .then((res) => {
        if (!cancelled) setSvg(res.svg)
      })
      .catch(() => {
        if (!cancelled) setSvg('')
      })
    return () => {
      cancelled = true
    }
  }, [kind, code])

  return (
    <NodeViewWrapper className="my-2 rounded border border-border bg-muted/30 p-2 text-center select-none" contentEditable={false}>
      {kind === 'math' ? (
        <div dangerouslySetInnerHTML={{ __html: mathHtml }} />
      ) : svg ? (
        <div className="flex justify-center overflow-auto" dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <pre className="text-left text-xs text-muted-foreground">{code}</pre>
      )}
    </NodeViewWrapper>
  )
}

const DocxRichBlock = Node.create({
  name: 'docxRichBlock',
  group: 'block',
  atom: true,
  addAttributes: () => ({
    kind: { default: 'math' },
    code: { default: '' }
  }),
  parseHTML: () => [{ tag: 'div[data-docx-rich]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'div',
    { 'data-docx-rich': HTMLAttributes.kind || 'math', 'data-code': HTMLAttributes.code || '' },
    HTMLAttributes.code || ''
  ],
  addNodeView: () => ReactNodeViewRenderer(RichBlockView)
})

const DocxCommentMark = Mark.create({
  name: 'docxComment',
  addAttributes: () => ({
    commentId: { default: null }
  }),
  parseHTML: () => [{ tag: 'span[data-comment-id]' }],
  renderHTML: ({ HTMLAttributes }) => [
    'span',
    { 'data-comment-id': HTMLAttributes.commentId, class: 'bg-amber-300/35 border-b border-amber-500' },
    0
  ]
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
  differentFirstPage?: boolean
  firstPageFooterText?: string
  showPageNumbers?: boolean
  pageNumberStyle?: 'plain' | 'page-of-total' | 'roman'
}

function formatPageLabel(pageNum: number, totalPages: number, style?: 'plain' | 'page-of-total' | 'roman'): string {
  if (style === 'roman') return toRoman(pageNum)
  if (style === 'plain') return String(pageNum)
  return `Page ${pageNum} of ${totalPages}`
}

function createBreakWidget(spec: BreakSpec): HTMLElement {
  const wrap = document.createElement('div')
  wrap.className = 'vault-docx-break-spacer'
  wrap.contentEditable = 'false'
  wrap.style.height = `${spec.height}px`

  const footerTop = Math.max(8, spec.gapOffset - 30)
  const effectiveFooter =
    spec.pageNum === 1 && spec.differentFirstPage ? spec.firstPageFooterText : spec.footerText
  if (effectiveFooter?.trim() || spec.showPageNumbers) {
    const footer = document.createElement('div')
    footer.className = 'vault-docx-break-footer'
    footer.style.top = `${footerTop}px`
    const parts: string[] = []
    if (effectiveFooter?.trim()) parts.push(effectiveFooter.trim())
    if (spec.showPageNumbers) parts.push(formatPageLabel(spec.pageNum, spec.totalPages, spec.pageNumberStyle))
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
  contentClassName,
  keepEditorFocus,
  onChange
}: {
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  label: string
  disabled?: boolean
  align?: 'start' | 'end'
  className?: string
  contentClassName?: string
  keepEditorFocus?: boolean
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
      <DropdownMenuContent
        align={align}
        finalFocus={keepEditorFocus ? false : undefined}
        className={`min-w-36 ${contentClassName ?? ''}`}
      >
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
  const [ribbonTab, setRibbonTab] = useState<'home' | 'insert' | 'layout' | 'review' | 'view'>('home')
  const [showOutline, setShowOutline] = useState(false)
  const [showRuler, setShowRuler] = useState(false)
  const [showComments, setShowComments] = useState(false)
  const [trackChanges, setTrackChanges] = useState(false)
  const [focusMode, setFocusMode] = useState(false)
  const [compareOpen, setCompareOpen] = useState(false)
  const [compareText, setCompareText] = useState('')
  const [slashOpen, setSlashOpen] = useState(false)
  const [codeLangQuery, setCodeLangQuery] = useState('')
  const [tableGridHover, setTableGridHover] = useState<{ r: number; c: number }>({ r: 3, c: 3 })
  const [tableMenuOpen, setTableMenuOpen] = useState(false)
  const [commentFilter, setCommentFilter] = useState<'all' | 'open' | 'resolved'>('all')
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({})
  const [changesOpen, setChangesOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [snapshotLabel, setSnapshotLabel] = useState('')
  const [previewSnapshotId, setPreviewSnapshotId] = useState<string | null>(null)
  const [linkModalOpen, setLinkModalOpen] = useState(false)
  const [linkUrlInput, setLinkUrlInput] = useState('')
  const [linkPopover, setLinkPopover] = useState<{
    href: string
    top: number
    left: number
    placement: 'bottom' | 'top'
  } | null>(null)
  const [linkCopied, setLinkCopied] = useState(false)
  const linkPopoverRef = useRef<HTMLDivElement>(null)
  const [collapsedHeadings, setCollapsedHeadings] = useState<number[]>([])
  const [spellcheckEnabled, setSpellcheckEnabled] = useState(true)
  const [spellcheckLang, setSpellcheckLang] = useState('en-US')
  const [availableSpellLangs, setAvailableSpellLangs] = useState<string[]>(['en-US'])
  const [findMatchCase, setFindMatchCase] = useState(false)
  const [findWholeWord, setFindWholeWord] = useState(false)
  const [findRegex, setFindRegex] = useState(false)
  const [findIndex, setFindIndex] = useState(0)
  const [statsOpen, setStatsOpen] = useState(false)
  const [promptModal, setPromptModal] = useState<{
    title: string
    placeholder: string
    initial?: string
    onSubmit: (val: string) => void
  } | null>(null)
  const [promptInput, setPromptInput] = useState('')
  const [formatPainter, setFormatPainter] = useState<{
    bold?: boolean
    italic?: boolean
    underline?: boolean
    strike?: boolean
    color?: string
    fontFamily?: string
    fontSize?: string
  } | null>(null)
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
  const trackChangesRef = useRef(false)
  trackChangesRef.current = trackChanges

  const [initialPayload] = useState(() => parseDocxPayload(value))
  const [pageSetup, setPageSetup] = useState<DocxPageSetup>(initialPayload.pageSetup)
  const [comments, setComments] = useState<DocxCommentItem[]>(initialPayload.comments)
  const [snapshots, setSnapshots] = useState<DocxSnapshot[]>(initialPayload.snapshots)
  const paperKey: DocxPaperSize =
    pageSetup.paperSize && pageSetup.paperSize in PAPER_DIMENSIONS ? pageSetup.paperSize : 'A4'
  const baseDims = PAPER_DIMENSIONS[paperKey]
  const pageW = pageSetup.orientation === 'landscape' ? baseDims.h : baseDims.w
  const pageH = pageSetup.orientation === 'landscape' ? baseDims.w : baseDims.h
  const marginTopPx = Math.round((pageSetup.margins?.top ?? 0.75) * 96)
  const marginRightPx = Math.round((pageSetup.margins?.right ?? 0.75) * 96)
  const marginBottomPx = Math.round((pageSetup.margins?.bottom ?? 0.75) * 96)
  const marginLeftPx = Math.round((pageSetup.margins?.left ?? 0.75) * 96)

  const serializeDoc = (
    html: string,
    ps: DocxPageSetup,
    nextComments = comments,
    nextSnapshots = snapshots
  ) =>
    JSON.stringify({
      version: 1,
      html,
      pageSetup: ps,
      comments: nextComments,
      ...(nextSnapshots.length ? { snapshots: nextSnapshots } : {})
    })

  const updateTimerRef = useRef<number | null>(null)
  const pageSetupRef = useRef(pageSetup)
  const commentsRef = useRef(comments)
  const snapshotsRef = useRef(snapshots)
  const onChangeRef = useRef(onChange)
  const readOnlyRef = useRef(readOnly)
  pageSetupRef.current = pageSetup
  commentsRef.current = comments
  snapshotsRef.current = snapshots
  onChangeRef.current = onChange
  readOnlyRef.current = readOnly

  const flushDocUpdate = useCallback((ed: {
    state: { doc: { descendants: (cb: (node: { type: { name: string }; textContent: string; attrs: Record<string, unknown> }, pos: number) => void) => void } }
    getHTML: () => string
    isDestroyed?: boolean
  } | null | undefined) => {
    if (updateTimerRef.current !== null) {
      window.clearTimeout(updateTimerRef.current)
      updateTimerRef.current = null
    }
    if (!ed || ed.isDestroyed) return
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

    if (readOnlyRef.current) return
    const serialized = serializeDoc(
      ed.getHTML(),
      pageSetupRef.current,
      commentsRef.current,
      snapshotsRef.current
    )
    if (serialized !== lastSerializedRef.current) {
      lastSerializedRef.current = serialized
      onChangeRef.current(serialized)
    }
  }, [])

  const editor = useEditor({
    editable: !readOnly,
    extensions: [
      StarterKit.configure({ codeBlock: false, link: false }),
      DocxCodeBlock,
      DocxTitleStyle,
      DocxParagraphSpacing,
      DocxIndent,
      ManualPageBreak,
      DocxInsertion,
      DocxDeletion,
      DocxCallout,
      DocxRichBlock,
      DocxCommentMark,
      DocxFootnoteRef,
      DocxFootnoteDef,
      DocxBookmark,
      Underline,
      TextStyle,
      FontFamily,
      FontSize,
      Color,
      Subscript,
      Superscript,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      StyledTable.configure({ resizable: true }),
      TableRow,
      StyledTableHeader,
      StyledTableCell,
      Link.configure({ openOnClick: false }),
      ResizableImage.configure({ allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      DocxCodeHighlight,
      DocxFindHighlight,
      DocxFoldExtension,
      PageBreakExtension
    ],
    editorProps: {
      handleKeyDown(view, event) {
        if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'v') {
          event.preventDefault()
          void navigator.clipboard.readText().then((txt) => {
            if (txt) view.dispatch(view.state.tr.insertText(txt))
          })
          return true
        }
        if (event.key === '/' && !readOnly) {
          const { from } = view.state.selection
          const prevChar = from > 1 ? view.state.doc.textBetween(from - 1, from) : ''
          if (!prevChar || prevChar === ' ') setSlashOpen(true)
        } else if (event.key === 'Escape' && slashOpen) {
          setSlashOpen(false)
          return true
        } else if (slashOpen && event.key !== 'Shift') {
          setSlashOpen(false)
        }
        if (trackChangesRef.current && (event.key === 'Backspace' || event.key === 'Delete')) {
          const { from, to } = view.state.selection
          const delMark = view.state.schema.marks.docxDeletion?.create({
            changeId: crypto.randomUUID(),
            author: 'You',
            timestamp: new Date().toISOString()
          })
          if (!delMark) return false
          const dFrom = from === to ? (event.key === 'Backspace' ? Math.max(1, from - 1) : from) : from
          const dTo = from === to ? (event.key === 'Backspace' ? from : Math.min(view.state.doc.content.size, to + 1)) : to
          if (dFrom < dTo) {
            event.preventDefault()
            view.dispatch(view.state.tr.addMark(dFrom, dTo, delMark))
            return true
          }
        }
        return false
      },
      handleTextInput(view, from, to, text) {
        if (!trackChangesRef.current) return false
        const mark = view.state.schema.marks.docxInsertion?.create({
          changeId: crypto.randomUUID(),
          author: 'You',
          timestamp: new Date().toISOString()
        })
        if (!mark) return false
        const tr = view.state.tr.insertText(text, from, to).addMark(from, from + text.length, mark)
        view.dispatch(tr)
        return true
      },
      handleDrop(view, event) {
        if (readOnlyRef.current) return false
        const files = Array.from(event.dataTransfer?.files ?? []).filter((f) =>
          f.type.startsWith('image/')
        )
        if (!files.length) return false
        event.preventDefault()
        for (const file of files) {
          const reader = new FileReader()
          reader.onload = () => {
            const src = String(reader.result ?? '')
            if (src && !view.isDestroyed) {
              const imgNode = view.state.schema.nodes.image?.create({ src })
              if (imgNode) view.dispatch(view.state.tr.replaceSelectionWith(imgNode))
            }
          }
          reader.readAsDataURL(file)
        }
        return true
      },
      handlePaste(view, event) {
        if (readOnlyRef.current) return false
        const items = Array.from(event.clipboardData?.items ?? [])
        const imageItem = items.find((item) => item.type.startsWith('image/'))
        const file = imageItem?.getAsFile()
        if (!file) return false
        event.preventDefault()
        const reader = new FileReader()
        reader.onload = () => {
          const src = String(reader.result ?? '')
          if (src && !view.isDestroyed) {
            const imgNode = view.state.schema.nodes.image?.create({ src })
            if (imgNode) view.dispatch(view.state.tr.replaceSelectionWith(imgNode))
          }
        }
        reader.readAsDataURL(file)
        return true
      },
      handleDOMEvents: {
        click(_view, event) {
          const anchor = (event.target as HTMLElement | null)?.closest('a[href]') as HTMLAnchorElement | null
          if (!anchor) return false
          event.preventDefault()
          event.stopPropagation()
          const href = (anchor.getAttribute('href') || '').trim()
          const rect = anchor.getBoundingClientRect()
          const popWidth = 300
          const showAbove = window.innerHeight - rect.bottom < 72 && rect.top > 72
          const left = Math.max(8, Math.min(rect.left, window.innerWidth - popWidth - 8))
          const top = showAbove ? rect.top - 8 : rect.bottom + 8
          setLinkPopover({ href, top, left, placement: showAbove ? 'top' : 'bottom' })
          setLinkCopied(false)
          return true
        }
      },
      handleClick(view, _pos, event) {
        const target = event.target as HTMLElement | null
        const fnRef = target?.closest('sup[data-docx-footnote]') as HTMLElement | null
        if (fnRef) {
          const id = fnRef.getAttribute('data-docx-footnote')
          const dest = view.dom.querySelector(`div[data-docx-footnote-def="${id}"]`)
          if (dest) dest.scrollIntoView({ behavior: 'smooth', block: 'center' })
          return true
        }
        const fnDef = target?.closest('div[data-docx-footnote-def]') as HTMLElement | null
        if (fnDef && (event.ctrlKey || event.metaKey || event.offsetX < 28)) {
          const id = fnDef.getAttribute('data-docx-footnote-def')
          const src = view.dom.querySelector(`sup[data-docx-footnote="${id}"]`)
          if (src) src.scrollIntoView({ behavior: 'smooth', block: 'center' })
          return true
        }
        if (target?.closest('a[href]')) return false
        setLinkPopover(null)
        return false
      }
    },
    content: initialPayload.html,
    onUpdate: ({ editor: ed }) => {
      if (updateTimerRef.current !== null) window.clearTimeout(updateTimerRef.current)
      updateTimerRef.current = window.setTimeout(() => flushDocUpdate(ed), 250)
    },
    onBlur: ({ editor: ed }) => {
      if (updateTimerRef.current !== null) flushDocUpdate(ed)
    }
  })

  useEffect(() => {
    return () => {
      if (updateTimerRef.current !== null) flushDocUpdate(editor)
    }
  }, [editor, flushDocUpdate])
  const selectionStyle = useEditorState({
    editor,
    selector: ({ editor }) => {
      const heading = editor?.getAttributes('heading').level
      const textStyle = editor?.getAttributes('textStyle') ?? {}
      return {
        image: editor?.isActive('image') ? editor.getAttributes('image') : null,
        fontFamily: (textStyle.fontFamily as string) || '',
        fontSize: (textStyle.fontSize as string) || '',
        block: editor?.isActive('paragraph', { docxTitle: true })
          ? 'title'
          : editor?.isActive('codeBlock')
            ? 'code'
            : heading >= 1 && heading <= 3 && editor?.isActive('heading') ? `h${heading}` : 'p',
        codeLanguage: editor?.isActive('codeBlock')
          ? ((editor.getAttributes('codeBlock').language as string | null) ?? null)
          : undefined,
        selectedText:
          editor && !editor.state.selection.empty
            ? editor.state.doc.textBetween(
                editor.state.selection.from,
                editor.state.selection.to,
                ' '
              )
            : '',
        tableStyle: editor?.isActive('table')
          ? ((editor.getAttributes('table').tableStyle as string) || 'bordered')
          : 'bordered'
      }
    }
  })
  const selectedImage = selectionStyle?.image

  const PAGE_PAD_TOP = Math.max(24, marginTopPx)
  const PAGE_PAD_BOTTOM = Math.max(24, marginBottomPx)
  const PAGE_GAP = 24
  const pageStride = pageH + PAGE_GAP
  const footerReserve =
    pageSetup.footerText?.trim() || pageSetup.firstPageFooterText?.trim() || pageSetup.showPageNumbers ? 32 : 0
  const headerReserve = pageSetup.headerText?.trim() ? 28 : 0

  useEffect(() => {
    const pageEl = pageRef.current
    const host = proseWrapRef.current
    if (!pageEl || !host || !editor) return

    let rafId = 0
    let lastSpecsSig = ''
    let isDispatching = false
    let pendingRepaginate = false
    const paginate = (): void => {
      if (isDispatching) {
        pendingRepaginate = true
        return
      }
      cancelAnimationFrame(rafId)
      rafId = requestAnimationFrame(() => {
        const tiptapEl = host.querySelector('.tiptap') as HTMLElement | null
        if (!tiptapEl || editor.isDestroyed) return

        const scale = zoomScale / 100
        const pageTop = pageEl.getBoundingClientRect().top
        const spacers = Array.from(
          tiptapEl.querySelectorAll('.vault-docx-break-spacer')
        ) as HTMLElement[]
        const spacerMetrics = spacers.map((s) => ({
          top: s.getBoundingClientRect().top,
          height: s.offsetHeight
        }))

        // Single-pass layout read across all top-level blocks, subtracting any break spacers above each block
        const rawBlocks: Array<{ el: HTMLElement; top: number; height: number }> = []
        for (const node of Array.from(tiptapEl.children) as HTMLElement[]) {
          if (node.classList.contains('vault-docx-break-spacer')) continue
          const rect = node.getBoundingClientRect()
          let aboveOffset = 0
          let insideOffset = 0
          for (const sp of spacerMetrics) {
            if (sp.top < rect.top - 1) aboveOffset += sp.height
            else if (sp.top >= rect.top - 1 && sp.top < rect.bottom) insideOffset += sp.height
          }
          rawBlocks.push({
            el: node,
            top: (rect.top - pageTop) / scale - aboveOffset,
            height: Math.max(0, rect.height / scale - insideOffset)
          })
        }

        const spacerOffsetAbove = (clientTop: number): number => {
          let sum = 0
          for (const sp of spacerMetrics) {
            if (sp.top < clientTop - 1) sum += sp.height
          }
          return sum
        }
        const maxBlockH = pageH - PAGE_PAD_TOP - PAGE_PAD_BOTTOM - footerReserve - headerReserve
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
                (lastRect.bottom - pageTop) / scale - spacerOffsetAbove(lastRect.bottom) + pushedOffset >
                  usableBottom
              ) {
                // Binary search character index where line crosses usableBottom
                let lo = 0
                let hi = len
                while (lo < hi) {
                  const mid = (lo + hi) >> 1
                  range.setStart(textNode, mid)
                  range.setEnd(textNode, Math.min(len, mid + 1))
                  const r = range.getBoundingClientRect()
                  const lineBottom =
                    (r.bottom - pageTop) / scale - spacerOffsetAbove(r.bottom) + pushedOffset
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
                    lineTop:
                      (lineRect.top - pageTop) / scale -
                      spacerOffsetAbove(lineRect.top) +
                      pushedOffset
                  }
                }
              }
            }
            textNode = walker.nextNode() as Text | null
          }
          return null
        }

        let forceNextPage = false
        for (const block of rawBlocks) {
          const top = block.top + pushedOffset
          const height = block.height
          const p = Math.max(currentPage, Math.floor(top / pageStride))
          const usableBottom = p * pageStride + pageH - PAGE_PAD_BOTTOM - footerReserve

          if (block.el.hasAttribute('data-docx-page-break')) {
            forceNextPage = true
            continue
          }

          if (!forceNextPage && top + height <= usableBottom) continue
          forceNextPage = false

          if (height <= maxBlockH) {
            const nextStart = (p + 1) * pageStride + PAGE_PAD_TOP + headerReserve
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
                differentFirstPage: pageSetup.differentFirstPage,
                firstPageFooterText: pageSetup.firstPageFooterText,
                showPageNumbers: pageSetup.showPageNumbers
              })
              pushedOffset += push
              currentPage = p + 1
            }
          } else {
            // Tall paragraph/block: split at the first text line crossing usableBottom
            const lineHit = findTextLineBreak(block.el, usableBottom)
            if (lineHit) {
              const nextStart = (p + 1) * pageStride + PAGE_PAD_TOP + headerReserve
              const push = Math.ceil(nextStart - lineHit.lineTop)
              if (push > 0) {
                rawBreaks.push({
                  pos: lineHit.pos,
                  height: push,
                  gapOffset: Math.max(0, p * pageStride + pageH - lineHit.lineTop),
                  pageNum: p + 1,
                  headerText: pageSetup.headerText,
                  footerText: pageSetup.footerText,
                  differentFirstPage: pageSetup.differentFirstPage,
                  firstPageFooterText: pageSetup.firstPageFooterText,
                  showPageNumbers: pageSetup.showPageNumbers
                })
                pushedOffset += push
                currentPage = p + 1
              }
            }
          }
        }

        const lastBlock = rawBlocks[rawBlocks.length - 1]
        const lastBottom = lastBlock ? lastBlock.top + lastBlock.height + pushedOffset : PAGE_PAD_TOP
        const overflowCount =
          lastBlock && lastBlock.height > maxBlockH
            ? Math.ceil((lastBottom + PAGE_PAD_BOTTOM + footerReserve) / pageStride)
            : 1
        const nextCount = Math.max(1, currentPage + 1, overflowCount)
    const specs: BreakSpec[] = rawBreaks.map((b) => ({
          ...b,
          totalPages: nextCount,
          pageNumberStyle: pageSetup.pageNumberStyle
        }))

        const nextSpecsSig = JSON.stringify(specs)
        if (nextSpecsSig !== lastSpecsSig) {
          lastSpecsSig = nextSpecsSig
          const scrollWrap = pageEl.parentElement
          const prevScrollTop = scrollWrap?.scrollTop ?? 0
          isDispatching = true
          editor.view.dispatch(editor.state.tr.setMeta(PAGE_BREAK_PLUGIN_KEY, specs))
          if (scrollWrap && Math.abs(scrollWrap.scrollTop - prevScrollTop) > 1) {
            scrollWrap.scrollTop = prevScrollTop
          }
          requestAnimationFrame(() => {
            isDispatching = false
            if (pendingRepaginate) {
              pendingRepaginate = false
              paginate()
            }
          })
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
  }, [editor, pageH, pageStride, zoomScale, noteId, footerReserve, headerReserve, marginTopPx, marginBottomPx, pageSetup.headerText, pageSetup.footerText, pageSetup.differentFirstPage, pageSetup.firstPageFooterText, pageSetup.showPageNumbers, pageSetup.pageNumberStyle])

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
    const sc = window.api?.spellcheck
    if (!sc) return
    void sc.getState().then((st) => {
      setSpellcheckEnabled(st.enabled)
      if (st.languages?.[0]) setSpellcheckLang(st.languages[0])
      if (st.availableLanguages?.length) setAvailableSpellLangs(st.availableLanguages)
    })
  }, [])

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    editor.view.dom.setAttribute('spellcheck', String(spellcheckEnabled))
  }, [editor, spellcheckEnabled])

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    const toggle = (pos: number): void => {
      setCollapsedHeadings((prev) =>
        prev.includes(pos) ? prev.filter((p) => p !== pos) : [...prev, pos]
      )
    }
    const tr = editor.state.tr
      .setMeta(FOLD_PLUGIN_KEY, { collapsedPositions: collapsedHeadings, onToggle: toggle })
      .setMeta('addToHistory', false)
      .setMeta('preventUpdate', true)
    editor.view.dispatch(tr)
  }, [editor, collapsedHeadings, headings])

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    const ranges =
      showFind && findText
        ? findTextRanges(editor.state.doc, findText, {
            matchCase: findMatchCase,
            wholeWord: findWholeWord,
            regex: findRegex
          })
        : []
    const tr = editor.state.tr
      .setMeta(FIND_HIGHLIGHT_PLUGIN_KEY, {
        ranges,
        activeIndex: ranges.length ? findIndex % ranges.length : -1
      })
      .setMeta('addToHistory', false)
      .setMeta('preventUpdate', true)
    editor.view.dispatch(tr)
  }, [editor, showFind, findText, findMatchCase, findWholeWord, findRegex, findIndex, editor?.state.doc])

  useEffect(() => {
    if (!editor || value === lastSerializedRef.current) return
    lastSerializedRef.current = value
    const next = parseDocxPayload(value)
    setPageSetup(next.pageSetup)
    setComments(next.comments)
    setSnapshots(next.snapshots)
    editor.commands.setContent(next.html, { emitUpdate: false })
  }, [editor, value])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (containerRef.current?.contains(document.activeElement)) {
          e.preventDefault()
          setShowFind(true)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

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

  function openPromptModal(
    title: string,
    placeholder: string,
    initial: string,
    onSubmit: (val: string) => void
  ): void {
    setPromptInput(initial)
    setPromptModal({ title, placeholder, initial, onSubmit })
  }

  useEffect(() => {
    if (!linkPopover) return
    const onPointerDown = (e: PointerEvent): void => {
      const target = e.target as HTMLElement | null
      if (linkPopoverRef.current?.contains(target)) return
      if (target?.closest('a[href]')) return
      setLinkPopover(null)
    }
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setLinkPopover(null)
    }
    const onScroll = (): void => setLinkPopover(null)
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [linkPopover])

  function jumpToInternalTarget(slug: string): boolean {
    if (!editor || editor.isDestroyed) return false
    const view = editor.view
    const bm = view.dom.querySelector(`span[data-docx-bookmark="${CSS.escape(slug)}"]`)
    if (bm) {
      bm.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return true
    }
    let foundPos: number | null = null
    view.state.doc.descendants((node, p) => {
      if (foundPos === null && node.type.name === 'heading' && slugifyHeading(node.textContent) === slug) {
        foundPos = p + 1
      }
    })
    if (foundPos !== null) {
      const domAt = view.domAtPos(foundPos).node
      const el = domAt instanceof HTMLElement ? domAt : domAt.parentElement
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return true
    }
    return false
  }

  function handleOpenPopoverLink(href: string): void {
    if (href.startsWith('#')) {
      if (!jumpToInternalTarget(href.slice(1))) {
        toast.info(`Target "${href}" not found in document`)
      }
    } else if (/^https?:\/\//i.test(href)) {
      if (window.api?.archflow?.openExternalUrl) {
        void window.api.archflow.openExternalUrl(href)
      } else {
        window.open(href, '_blank', 'noopener,noreferrer')
      }
    } else {
      toast.info(`Link: ${href}`)
    }
    setLinkPopover(null)
  }

  function handleInsertLink(): void {
    if (!editor) return
    const prev = (editor.getAttributes('link').href as string | undefined) || 'https://'
    setLinkUrlInput(prev)
    setLinkModalOpen(true)
  }

  function applyLink(rawUrl: string): void {
    if (!editor) return
    const url = rawUrl.trim()
    if (!url) editor.chain().focus().unsetLink().run()
    else editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
    setLinkModalOpen(false)
  }

  function handleInsertBookmark(): void {
    if (!editor || readOnly) return
    openPromptModal('Insert Bookmark', 'e.g. summary-section', '', (raw) => {
      const name = slugifyHeading(raw)
      if (!name) return
      editor.chain().focus().insertContent({ type: 'docxBookmark', attrs: { name } }).run()
      toast.success(`Inserted bookmark #${name}`)
    })
  }

  function handleTransformCase(mode: 'upper' | 'lower' | 'title'): void {
    if (!editor || readOnly) return
    const { from, to, empty } = editor.state.selection
    if (empty) {
      toast.info('Select text first to change case')
      return
    }
    const text = editor.state.doc.textBetween(from, to, '\n', '\n')
    const next = transformTextCase(text, mode)
    editor.view.dispatch(editor.state.tr.insertText(next, from, to))
  }

  function persistSnapshots(nextSnapshots: DocxSnapshot[]): void {
    setSnapshots(nextSnapshots)
    if (!editor || readOnly) return
    const serialized = serializeDoc(editor.getHTML(), pageSetup, comments, nextSnapshots)
    lastSerializedRef.current = serialized
    onChange(serialized)
  }

  function handleSaveSnapshot(): void {
    if (!editor || readOnly) return
    const label = snapshotLabel.trim() || `Snapshot ${snapshots.length + 1}`
    const snap: DocxSnapshot = {
      id: crypto.randomUUID(),
      label,
      createdAt: new Date().toISOString(),
      html: editor.getHTML()
    }
    persistSnapshots([snap, ...snapshots])
    setSnapshotLabel('')
    toast.success(`Saved "${label}"`)
  }

  function handleRestoreSnapshot(snap: DocxSnapshot): void {
    if (!editor || readOnly) return
    editor.commands.setContent(snap.html)
    setHistoryOpen(false)
    toast.success(`Restored "${snap.label}"`)
  }

  function jumpToComment(commentId: string): void {
    if (!editor) return
    let found: { from: number; to: number } | null = null
    editor.state.doc.descendants((node, pos) => {
      if (found) return
      if (node.isText && node.marks.some((m) => m.type.name === 'docxComment' && m.attrs.commentId === commentId)) {
        found = { from: pos, to: pos + node.nodeSize }
      }
    })
    if (found) {
      editor.chain().focus().setTextSelection(found).scrollIntoView().run()
    } else {
      toast.info('Comment anchor not found in document')
    }
  }

  function handleReplyComment(commentId: string): void {
    const text = (replyDrafts[commentId] ?? '').trim()
    if (!text) return
    const next = comments.map((c) =>
      c.id === commentId
        ? {
            ...c,
            replies: [
              ...(c.replies ?? []),
              {
                id: crypto.randomUUID(),
                text,
                author: 'You',
                createdAt: new Date().toISOString()
              }
            ]
          }
        : c
    )
    persistComments(next)
    setReplyDrafts((prev) => ({ ...prev, [commentId]: '' }))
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

  function handleInsertToc(): void {
    if (!editor || readOnly) return
    if (headings.length === 0) {
      toast.info('Add headings (H1–H3) first to generate a Table of Contents')
      return
    }
    const items = headings
      .map((h) => `<li>${'  '.repeat(Math.max(0, h.level - 1))}${h.text}</li>`)
      .join('')
    editor.chain().focus().insertContent(`<div data-docx-callout="info"><p><strong>Table of Contents</strong></p><ul>${items}</ul></div>`).run()
  }

  async function handleExportPdf(): Promise<void> {
    if (!window.api?.docx?.exportPdf) {
      window.print()
      return
    }
    const res = await window.api.docx.exportPdf({ defaultName: fileName })
    if (res.canceled) return
    if (!res.ok) {
      toast.error(res.error || 'Failed to export PDF')
      return
    }
    toast.success('Exported PDF')
  }

  function handleReplaceAll(): void {
    if (!editor || !findText || readOnly) return
    const { doc, tr } = editor.state
    const ranges = findTextRanges(doc, findText, {
      matchCase: findMatchCase,
      wholeWord: findWholeWord,
      regex: findRegex
    })
    if (!ranges.length) {
      toast.info('No matches found')
      return
    }
    for (const { from, to } of ranges.reverse()) tr.insertText(replaceText, from, to)
    editor.view.dispatch(tr)
    toast.success(`Replaced ${ranges.length} ${ranges.length === 1 ? 'match' : 'matches'}`)
  }

  function persistComments(nextComments: DocxCommentItem[]): void {
    setComments(nextComments)
    if (!editor || readOnly) return
    const serialized = serializeDoc(editor.getHTML(), pageSetup, nextComments, snapshots)
    lastSerializedRef.current = serialized
    onChange(serialized)
  }

  function handleAddComment(): void {
    if (!editor || readOnly) return
    const { from, to } = editor.state.selection
    const quote = from < to ? editor.state.doc.textBetween(from, to, ' ') : ''
    openPromptModal('Add Comment', 'Write your comment…', '', (text) => {
      if (!text.trim()) return
      const id = crypto.randomUUID()
      if (from < to) {
        editor.chain().focus().setTextSelection({ from, to }).setMark('docxComment', { commentId: id }).run()
      }
      persistComments([
        ...comments,
        {
          id,
          quote: quote || '(Document note)',
          text: text.trim(),
          author: 'You',
          createdAt: new Date().toISOString(),
          replies: []
        }
      ])
      setShowComments(true)
    })
  }

  function handleResolveSingleChange(
    kind: 'ins' | 'del',
    action: 'accept' | 'reject',
    from: number,
    to: number
  ): void {
    if (!editor || readOnly) return
    const { tr, schema } = editor.state
    const mark = kind === 'ins' ? schema.marks.docxInsertion : schema.marks.docxDeletion
    const keepText = (kind === 'ins' && action === 'accept') || (kind === 'del' && action === 'reject')
    if (keepText) {
      if (mark) tr.removeMark(from, to, mark)
    } else {
      tr.delete(from, to)
    }
    editor.view.dispatch(tr)
  }

  function handleAcceptAllChanges(): void {
    if (!editor || readOnly) return
    const { tr, doc, schema } = editor.state
    const ins = schema.marks.docxInsertion
    const del = schema.marks.docxDeletion
    if (ins) tr.removeMark(0, doc.content.size, ins)
    if (del) {
      const ranges: Array<{ from: number; to: number }> = []
      doc.descendants((node, pos) => {
        if (node.isText && node.marks.some((m) => m.type === del)) {
          ranges.push({ from: pos, to: pos + node.nodeSize })
        }
      })
      for (const r of ranges.reverse()) tr.delete(r.from, r.to)
    }
    editor.view.dispatch(tr)
    toast.success('Accepted all tracked changes')
  }

  function handleRejectAllChanges(): void {
    if (!editor || readOnly) return
    const { tr, doc, schema } = editor.state
    const ins = schema.marks.docxInsertion
    const del = schema.marks.docxDeletion
    if (del) tr.removeMark(0, doc.content.size, del)
    if (ins) {
      const ranges: Array<{ from: number; to: number }> = []
      doc.descendants((node, pos) => {
        if (node.isText && node.marks.some((m) => m.type === ins)) {
          ranges.push({ from: pos, to: pos + node.nodeSize })
        }
      })
      for (const r of ranges.reverse()) tr.delete(r.from, r.to)
    }
    editor.view.dispatch(tr)
    toast.success('Rejected all tracked changes')
  }

  function handleToggleFormatPainter(): void {
    if (!editor) return
    if (formatPainter) {
      setFormatPainter(null)
      return
    }
    setFormatPainter({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      color: (editor.getAttributes('textStyle').color as string) || undefined,
      fontFamily: (editor.getAttributes('textStyle').fontFamily as string) || undefined,
      fontSize: (editor.getAttributes('textStyle').fontSize as string) || undefined
    })
  }

  function applyFormatPainter(): void {
    if (!editor || !formatPainter || readOnly) return
    const chain = editor.chain().focus()
    if (formatPainter.bold) chain.setBold()
    else chain.unsetBold()
    if (formatPainter.italic) chain.setItalic()
    else chain.unsetItalic()
    if (formatPainter.underline) chain.setUnderline()
    else chain.unsetUnderline()
    if (formatPainter.strike) chain.setStrike()
    else chain.unsetStrike()
    if (formatPainter.color) chain.setColor(formatPainter.color)
    else chain.unsetColor()
    if (formatPainter.fontFamily) chain.setFontFamily(formatPainter.fontFamily)
    else chain.unsetFontFamily()
    if (formatPainter.fontSize) chain.setFontSize(formatPainter.fontSize)
    else chain.unsetFontSize()
    chain.run()
    setFormatPainter(null)
  }

  async function handleCopyMarkdown(): Promise<void> {
    if (!editor) return
    await navigator.clipboard.writeText(htmlToMarkdown(editor.getHTML()))
    toast.success('Copied document as Markdown')
  }

  async function handlePasteMarkdown(): Promise<void> {
    if (!editor || readOnly) return
    try {
      const md = await navigator.clipboard.readText()
      if (!md.trim()) return
      editor.chain().focus().insertContent(markdownToHtml(md)).run()
      toast.success('Inserted Markdown content')
    } catch {
      toast.error('Clipboard read not available')
    }
  }

  function handleApplyTemplate(key: DocxTemplateKey): void {
    if (!editor || readOnly) return
    editor.commands.setContent(getDocxTemplateHtml(key))
    toast.success('Applied template')
  }

  const plainText = editor?.getText() ?? ''
  const docStats = computeDocStats(plainText, editor?.getHTML() ?? '')
  const wordCount = docStats.words
  const charCount = docStats.chars
  const readMins = docStats.readingMinutes
  const selectedText = selectionStyle?.selectedText ?? ''
  const selectedWords = selectedText.trim() ? selectedText.trim().split(/\s+/).length : 0
  const selectedChars = selectedText.length
  const trackedChanges = useMemo(() => {
    if (!editor) return []
    const items: Array<{
      key: string
      kind: 'ins' | 'del'
      text: string
      author: string
      timestamp?: string
      from: number
      to: number
    }> = []
    editor.state.doc.descendants((node, pos) => {
      if (!node.isText) return
      for (const mark of node.marks) {
        if (mark.type.name === 'docxInsertion' || mark.type.name === 'docxDeletion') {
          items.push({
            key: `${mark.attrs.changeId || pos}-${pos}`,
            kind: mark.type.name === 'docxInsertion' ? 'ins' : 'del',
            text: node.text || '',
            author: (mark.attrs.author as string) || 'You',
            timestamp: (mark.attrs.timestamp as string) || undefined,
            from: pos,
            to: pos + node.nodeSize
          })
        }
      }
    })
    return items
  }, [editor, editor?.state.doc])
  const docBookmarks = useMemo(() => {
    if (!editor) return []
    const names: string[] = []
    editor.state.doc.descendants((node) => {
      if (node.type.name === 'docxBookmark' && node.attrs.name) {
        const n = String(node.attrs.name)
        if (!names.includes(n)) names.push(n)
      }
    })
    return names
  }, [editor, editor?.state.doc])
  const searchDoc = editor?.state.doc
  const findMatches = useMemo(
    () =>
      showFind && searchDoc && findText
        ? findTextRanges(searchDoc, findText, {
            matchCase: findMatchCase,
            wholeWord: findWholeWord,
            regex: findRegex
          })
        : [],
    [showFind, searchDoc, findText, findMatchCase, findWholeWord, findRegex]
  )
  const matchCount = findMatches.length

  function jumpToMatch(delta: 1 | -1, keepInputFocus = false): void {
    if (!editor || findMatches.length === 0) return
    const nextIdx = (findIndex + delta + findMatches.length) % findMatches.length
    setFindIndex(nextIdx)
    const hit = findMatches[nextIdx]
    const chain = keepInputFocus ? editor.chain() : editor.chain().focus()
    chain.setTextSelection(hit).scrollIntoView().run()
  }

  return (
    <article
      ref={containerRef}
      className="vault-docx-document"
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
          <span className="vault-mdx-file-icon" data-ext="docx">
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
        <div className="vault-pptx-ribbon-shell">
          <div className="vault-pptx-ribbon-tabs">
            <div className="vault-pptx-ribbon-group pb-1">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-xs font-medium" />
                  }
                >
                  <FileText size={13} />
                  <span>File</span>
                  <ChevronDown size={11} className="opacity-65" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-56 p-1">
                  <DropdownMenuItem className="cursor-pointer" onClick={() => void handleImportDocx()}>
                    <Upload size={14} className="text-muted-foreground" />
                    <span>Import .docx…</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={() => void handleExportDocx()}>
                    <Download size={14} className="text-muted-foreground" />
                    <span>Export .docx…</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={() => void handleExportPdf()}>
                    <Printer size={14} className="text-muted-foreground" />
                    <span>Export PDF…</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={() => void handleCopyMarkdown()}>
                    <FileText size={14} className="text-muted-foreground" />
                    <span>Copy as Markdown</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={() => void handlePasteMarkdown()}>
                    <FileText size={14} className="text-muted-foreground" />
                    <span>Paste Markdown</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="cursor-pointer" onClick={() => window.print()}>
                    <Printer size={14} className="text-muted-foreground" />
                    <span>Print / Save PDF…</span>
                  </DropdownMenuItem>
                  {(
                    [
                      ['meeting', 'Template: Meeting Notes'],
                      ['brief', 'Template: Project Brief'],
                      ['spec', 'Template: Technical Spec'],
                      ['resume', 'Template: Resume']
                    ] as const
                  ).map(([key, label]) => (
                    <DropdownMenuItem key={key} className="cursor-pointer" onClick={() => handleApplyTemplate(key)}>
                      <FileText size={14} className="text-muted-foreground" />
                      <span>{label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="nv-tabs" role="tablist" aria-label="Document ribbon">
              {(
                [
                  ['home', 'Home'],
                  ['insert', 'Insert'],
                  ['layout', 'Layout'],
                  ['review', 'Review'],
                  ['view', 'View']
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={ribbonTab === id}
                  className="vault-pptx-ribbon-tab"
                  onClick={() => setRibbonTab(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <span className="vault-pptx-ribbon-meta">
              {wordCount} words · {pageCount} {pageCount === 1 ? 'page' : 'pages'}
            </span>
          </div>

          <div className="vault-pptx-ribbon-panel" role="toolbar" aria-label="Document formatting">
            {ribbonTab === 'home' && (
              <>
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
            <HintTooltip label="Format Painter">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-pressed={formatPainter !== null}
                onClick={handleToggleFormatPainter}
              >
                <Paintbrush size={14} />
              </Button>
            </HintTooltip>
          </div>

          <span className="vault-pptx-ribbon-sep" aria-hidden="true" />

          <div className="vault-pptx-ribbon-group">
            <SelectMenu
              label="Block style"
              keepEditorFocus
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
              keepEditorFocus
              value={selectionStyle?.fontFamily ?? ''}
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
            {(() => {
              const currentSize = selectionStyle?.fontSize ?? ''
              const hasCustomSize =
                !!currentSize && !(DOCX_FONT_SIZES as readonly string[]).includes(currentSize)
              return (
                <SelectMenu
                  label="Font size"
                  keepEditorFocus
                  value={currentSize}
                  className="w-16 tabular-nums"
                  contentClassName="max-h-72 overflow-y-auto"
                  options={[
                    { value: '', label: 'Size' },
                    ...(hasCustomSize ? [{ value: currentSize, label: currentSize }] : []),
                    ...DOCX_FONT_SIZES.map((s) => ({ value: s, label: s.replace(/pt$/, '') }))
                  ]}
                  onChange={(s) => {
                    requestAnimationFrame(() => {
                      if (!s) editor.chain().focus().unsetFontSize().run()
                      else editor.chain().focus().setFontSize(s).run()
                    })
                  }}
                />
              )
            })()}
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
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 cursor-pointer px-1.5 text-xs font-medium"
                    title="Change text case"
                    aria-label="Change text case"
                  />
                }
              >
                Aa
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-36">
                <DropdownMenuItem onClick={() => handleTransformCase('upper')}>UPPERCASE</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleTransformCase('lower')}>lowercase</DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleTransformCase('title')}>Title Case</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
            <HintTooltip label="Decrease indent (Shift+Tab)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Decrease indent"
                onClick={() => {
                  if (editor.isActive('listItem')) editor.chain().focus().liftListItem('listItem').run()
                  else if (editor.isActive('taskItem')) editor.chain().focus().liftListItem('taskItem').run()
                  else {
                    const typeName = editor.isActive('heading') ? 'heading' : 'paragraph'
                    const cur = Number(editor.getAttributes(typeName).indent) || 0
                    editor.chain().focus().updateAttributes(typeName, { indent: Math.max(0, cur - 1) }).run()
                  }
                }}
              >
                <IndentDecrease size={14} />
              </Button>
            </HintTooltip>
            <HintTooltip label="Increase indent (Tab)">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Increase indent"
                onClick={() => {
                  if (editor.isActive('listItem')) editor.chain().focus().sinkListItem('listItem').run()
                  else if (editor.isActive('taskItem')) editor.chain().focus().sinkListItem('taskItem').run()
                  else {
                    const typeName = editor.isActive('heading') ? 'heading' : 'paragraph'
                    const cur = Number(editor.getAttributes(typeName).indent) || 0
                    editor.chain().focus().updateAttributes(typeName, { indent: Math.min(8, cur + 1) }).run()
                  }
                }}
              >
                <IndentIncrease size={14} />
              </Button>
            </HintTooltip>
          </div>
          </>
          )}

          {ribbonTab === 'insert' && (
          <div className="vault-pptx-ribbon-group">
            <HintTooltip label="Blockquote / Callout">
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
            <DropdownMenu onOpenChange={(open) => { if (!open) setCodeLangQuery('') }}>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant={editor.isActive('codeBlock') ? 'secondary' : 'ghost'}
                    size="sm"
                    className="h-7 cursor-pointer gap-1 px-2 text-xs"
                    title="Insert or highlight code block"
                    aria-label="Code block language"
                  />
                }
              >
                <Code2 size={13} />
                <span>
                  {editor.isActive('codeBlock')
                    ? codeLanguageLabel(selectionStyle?.codeLanguage)
                    : 'Code'}
                </span>
                <ChevronDown size={11} className="opacity-60" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56 p-1.5">
                <div className="mb-1.5">
                  <Input
                    value={codeLangQuery}
                    onChange={(e) => setCodeLangQuery(e.target.value)}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder="Search language…"
                    className="h-7 text-xs"
                  />
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {[
                    { id: '__auto__', name: 'Auto-detect', value: null as string | null },
                    { id: 'plaintext', name: 'Plain text', value: 'plaintext' as string | null },
                    ...docxCodeLanguages.map((l) => ({ id: l.id, name: l.name, value: l.id as string | null }))
                  ]
                    .filter((item) => {
                      const q = codeLangQuery.trim().toLowerCase()
                      return !q || item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q)
                    })
                    .map((item) => {
                      const isActive =
                        editor.isActive('codeBlock') &&
                        ((selectionStyle?.codeLanguage ?? null) === item.value)
                      return (
                        <DropdownMenuItem
                          key={item.id}
                          onClick={() => {
                            const chain = editor.chain().focus()
                            if (editor.isActive('codeBlock')) {
                              chain.updateAttributes('codeBlock', { language: item.value }).run()
                            } else {
                              chain.setCodeBlock(item.value ? { language: item.value } : undefined).run()
                            }
                            setCodeLangQuery('')
                          }}
                        >
                          <span className="truncate">{item.name}</span>
                          {isActive && <Check size={13} className="ml-auto shrink-0" />}
                        </DropdownMenuItem>
                      )
                    })}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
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
            <HintTooltip label="Insert Page Break">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => editor.chain().focus().insertContent({ type: 'manualPageBreak' }).run()}
              >
                <ScissorsLineDashed size={13} /> Page Break
              </Button>
            </HintTooltip>
            <HintTooltip label="Insert Footnote">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-xs"
                onClick={() => {
                  openPromptModal('Insert Footnote', 'Footnote text…', '', (note) => {
                    if (!note.trim()) return
                    let count = 0
                    editor.state.doc.descendants((node) => {
                      if (node.type.name === 'docxFootnoteRef') count++
                    })
                    const num = count + 1
                    const id = `fn-${Date.now().toString(36)}-${num}`
                    editor
                      .chain()
                      .focus()
                      .insertContent({ type: 'docxFootnoteRef', attrs: { id, num } })
                      .run()
                    editor.commands.insertContentAt(editor.state.doc.content.size, {
                      type: 'docxFootnoteDef',
                      attrs: { id, num },
                      content: [{ type: 'text', text: note.trim() }]
                    })
                  })
                }}
              >
                Footnote
              </Button>
            </HintTooltip>
            <HintTooltip label="Insert Table of Contents">
              <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleInsertToc}>
                TOC
              </Button>
            </HintTooltip>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 cursor-pointer gap-1 px-2 text-xs"
                    title="Insert Callout Box"
                  />
                }
              >
                Callout <ChevronDown size={11} className="opacity-60" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-36">
                {DOCX_CALLOUT_TONES.map(({ value: tone, label }) => (
                  <DropdownMenuItem
                    key={tone}
                    onClick={() =>
                      editor
                        .chain()
                        .focus()
                        .insertContent(`<div data-docx-callout="${tone}"><p>${label} note…</p></div>`)
                        .run()
                    }
                  >
                    {label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <HintTooltip label="Insert Bookmark">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Insert bookmark"
                onClick={handleInsertBookmark}
              >
                <Bookmark size={14} />
              </Button>
            </HintTooltip>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Insert Date / Time"
                    aria-label="Insert date or time"
                  />
                }
              >
                <CalendarDays size={14} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                {(
                  [
                    ['iso', 'ISO Date'],
                    ['long', 'Long Date'],
                    ['datetime', 'Date & Time'],
                    ['time', 'Time']
                  ] as const
                ).map(([kind, label]) => (
                  <DropdownMenuItem
                    key={kind}
                    onClick={() => editor.chain().focus().insertContent(formatDocxDate(kind)).run()}
                  >
                    <span>{label}</span>
                    <span className="ml-auto text-[10px] text-muted-foreground">{formatDocxDate(kind)}</span>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Insert Symbol / Emoji"
                    aria-label="Insert symbol or emoji"
                  />
                }
              >
                <Smile size={14} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-60 p-1.5">
                <div className="grid grid-cols-8 gap-0.5">
                  {DOCX_SYMBOLS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-sm hover:bg-accent"
                      onClick={() => editor.chain().focus().insertContent(sym).run()}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            <HintTooltip label="Insert Math (KaTeX)">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => {
                  openPromptModal('Insert LaTeX Equation', 'E = mc^2', 'E = mc^2', (code) => {
                    if (code.trim()) {
                      editor.chain().focus().insertContent({ type: 'docxRichBlock', attrs: { kind: 'math', code: code.trim() } }).run()
                    }
                  })
                }}
              >
                Math
              </Button>
            </HintTooltip>
            <HintTooltip label="Insert Mermaid Diagram">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => {
                  openPromptModal('Insert Mermaid Diagram', 'graph LR; A-->B;', 'graph LR\n  A[Start] --> B[Done]', (code) => {
                    if (code.trim()) {
                      editor.chain().focus().insertContent({ type: 'docxRichBlock', attrs: { kind: 'mermaid', code: code.trim() } }).run()
                    }
                  })
                }}
              >
                Diagram
              </Button>
            </HintTooltip>
            <DropdownMenu open={tableMenuOpen} onOpenChange={setTableMenuOpen}>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    title="Insert Table"
                    aria-label="Insert table"
                  />
                }
              >
                <Table2 size={14} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48 p-2">
                <div className="mb-1.5 text-center text-[11px] font-medium text-muted-foreground">
                  {tableGridHover.r} × {tableGridHover.c} Table
                </div>
                <div className="grid grid-cols-8 gap-0.5">
                  {Array.from({ length: 64 }, (_, idx) => {
                    const r = Math.floor(idx / 8) + 1
                    const c = (idx % 8) + 1
                    const active = r <= tableGridHover.r && c <= tableGridHover.c
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Insert ${r} by ${c} table`}
                        className={`h-4 w-4 cursor-pointer rounded-[2px] border ${
                          active ? 'border-primary bg-primary/25' : 'border-border bg-background'
                        }`}
                        onMouseEnter={() => setTableGridHover({ r, c })}
                        onClick={() => {
                          editor.chain().focus().insertTable({ rows: r, cols: c, withHeaderRow: true }).run()
                          setTableMenuOpen(false)
                        }}
                      />
                    )
                  })}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
            <HintTooltip label="Insert link (web or note://)">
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
          )}

          {ribbonTab === 'layout' && (
          <div className="vault-pptx-ribbon-group">
            {(() => {
              const blockType = editor.isActive('heading') ? 'heading' : 'paragraph'
              const attrs = editor.getAttributes(blockType)
              return (
                <>
                  <SelectMenu
                    label="Line spacing"
                    value={(attrs.lineHeight as string) || '1.5'}
                    options={[
                      { value: '1.0', label: 'Line 1.0' },
                      { value: '1.15', label: 'Line 1.15' },
                      { value: '1.5', label: 'Line 1.5' },
                      { value: '2.0', label: 'Line 2.0' }
                    ]}
                    onChange={(lh) => editor.chain().focus().updateAttributes(blockType, { lineHeight: lh }).run()}
                  />
                  <SelectMenu
                    label="Paragraph spacing"
                    value={(attrs.spaceAfter as string) || '8px'}
                    options={[
                      { value: '0px', label: 'Space 0pt' },
                      { value: '8px', label: 'Space 6pt' },
                      { value: '16px', label: 'Space 12pt' }
                    ]}
                    onChange={(sa) => editor.chain().focus().updateAttributes(blockType, { spaceAfter: sa }).run()}
                  />
                </>
              )
            })()}
            <SelectMenu
              label="Document theme"
              value={pageSetup.theme ?? 'default'}
              options={[
                { value: 'default', label: 'Theme: Default' },
                { value: 'serif', label: 'Theme: Classic Serif' },
                { value: 'sans', label: 'Theme: Modern Sans' },
                { value: 'academic', label: 'Theme: Academic' },
                { value: 'compact', label: 'Theme: Compact' }
              ]}
              onChange={(theme) => updatePageSetup({ ...pageSetup, theme })}
            />
            <SelectMenu
              label="Columns"
              value={String(pageSetup.columns ?? 1)}
              options={[
                { value: '1', label: '1 Column' },
                { value: '2', label: '2 Columns' },
                { value: '3', label: '3 Columns' }
              ]}
              onChange={(cols) => updatePageSetup({ ...pageSetup, columns: Number(cols) as 1 | 2 | 3 })}
            />
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setPageSetupOpen(true)}>
              <Settings2 size={13} /> Page Setup
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" aria-pressed={showRuler} onClick={() => setShowRuler((v) => !v)}>
              <Ruler size={13} /> Ruler
            </Button>
          </div>
          )}

          {ribbonTab === 'review' && (
          <div className="vault-pptx-ribbon-group">
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={handleAddComment}>
              <MessageSquarePlus size={13} /> Add Comment
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              aria-pressed={showComments}
              onClick={() => setShowComments((v) => !v)}
            >
              Comments ({comments.length})
            </Button>
            <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              aria-pressed={trackChanges}
              onClick={() => setTrackChanges((v) => !v)}
            >
              <GitCompareArrows size={13} /> Track Changes
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleAcceptAllChanges}>
              Accept All
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={handleRejectAllChanges}>
              Reject All
            </Button>
            <Button
              type="button"
              variant={changesOpen ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setChangesOpen((v) => !v)}
            >
              Changes ({trackedChanges.length})
            </Button>
            <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
            <Button
              type="button"
              variant={spellcheckEnabled ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 gap-1 px-2 text-xs"
              aria-pressed={spellcheckEnabled}
              onClick={() => {
                const next = !spellcheckEnabled
                setSpellcheckEnabled(next)
                void window.api?.spellcheck?.setEnabled(next)
              }}
            >
              <SpellCheck size={13} /> Spellcheck
            </Button>
            {availableSpellLangs.length > 0 && (
              <SelectMenu
                label="Spellcheck language"
                value={spellcheckLang}
                options={availableSpellLangs.slice(0, 30).map((l) => ({ value: l, label: l }))}
                onChange={(lang) => {
                  setSpellcheckLang(lang)
                  void window.api?.spellcheck?.setLanguages([lang])
                }}
              />
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => {
                openPromptModal('Add Word to Dictionary', 'Word to allow…', selectedText.trim(), (word) => {
                  if (!word.trim()) return
                  if (window.api?.spellcheck?.addWord) {
                    void window.api.spellcheck.addWord(word.trim())
                  }
                  toast.success(`Added "${word.trim()}" to dictionary`)
                })
              }}
            >
              + Word
            </Button>
            <span className="vault-pptx-ribbon-sep" aria-hidden="true" />
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setHistoryOpen(true)}>
              <History size={13} /> History ({snapshots.length})
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setCompareOpen(true)}>
              Compare
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setStatsOpen(true)}>
              <BarChart2 size={13} /> Word Count
            </Button>
          </div>
          )}

          {ribbonTab === 'view' && (
          <div className="vault-pptx-ribbon-group">
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" aria-pressed={showOutline} onClick={() => setShowOutline((v) => !v)}>
              <ListTree size={13} /> Outline
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" aria-pressed={showFind} onClick={() => setShowFind((v) => !v)}>
              <Search size={13} /> Find & Replace
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" aria-pressed={showRuler} onClick={() => setShowRuler((v) => !v)}>
              <Ruler size={13} /> Ruler
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" aria-pressed={focusMode} onClick={() => setFocusMode((v) => !v)}>
              Focus Mode
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setStatsOpen(true)}>
              <BarChart2 size={13} /> Statistics
            </Button>
          </div>
          )}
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
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().toggleHeaderRow().run()}>Hdr Row</Button>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => editor.chain().focus().toggleHeaderColumn().run()}>Hdr Col</Button>
          <SelectMenu
            label="Table style"
            keepEditorFocus
            className="h-6"
            value={selectionStyle?.tableStyle ?? 'bordered'}
            options={[
              { value: 'bordered', label: 'Bordered' },
              { value: 'striped', label: 'Striped' },
              { value: 'borderless', label: 'Minimal' }
            ]}
            onChange={(style) => editor.chain().focus().updateAttributes('table', { tableStyle: style }).run()}
          />
          {(['left', 'center', 'right'] as const).map((a) => (
            <Button
              key={a}
              size="icon-sm"
              variant="ghost"
              className="h-6 w-6"
              aria-label={`Align cell ${a}`}
              onClick={() => editor.chain().focus().setCellAttribute('textAlign', a).run()}
            >
              {a === 'left' ? <AlignLeft size={12} /> : a === 'center' ? <AlignCenter size={12} /> : <AlignRight size={12} />}
            </Button>
          ))}
          <label className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground">
            Cell Fill
            <input
              type="color"
              aria-label="Table cell fill"
              className="h-5 w-5 cursor-pointer rounded border border-border bg-transparent p-0"
              onChange={(e) => editor.chain().focus().setCellAttribute('backgroundColor', e.target.value).run()}
            />
          </label>
          <Button size="sm" variant="ghost" className="h-6 px-2 text-xs text-destructive" onClick={() => editor.chain().focus().deleteTable().run()}>
            <Trash2 size={12} className="mr-1" /> Delete
          </Button>
        </div>
      )}

      {showFind && (
        <div className="vault-xlsx-ribbon py-1.5">
          <Input
            autoFocus
            placeholder="Find text…"
            value={findText}
            onChange={(e) => {
              setFindText(e.target.value)
              setFindIndex(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                jumpToMatch(e.shiftKey ? -1 : 1, true)
              } else if (e.key === 'Escape') {
                setShowFind(false)
              }
            }}
            className="h-7 w-40 text-xs"
          />
          <Button size="sm" variant="ghost" className="h-7 px-1.5 text-xs" onClick={() => jumpToMatch(-1)}>Prev</Button>
          <Button size="sm" variant="ghost" className="h-7 px-1.5 text-xs" onClick={() => jumpToMatch(1)}>Next</Button>
          <span className="text-xs text-muted-foreground tabular-nums">
            {matchCount > 0 ? `${(findIndex % matchCount) + 1} / ${matchCount}` : '0 matches'}
          </span>
          <Button size="sm" variant={findMatchCase ? 'secondary' : 'ghost'} className="h-7 px-1.5 text-xs" onClick={() => setFindMatchCase((v) => !v)}>Aa</Button>
          <Button size="sm" variant={findWholeWord ? 'secondary' : 'ghost'} className="h-7 px-1.5 text-xs" onClick={() => setFindWholeWord((v) => !v)}>Word</Button>
          <Button size="sm" variant={findRegex ? 'secondary' : 'ghost'} className="h-7 px-1.5 text-xs" onClick={() => setFindRegex((v) => !v)}>.*</Button>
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

        <div className="vault-docx-page-wrap flex-1" style={{ overflowAnchor: 'none' }}>
          {showRuler && (
            <div
              className="mx-auto mb-1 flex h-5 items-end justify-between border-b border-border px-4 text-[9px] text-muted-foreground select-none"
              style={{ width: `${pageW}px`, maxWidth: `${pageW}px` }}
            >
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className="border-l border-border/80 pl-0.5">{i} in</span>
              ))}
            </div>
          )}
          <div
            ref={pageRef}
            className="vault-docx-page relative"
            onMouseUp={() => {
              if (formatPainter) applyFormatPainter()
            }}
            style={{
              width: `${pageW}px`,
              maxWidth: `${pageW}px`,
              minHeight: `${pageCount * pageH + (pageCount - 1) * PAGE_GAP}px`,
              padding: `${marginTopPx}px ${marginRightPx}px ${marginBottomPx}px ${marginLeftPx}px`,
              outline: pageSetup.pageBorder ? '1px solid #94a3b8' : undefined,
              outlineOffset: pageSetup.pageBorder ? '-18px' : undefined,
              zoom: zoomScale !== 100 ? `${zoomScale}%` : undefined,
              fontFamily:
                pageSetup.theme === 'serif' || pageSetup.theme === 'academic'
                  ? 'Georgia, serif'
                  : pageSetup.theme === 'sans'
                    ? 'Inter, Arial, sans-serif'
                    : undefined,
              fontSize: pageSetup.theme === 'compact' ? '13px' : undefined
            }}
          >
            {pageSetup.watermark?.trim() && (
              <div className="vault-docx-watermark" aria-hidden="true">
                {pageSetup.watermark.trim()}
              </div>
            )}
            {slashOpen && editor && (
              <div className="absolute left-12 top-14 z-30 w-52 rounded-md border border-border bg-popover p-1 shadow-lg">
                {(
                  [
                    ['Heading 1', () => editor.chain().focus().deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from }).setHeading({ level: 1 }).run()],
                    ['Heading 2', () => editor.chain().focus().deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from }).setHeading({ level: 2 }).run()],
                    ['Checklist', () => editor.chain().focus().deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from }).toggleTaskList().run()],
                    ['3×3 Table', () => editor.chain().focus().deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from }).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()],
                    ['Callout', () => editor.chain().focus().deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from }).insertContent('<div data-docx-callout="info"><p>Callout…</p></div>').run()],
                    ['Page Break', () => editor.chain().focus().deleteRange({ from: editor.state.selection.from - 1, to: editor.state.selection.from }).insertContent({ type: 'manualPageBreak' }).run()]
                  ] as const
                ).map(([label, run]) => (
                  <button
                    key={label}
                    type="button"
                    className="block w-full rounded px-2 py-1 text-left text-xs hover:bg-accent"
                    onMouseDown={(e) => {
                      e.preventDefault()
                      run()
                      setSlashOpen(false)
                    }}
                  >
                    /{label}
                  </button>
                ))}
              </div>
            )}
            {(pageSetup.differentFirstPage ? pageSetup.firstPageHeaderText : pageSetup.headerText)?.trim() && (
              <div className="mb-6 shrink-0 border-b border-border/60 pb-1.5 text-right text-xs text-muted-foreground">
                {pageSetup.differentFirstPage ? pageSetup.firstPageHeaderText : pageSetup.headerText}
              </div>
            )}
            <div
              ref={proseWrapRef}
              className={`min-h-0 flex-1 ${focusMode ? 'opacity-90 [&_.tiptap>*]:opacity-40 [&_.tiptap>*:focus-within]:opacity-100 [&_.tiptap>*:hover]:opacity-85' : ''}`}
              style={
                pageSetup.columns && pageSetup.columns > 1
                  ? { columnCount: pageSetup.columns, columnGap: '2rem' }
                  : undefined
              }
            >
              <EditorContent editor={editor} className="vault-docx-prose" />
            </div>
            {((pageCount === 1 && pageSetup.differentFirstPage ? pageSetup.firstPageFooterText : pageSetup.footerText)?.trim() || pageSetup.showPageNumbers) && (
              <div className="mt-auto shrink-0 border-t border-border/60 pt-2.5 text-center text-xs text-muted-foreground">
                {(pageCount === 1 && pageSetup.differentFirstPage ? pageSetup.firstPageFooterText : pageSetup.footerText)?.trim()}
                {(pageCount === 1 && pageSetup.differentFirstPage ? pageSetup.firstPageFooterText : pageSetup.footerText)?.trim() && pageSetup.showPageNumbers ? ' · ' : ''}
                {pageSetup.showPageNumbers ? formatPageLabel(pageCount, pageCount, pageSetup.pageNumberStyle) : ''}
              </div>
            )}
          </div>
        </div>

        {changesOpen && (
          <aside className="w-60 shrink-0 overflow-auto rounded-lg border border-border bg-card p-2.5">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Tracked Changes ({trackedChanges.length})</span>
              <Button type="button" size="icon-sm" variant="ghost" className="h-5 w-5" onClick={() => setChangesOpen(false)}>
                <X size={12} />
              </Button>
            </div>
            {trackedChanges.length === 0 ? (
              <p className="text-xs text-muted-foreground">No pending tracked changes.</p>
            ) : (
              <div className="space-y-2">
                {trackedChanges.map((ch) => (
                  <div key={ch.key} className="rounded border border-border p-2 text-xs">
                    <div className="mb-0.5 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span className={ch.kind === 'ins' ? 'font-medium text-emerald-600' : 'font-medium text-rose-600'}>
                        {ch.kind === 'ins' ? 'Inserted' : 'Deleted'} · {ch.author}
                      </span>
                      {ch.timestamp && <span>{new Date(ch.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>}
                    </div>
                    <p className={`truncate ${ch.kind === 'del' ? 'line-through opacity-75' : ''}`}>{ch.text}</p>
                    <div className="mt-1.5 flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-5 px-1.5 text-[10px] text-emerald-600"
                        onClick={() => handleResolveSingleChange(ch.kind, 'accept', ch.from, ch.to)}
                      >
                        Accept
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-5 px-1.5 text-[10px] text-destructive"
                        onClick={() => handleResolveSingleChange(ch.kind, 'reject', ch.from, ch.to)}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        {showComments && (
          <aside className="w-64 shrink-0 overflow-auto rounded-lg border border-border bg-card p-2.5">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Comments ({comments.length})</span>
              <Button type="button" size="icon-sm" variant="ghost" className="h-5 w-5" onClick={() => setShowComments(false)}>
                <X size={12} />
              </Button>
            </div>
            <div className="mb-2 flex gap-1">
              {(['all', 'open', 'resolved'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={`cursor-pointer rounded px-1.5 py-0.5 text-[10px] capitalize ${
                    commentFilter === f ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:bg-accent/50'
                  }`}
                  onClick={() => setCommentFilter(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            {comments.length === 0 ? (
              <p className="text-xs text-muted-foreground">Select text and click Add Comment.</p>
            ) : (
              <div className="space-y-2">
                {comments
                  .filter((c) => (commentFilter === 'all' ? true : commentFilter === 'resolved' ? !!c.resolved : !c.resolved))
                  .map((c) => (
                    <div key={c.id} className="rounded border border-border p-2 text-xs">
                      <button
                        type="button"
                        className="mb-1 block w-full cursor-pointer truncate text-left text-[10px] italic text-muted-foreground hover:underline"
                        title="Jump to comment in document"
                        onClick={() => jumpToComment(c.id)}
                      >
                        “{c.quote}”
                      </button>
                      <p className={c.resolved ? 'line-through opacity-60' : ''}>{c.text}</p>
                      {(c.author || c.createdAt) && (
                        <div className="mt-0.5 text-[9.5px] text-muted-foreground">
                          {c.author ?? 'You'}
                          {c.createdAt ? ` · ${new Date(c.createdAt).toLocaleDateString()}` : ''}
                        </div>
                      )}
                      {c.replies && c.replies.length > 0 && (
                        <div className="mt-1.5 space-y-1 border-l-2 border-border pl-2">
                          {c.replies.map((rep) => (
                            <div key={rep.id} className="text-[11px]">
                              <span className="font-medium">{rep.author ?? 'You'}: </span>
                              <span>{rep.text}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <form
                        className="mt-1.5 flex gap-1"
                        onSubmit={(e) => {
                          e.preventDefault()
                          handleReplyComment(c.id)
                        }}
                      >
                        <Input
                          value={replyDrafts[c.id] ?? ''}
                          onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))}
                          placeholder="Reply…"
                          className="h-6 flex-1 px-1.5 text-[11px]"
                        />
                        <Button type="submit" size="sm" variant="outline" className="h-6 px-1.5 text-[10px]">
                          Reply
                        </Button>
                      </form>
                      <div className="mt-1.5 flex gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-5 px-1.5 text-[10px]"
                          onClick={() =>
                            persistComments(comments.map((x) => (x.id === c.id ? { ...x, resolved: !x.resolved } : x)))
                          }
                        >
                          {c.resolved ? 'Reopen' : 'Resolve'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="h-5 px-1.5 text-[10px] text-destructive"
                          onClick={() => persistComments(comments.filter((x) => x.id !== c.id))}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </aside>
        )}
      </div>

      <div className="vault-xlsx-footer-bar text-xs text-muted-foreground">
        <span>
          {selectedWords > 0
            ? `Selected: ${selectedWords} ${selectedWords === 1 ? 'word' : 'words'} · ${selectedChars} chars | `
            : ''}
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
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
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
            <div className="space-y-1">
              <Label className="text-xs">Margin Preset</Label>
              <SelectMenu
                label="Margin Preset"
                value={
                  (Object.entries(DOCX_MARGIN_PRESETS).find(
                    ([, p]) =>
                      p.top === (pageSetup.margins?.top ?? 0.75) &&
                      p.right === (pageSetup.margins?.right ?? 0.75) &&
                      p.bottom === (pageSetup.margins?.bottom ?? 0.75) &&
                      p.left === (pageSetup.margins?.left ?? 0.75)
                  )?.[0] as DocxMarginPreset | undefined) ?? 'custom'
                }
                className="h-8 w-full"
                options={[
                  { value: 'normal', label: DOCX_MARGIN_PRESETS.normal.label },
                  { value: 'narrow', label: DOCX_MARGIN_PRESETS.narrow.label },
                  { value: 'wide', label: DOCX_MARGIN_PRESETS.wide.label },
                  { value: 'custom', label: 'Custom' }
                ]}
                onChange={(preset) => {
                  if (preset === 'custom') return
                  const m = DOCX_MARGIN_PRESETS[preset]
                  updatePageSetup({ ...pageSetup, margins: { top: m.top, right: m.right, bottom: m.bottom, left: m.left } })
                }}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Columns</Label>
              <SelectMenu
                label="Columns"
                value={String(pageSetup.columns ?? 1)}
                className="h-8 w-full"
                options={[
                  { value: '1', label: '1 Column' },
                  { value: '2', label: '2 Columns' },
                  { value: '3', label: '3 Columns' }
                ]}
                onChange={(c) => updatePageSetup({ ...pageSetup, columns: Number(c) as 1 | 2 | 3 })}
              />
            </div>
            <div className="col-span-2 grid grid-cols-4 gap-2">
              {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
                <div key={side} className="space-y-1">
                  <Label className="text-[11px] capitalize">{side} (in)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0.25"
                    max="3"
                    value={pageSetup.margins?.[side] ?? 0.75}
                    onChange={(e) => {
                      const val = Math.max(0.25, Math.min(3, Number(e.target.value) || 0.75))
                      updatePageSetup({ ...pageSetup, margins: { ...pageSetup.margins, [side]: val } })
                    }}
                    className="h-7 text-xs"
                  />
                </div>
              ))}
            </div>
            <div className="col-span-2 space-y-1">
              <Label className="text-xs">Watermark Text</Label>
              <Input
                value={pageSetup.watermark ?? ''}
                placeholder="e.g. DRAFT or CONFIDENTIAL"
                onChange={(e) => updatePageSetup({ ...pageSetup, watermark: e.target.value })}
                className="h-8 text-xs"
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
                checked={!!pageSetup.differentFirstPage}
                onCheckedChange={(v) => updatePageSetup({ ...pageSetup, differentFirstPage: Boolean(v) })}
              />
              Different first-page header/footer
            </label>
            {pageSetup.differentFirstPage && (
              <>
                <div className="space-y-1">
                  <Label className="text-xs">First Page Header</Label>
                  <Input
                    value={pageSetup.firstPageHeaderText ?? ''}
                    onChange={(e) => updatePageSetup({ ...pageSetup, firstPageHeaderText: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">First Page Footer</Label>
                  <Input
                    value={pageSetup.firstPageFooterText ?? ''}
                    onChange={(e) => updatePageSetup({ ...pageSetup, firstPageFooterText: e.target.value })}
                    className="h-8 text-xs"
                  />
                </div>
              </>
            )}
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={!!pageSetup.showPageNumbers}
                onCheckedChange={(v) => updatePageSetup({ ...pageSetup, showPageNumbers: Boolean(v) })}
              />
              Show page numbers
            </label>
            <div className="space-y-1">
              <SelectMenu
                label="Page number style"
                value={pageSetup.pageNumberStyle ?? 'page-of-total'}
                disabled={!pageSetup.showPageNumbers}
                className="h-8 w-full"
                options={[
                  { value: 'page-of-total', label: 'Page 1 of N' },
                  { value: 'plain', label: '1, 2, 3' },
                  { value: 'roman', label: 'i, ii, iii' }
                ]}
                onChange={(style) => updatePageSetup({ ...pageSetup, pageNumberStyle: style })}
              />
            </div>
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={!!pageSetup.pageBorder}
                onCheckedChange={(v) => updatePageSetup({ ...pageSetup, pageBorder: Boolean(v) })}
              />
              Show page border
            </label>
            <label className="flex items-center gap-2 text-xs">
              <Checkbox
                checked={pageSetup.exportCodeColors !== false}
                onCheckedChange={(v) => updatePageSetup({ ...pageSetup, exportCodeColors: Boolean(v) })}
              />
              Export code colors (.docx)
            </label>
          </div>
          <DialogFooter>
            <Button size="sm" onClick={() => setPageSetupOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {linkPopover && (() => {
        const href = linkPopover.href
        const isInternal = href.startsWith('#')
        const isNote = /^note:\/\//i.test(href)
        const isWeb = /^https?:\/\//i.test(href)
        let host = href
        let pathPart = ''
        if (isWeb) {
          try {
            const parsed = new URL(href)
            host = parsed.host
            pathPart = parsed.pathname === '/' && !parsed.search ? '' : parsed.pathname + parsed.search
          } catch {
            // Keep raw href
          }
        }
        return (
          <div
            ref={linkPopoverRef}
            role="dialog"
            aria-label="Link options"
            className="vault-docx-link-popover"
            style={{
              top: `${linkPopover.top}px`,
              left: `${linkPopover.left}px`,
              transform: linkPopover.placement === 'top' ? 'translateY(-100%)' : undefined
            }}
          >
            <button
              type="button"
              className="vault-docx-link-popover-url"
              title={href}
              onClick={() => handleOpenPopoverLink(href)}
            >
              <span className="vault-docx-link-popover-icon" aria-hidden="true">
                {isInternal ? (
                  <Bookmark size={14} />
                ) : isNote ? (
                  <FileText size={14} />
                ) : isWeb ? (
                  <Globe size={14} />
                ) : (
                  <Link2 size={14} />
                )}
              </span>
              <span className="min-w-0 flex-1 truncate text-left">
                <span className="font-medium text-foreground">{host}</span>
                {pathPart && <span className="text-muted-foreground">{pathPart}</span>}
              </span>
            </button>
            <div className="vault-docx-link-popover-actions">
              <button
                type="button"
                className="vault-docx-link-popover-btn"
                title={isInternal ? 'Jump to section' : 'Open link'}
                aria-label="Open link"
                onClick={() => handleOpenPopoverLink(href)}
              >
                <ExternalLink size={13} />
              </button>
              <button
                type="button"
                className="vault-docx-link-popover-btn"
                title="Copy link"
                aria-label="Copy link"
                onClick={() => {
                  void navigator.clipboard.writeText(href)
                  setLinkCopied(true)
                  toast.success('Copied link')
                  window.setTimeout(() => setLinkCopied(false), 1500)
                }}
              >
                {linkCopied ? <Check size={13} /> : <Copy size={13} />}
              </button>
              {!readOnly && (
                <>
                  <button
                    type="button"
                    className="vault-docx-link-popover-btn"
                    title="Edit link"
                    aria-label="Edit link"
                    onClick={() => {
                      setLinkUrlInput(href)
                      setLinkPopover(null)
                      setLinkModalOpen(true)
                    }}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    className="vault-docx-link-popover-btn text-destructive"
                    title="Remove link"
                    aria-label="Remove link"
                    onClick={() => {
                      editor?.chain().focus().extendMarkRange('link').unsetLink().run()
                      setLinkPopover(null)
                    }}
                  >
                    <Unlink size={13} />
                  </button>
                </>
              )}
            </div>
          </div>
        )
      })()}

      <Dialog open={linkModalOpen} onOpenChange={setLinkModalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Insert Link</DialogTitle>
            <DialogDescription>Link to a URL, note://, heading, or bookmark.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              applyLink(linkUrlInput)
            }}
          >
            <Input
              autoFocus
              placeholder="https://example.com or #section"
              value={linkUrlInput}
              onChange={(e) => setLinkUrlInput(e.target.value)}
            />
            {(headings.length > 0 || docBookmarks.length > 0) && (
              <div className="max-h-40 space-y-1 overflow-auto rounded border border-border p-1.5">
                {docBookmarks.map((bm) => (
                  <button
                    key={`bm-${bm}`}
                    type="button"
                    className="block w-full cursor-pointer truncate rounded px-2 py-1 text-left text-xs hover:bg-accent"
                    onClick={() => applyLink(`#${bm}`)}
                  >
                    Bookmark: #{bm}
                  </button>
                ))}
                {headings.map((h, i) => (
                  <button
                    key={`hd-${h.pos}-${i}`}
                    type="button"
                    className="block w-full cursor-pointer truncate rounded px-2 py-1 text-left text-xs hover:bg-accent"
                    style={{ paddingLeft: `${(h.level - 1) * 8 + 8}px` }}
                    onClick={() => applyLink(`#${slugifyHeading(h.text)}`)}
                  >
                    H{h.level}: {h.text}
                  </button>
                ))}
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setLinkModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">Apply</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Version History Snapshots</DialogTitle>
            <DialogDescription>Saved locally inside this document in .notevault.</DialogDescription>
          </DialogHeader>
          {!readOnly && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                handleSaveSnapshot()
              }}
            >
              <Input
                placeholder="Snapshot label (optional)…"
                value={snapshotLabel}
                onChange={(e) => setSnapshotLabel(e.target.value)}
                className="h-8 text-xs"
              />
              <Button type="submit" size="sm">Save Snapshot</Button>
            </form>
          )}
          <div className="max-h-60 space-y-2 overflow-auto py-1">
            {snapshots.length === 0 ? (
              <p className="text-xs text-muted-foreground">No snapshots saved yet.</p>
            ) : (
              snapshots.map((snap) => (
                <div key={snap.id} className="rounded border border-border p-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium">{snap.label}</div>
                      <div className="text-[10px] text-muted-foreground">{new Date(snap.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-6 px-2 text-[11px]"
                        onClick={() => setPreviewSnapshotId((id) => (id === snap.id ? null : snap.id))}
                      >
                        {previewSnapshotId === snap.id ? 'Hide Diff' : 'Diff'}
                      </Button>
                      {!readOnly && (
                        <>
                          <Button type="button" size="sm" variant="outline" className="h-6 px-2 text-[11px]" onClick={() => handleRestoreSnapshot(snap)}>
                            Restore
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 px-1.5 text-[11px] text-destructive"
                            onClick={() => persistSnapshots(snapshots.filter((x) => x.id !== snap.id))}
                          >
                            Delete
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  {previewSnapshotId === snap.id && (
                    <div className="mt-2 max-h-36 overflow-auto rounded border border-border p-1.5 font-mono text-[10px]">
                      {computeLineDiff(
                        snap.html.replace(/<[^>]+>/g, '\n'),
                        (editor?.getHTML() ?? '').replace(/<[^>]+>/g, '\n')
                      )
                        .filter((r) => r.text.trim())
                        .map((row, idx) => (
                          <div
                            key={idx}
                            className={
                              row.kind === 'add'
                                ? 'bg-emerald-500/15 text-emerald-700'
                                : row.kind === 'del'
                                  ? 'bg-rose-500/15 text-rose-700 line-through'
                                  : 'text-muted-foreground'
                            }
                          >
                            {row.kind === 'add' ? '+ ' : row.kind === 'del' ? '- ' : '  '}
                            {row.text}
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button size="sm" onClick={() => setHistoryOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Document Statistics</DialogTitle>
          </DialogHeader>
          <div className="space-y-1.5 py-2 text-xs">
            <div className="flex justify-between"><span>Pages</span><span className="font-medium">{pageCount}</span></div>
            <div className="flex justify-between"><span>Words</span><span className="font-medium">{docStats.words}</span></div>
            <div className="flex justify-between"><span>Characters</span><span className="font-medium">{docStats.chars}</span></div>
            <div className="flex justify-between"><span>Characters (no spaces)</span><span className="font-medium">{docStats.charsNoSpaces}</span></div>
            <div className="flex justify-between"><span>Paragraphs</span><span className="font-medium">{docStats.paragraphs}</span></div>
            <div className="flex justify-between"><span>Sentences</span><span className="font-medium">{docStats.sentences}</span></div>
            <div className="flex justify-between"><span>Reading time</span><span className="font-medium">~{docStats.readingMinutes} min</span></div>
          </div>
          <DialogFooter>
            <Button size="sm" onClick={() => setStatsOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Compare Document</DialogTitle>
            <DialogDescription>Paste another version below to compare line differences.</DialogDescription>
          </DialogHeader>
          <textarea
            rows={4}
            placeholder="Paste text to compare against current document…"
            value={compareText}
            onChange={(e) => setCompareText(e.target.value)}
            className="w-full rounded border border-border bg-transparent p-2 text-xs outline-none"
          />
          {compareText && (
            <div className="max-h-52 overflow-auto rounded border border-border p-2 font-mono text-[11px]">
              {computeLineDiff(plainText, compareText).map((row, idx) => (
                <div
                  key={idx}
                  className={
                    row.kind === 'add'
                      ? 'bg-emerald-500/15 text-emerald-700'
                      : row.kind === 'del'
                        ? 'bg-rose-500/15 text-rose-700 line-through'
                        : 'text-muted-foreground'
                  }
                >
                  {row.kind === 'add' ? '+ ' : row.kind === 'del' ? '- ' : '  '}
                  {row.text}
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button size="sm" onClick={() => setCompareOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={promptModal !== null} onOpenChange={(open) => !open && setPromptModal(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{promptModal?.title}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              promptModal?.onSubmit(promptInput)
              setPromptModal(null)
            }}
          >
            <Input
              autoFocus
              placeholder={promptModal?.placeholder}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
            />
            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={() => setPromptModal(null)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Apply
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </article>
  )
}
