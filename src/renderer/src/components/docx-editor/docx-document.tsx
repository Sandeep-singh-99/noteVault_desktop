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
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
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

export interface DocxPageSetup {
  orientation?: 'portrait' | 'landscape'
  paperSize?: 'A4' | 'Letter'
  headerText?: string
  footerText?: string
  showPageNumbers?: boolean
}

interface DocxDocumentProps {
  noteId: string
  fileName: string
  heading: ReactNode
  value: string
  readOnly?: boolean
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

export function DocxDocument({
  noteId,
  fileName,
  heading,
  value,
  readOnly,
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
  const [headings, setHeadings] = useState<Array<{ level: number; text: string; pos: number }>>([])
  const containerRef = useRef<HTMLElement>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const lastSerializedRef = useRef<string>(value)

  const initialPayload = useMemo(() => parseDocxPayload(value), [noteId])
  const [pageSetup, setPageSetup] = useState<DocxPageSetup>(initialPayload.pageSetup)

  const serializeDoc = (html: string, ps: DocxPageSetup) =>
    JSON.stringify({ version: 1, html, pageSetup: ps })

  const editor = useEditor({
    editable: !readOnly,
    extensions: [
      StarterKit,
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
      Image,
      TaskList,
      TaskItem.configure({ nested: true })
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
    const serialized = serializeDoc(imported.html, pageSetup)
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
      defaultName: fileName || 'document.docx'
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
    const trimmed = imageUrlInput.trim()
    if (!/^https?:\/\//i.test(trimmed)) {
      toast.error('Enter a valid http:// or https:// image URL')
      return
    }
    editor.chain().focus().setImage({ src: trimmed }).run()
    setImageUrlInput('')
    setImageUrlOpen(false)
  }

  function handleReplaceAll(): void {
    if (!editor || !findText || readOnly) return
    const html = editor.getHTML()
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regex = new RegExp(`(?![^<]*>)${escaped}`, 'gi')
    const nextHtml = html.replace(regex, replaceText)
    if (nextHtml === html) {
      toast.info('No matches found')
      return
    }
    editor.commands.setContent(nextHtml, { emitUpdate: true })
    toast.success('Replaced all matches')
  }

  const plainText = editor?.getText() ?? ''
  const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0
  const charCount = plainText.length
  const readMins = Math.max(1, Math.ceil(wordCount / 200))
  const matchCount = useMemo(() => {
    if (!findText.trim()) return 0
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return (plainText.match(new RegExp(escaped, 'gi')) ?? []).length
  }, [findText, plainText])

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
              <Download size={13} /> .docx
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
            <select
              aria-label="Block style"
              className="h-7 rounded border border-border bg-background px-1.5 text-xs text-foreground"
              value={
                editor.isActive('heading', { level: 1 })
                  ? 'h1'
                  : editor.isActive('heading', { level: 2 })
                    ? 'h2'
                    : editor.isActive('heading', { level: 3 })
                      ? 'h3'
                      : 'p'
              }
              onChange={(e) => {
                const v = e.target.value
                if (v === 'p') editor.chain().focus().setParagraph().run()
                else editor.chain().focus().toggleHeading({ level: Number(v.slice(1)) as 1 | 2 | 3 }).run()
              }}
            >
              <option value="p">Normal</option>
              <option value="h1">Heading 1</option>
              <option value="h2">Heading 2</option>
              <option value="h3">Heading 3</option>
            </select>
            <select
              aria-label="Font family"
              className="h-7 rounded border border-border bg-background px-1.5 text-xs text-foreground"
              value={(editor.getAttributes('textStyle').fontFamily as string) || ''}
              onChange={(e) => {
                const f = e.target.value
                if (!f) editor.chain().focus().unsetFontFamily().run()
                else editor.chain().focus().setFontFamily(f).run()
              }}
            >
              <option value="">Default Font</option>
              <option value="Georgia, serif">Georgia</option>
              <option value="Arial, sans-serif">Arial</option>
              <option value="Calibri, sans-serif">Calibri</option>
              <option value="Consolas, monospace">Consolas</option>
            </select>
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
            className="vault-docx-page"
            style={{
              maxWidth: pageSetup.orientation === 'landscape' ? '1056px' : '816px',
              zoom: zoomScale !== 100 ? `${zoomScale}%` : undefined
            }}
          >
            {pageSetup.headerText?.trim() && (
              <div className="mb-4 border-b border-border/60 pb-1 text-right text-xs text-muted-foreground">
                {pageSetup.headerText}
              </div>
            )}
            <EditorContent editor={editor} className="vault-docx-prose" />
            {(pageSetup.footerText?.trim() || pageSetup.showPageNumbers) && (
              <div className="mt-6 border-t border-border/60 pt-2 text-center text-xs text-muted-foreground">
                {pageSetup.footerText?.trim()}
                {pageSetup.footerText?.trim() && pageSetup.showPageNumbers ? ' · ' : ''}
                {pageSetup.showPageNumbers ? 'Page 1' : ''}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="vault-xlsx-footer-bar text-xs text-muted-foreground">
        <span>
          {wordCount} words · {charCount} characters · ~{readMins} min read
        </span>
        <select
          aria-label="Document zoom"
          value={zoomScale}
          onChange={(e) => setZoomScale(Number(e.target.value))}
          className="h-6 rounded border border-border bg-transparent px-1 text-xs text-foreground"
        >
          {[75, 90, 100, 125, 150].map((z) => (
            <option key={z} value={z}>
              {z}%
            </option>
          ))}
        </select>
      </div>

      <Dialog open={imageUrlOpen} onOpenChange={setImageUrlOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Insert Image from URL</DialogTitle>
            <DialogDescription>Paste an image URL (https:// or http://) to embed it in the document.</DialogDescription>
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
              <select
                className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={pageSetup.orientation ?? 'portrait'}
                onChange={(e) =>
                  updatePageSetup({
                    ...pageSetup,
                    orientation: e.target.value as 'portrait' | 'landscape'
                  })
                }
              >
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Paper Size</Label>
              <select
                className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                value={pageSetup.paperSize ?? 'A4'}
                onChange={(e) =>
                  updatePageSetup({
                    ...pageSetup,
                    paperSize: e.target.value as 'A4' | 'Letter'
                  })
                }
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
              </select>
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
