import { useEffect, useMemo, useRef, useState, type JSX, type ReactNode } from 'react'
import { PDFDocument } from 'pdf-lib'
import { Download, Scissors, StickyNote, Upload } from 'lucide-react'
import { PdfFileIcon } from '@/components/all-files-view'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface PdfPayload {
  version: 1
  base64: string
  notes: string
}

export function createDefaultPdfBody(): string {
  return JSON.stringify({ version: 1, base64: '', notes: '' } satisfies PdfPayload)
}

function parsePdfPayload(raw: string): PdfPayload {
  const trimmed = raw.trim()
  if (trimmed.startsWith('data:application/pdf')) {
    return { version: 1, base64: trimmed, notes: '' }
  }
  try {
    const parsed = JSON.parse(trimmed) as Partial<PdfPayload>
    if (parsed && typeof parsed.base64 === 'string') {
      return { version: 1, base64: parsed.base64, notes: typeof parsed.notes === 'string' ? parsed.notes : '' }
    }
  } catch {
    // Fallback to empty
  }
  return { version: 1, base64: '', notes: '' }
}

interface PdfDocumentProps {
  fileName: string
  heading: ReactNode
  value: string
  readOnly?: boolean
  onChange: (value: string) => void
}

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const comma = dataUrl.indexOf(',')
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl
  const bin = atob(b64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

export function PdfDocument({ fileName, heading, value, readOnly, onChange }: PdfDocumentProps): JSX.Element {
  const payload = useMemo(() => parsePdfPayload(value), [value])
  const [pageCount, setPageCount] = useState<number>(0)
  const [pdfUrl, setPdfUrl] = useState<string>('')
  const [showNotes, setShowNotes] = useState(false)
  const [extractSpec, setExtractSpec] = useState('1')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!payload.base64) {
      setPageCount(0)
      setPdfUrl('')
      return
    }
    let cancelled = false
    let objectUrl = ''
    try {
      const bytes = dataUrlToBytes(payload.base64)
      objectUrl = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
      setPdfUrl(objectUrl)
      void PDFDocument.load(bytes, { ignoreEncryption: true })
        .then((doc) => {
          if (!cancelled) setPageCount(doc.getPageCount())
        })
        .catch(() => {
          if (!cancelled) setPageCount(0)
        })
    } catch {
      setPdfUrl('')
      setPageCount(0)
    }
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [payload.base64])

  function updatePayload(patch: Partial<PdfPayload>): void {
    if (readOnly) return
    onChange(JSON.stringify({ ...payload, ...patch }))
  }

  function handleImportPdf(file: File): void {
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = String(reader.result ?? '')
      if (base64.startsWith('data:application/pdf')) {
        updatePayload({ base64 })
        toast.success(`Loaded ${file.name}`)
      }
    }
    reader.readAsDataURL(file)
  }

  async function handleExtractPages(): Promise<void> {
    if (!payload.base64 || readOnly) return
    try {
      const src = await PDFDocument.load(dataUrlToBytes(payload.base64))
      const total = src.getPageCount()
      const indices = extractSpec
        .split(',')
        .flatMap((part) => {
          const [a, b] = part.trim().split('-').map(Number)
          if (!Number.isFinite(a)) return []
          if (!Number.isFinite(b)) return [a - 1]
          const out: number[] = []
          for (let p = Math.min(a, b); p <= Math.max(a, b); p++) out.push(p - 1)
          return out
        })
        .filter((idx) => idx >= 0 && idx < total)
      if (indices.length === 0) {
        toast.error(`Enter valid page numbers (1–${total})`)
        return
      }
      const next = await PDFDocument.create()
      const copied = await next.copyPages(src, indices)
      copied.forEach((p) => next.addPage(p))
      const bytes = await next.save()
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      const reader = new FileReader()
      reader.onload = () => {
        updatePayload({ base64: String(reader.result ?? '') })
        toast.success(`Extracted ${indices.length} page(s)`)
      }
      reader.readAsDataURL(blob)
    } catch {
      toast.error('Failed to extract PDF pages')
    }
  }

  function handleDownloadPdf(): void {
    if (!payload.base64) return
    const a = document.createElement('a')
    a.href = payload.base64
    a.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`
    a.click()
  }

  return (
    <article className="vault-xlsx-document">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) handleImportPdf(f)
          e.target.value = ''
        }}
      />

      <header className="vault-pptx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon">
            <PdfFileIcon size={20} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>
        <div className="flex items-center gap-2">
          {pageCount > 0 && (
            <span className="text-xs text-muted-foreground">
              {pageCount} {pageCount === 1 ? 'page' : 'pages'}
            </span>
          )}
          {!readOnly && (
            <Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => fileInputRef.current?.click()}>
              <Upload size={13} /> Load PDF
            </Button>
          )}
          {payload.base64 && !readOnly && (
            <div className="flex items-center gap-1">
              <Input
                value={extractSpec}
                onChange={(e) => setExtractSpec(e.target.value)}
                placeholder="1-2,4"
                aria-label="Pages to extract"
                className="h-7 w-20 text-xs"
              />
              <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => void handleExtractPages()}>
                <Scissors size={13} /> Keep Pages
              </Button>
            </div>
          )}
          <Button type="button" variant={showNotes ? 'secondary' : 'ghost'} size="sm" className="h-7 gap-1 px-2 text-xs" onClick={() => setShowNotes((v) => !v)}>
            <StickyNote size={13} /> Notes
          </Button>
          {payload.base64 && (
            <Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-xs" onClick={handleDownloadPdf}>
              <Download size={13} /> .pdf
            </Button>
          )}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 gap-3 pt-2">
        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border border-border bg-muted/20">
          {pdfUrl ? (
            <iframe title={fileName} src={pdfUrl} className="h-full w-full border-0" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-sm text-muted-foreground">
              <PdfFileIcon size={36} className="opacity-70" />
              <p>No PDF loaded yet.</p>
              {!readOnly && (
                <Button type="button" size="sm" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={14} className="mr-1.5" /> Choose .pdf File
                </Button>
              )}
            </div>
          )}
        </div>

        {showNotes && (
          <aside className="flex w-72 shrink-0 flex-col rounded-lg border border-border bg-card p-3">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              PDF Annotations & Notes
            </div>
            <textarea
              className="min-h-0 flex-1 resize-none rounded border border-border bg-transparent p-2 text-xs outline-none"
              placeholder="Write notes or page bookmarks for this PDF…"
              readOnly={readOnly}
              value={payload.notes}
              onChange={(e) => updatePayload({ notes: e.target.value })}
            />
          </aside>
        )}
      </div>
    </article>
  )
}
