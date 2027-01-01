import { useRef, useState, type JSX } from 'react'
import { Download, File as FileIcon, Paperclip, RefreshCw, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DialogClose } from '@/components/ui/dialog'

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(/\.0$/, '')} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, '')} MB`
}

function approxBase64Bytes(data: string): number {
  const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0
  return Math.max(0, Math.floor((data.length * 3) / 4) - padding)
}

export function parseAttachment(value: string): { name: string; data: string } | undefined {
  try {
    const { name, data } = JSON.parse(value)
    if (
      typeof name === 'string' &&
      typeof data === 'string' &&
      /^[A-Za-z0-9+/]*={0,2}$/.test(data) &&
      data.length % 4 === 0
    )
      return { name, data }
  } catch {
    /* A source edit may be incomplete. */
  }
  return undefined
}

export function AttachmentBlock({
  value,
  onEdit
}: {
  value: string
  onEdit?: () => void
}): JSX.Element {
  const file = parseAttachment(value)
  if (!file) {
    return (
      <section className="nv-file-card nv-file-missing" aria-label="Invalid file attachment">
        <div className="nv-file-main">
          <span className="nv-file-icon" aria-hidden="true">
            <Paperclip size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="nv-file-title">Invalid file attachment</p>
            <p className="nv-file-meta">This attachment could not be read.</p>
          </div>
        </div>
        {onEdit && (
          <Button type="button" size="sm" variant="outline" onClick={onEdit}>
            <RefreshCw size={13} aria-hidden="true" />
            Replace file
          </Button>
        )}
      </section>
    )
  }

  const size = formatBytes(approxBase64Bytes(file.data))
  return (
    <section className="nv-file-card" aria-label={`Attachment: ${file.name}`}>
      <div className="nv-file-main">
        <span className="nv-file-icon" aria-hidden="true">
          <FileIcon size={15} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="nv-file-title">{file.name}</p>
          <p className="nv-file-meta">Embedded file · {size}</p>
        </div>
      </div>
      <div className="nv-file-actions">
        {onEdit && (
          <Button type="button" size="sm" variant="ghost" onClick={onEdit}>
            <RefreshCw size={13} aria-hidden="true" />
            Replace
          </Button>
        )}
        <a
          download={file.name}
          href={'data:application/octet-stream;base64,' + file.data}
          className="nv-file-download"
        >
          <Download size={13} aria-hidden="true" />
          Download
        </a>
      </div>
    </section>
  )
}

export function FileAttachmentPicker({ finish }: { finish: (payload: string) => void }): JSX.Element {
  const [selected, setSelected] = useState<{ name: string; size: number; payload: string }>()
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  function readAttachment(file: File | undefined): void {
    if (!file) return
    setError('')
    setSelected(undefined)
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setError('Choose a file up to 5 MB.')
      if (inputRef.current) inputRef.current.value = ''
      return
    }
    setBusy(true)
    const reader = new FileReader()
    reader.onload = () => {
      const payload = JSON.stringify({
        name: file.name,
        data: String(reader.result).split(',')[1] ?? ''
      })
      setSelected({ name: file.name, size: file.size, payload })
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
    reader.onerror = () => {
      setError('Could not read this file.')
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="grid gap-4">
      {!selected ? (
        <div
          className="nv-gallery-dropzone"
          data-dragging={dragging ? 'true' : undefined}
          data-busy={busy ? 'true' : undefined}
          onDragOver={(e) => {
            e.preventDefault()
            if (!busy) setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            if (busy) return
            readAttachment(e.dataTransfer.files[0])
          }}
        >
          <input
            ref={inputRef}
            id="nv-attachment-input"
            className="sr-only"
            type="file"
            disabled={busy}
            onChange={(e) => readAttachment(e.target.files?.[0])}
          />
          <span className="nv-gallery-dropzone-icon" aria-hidden="true">
            <Upload size={20} />
          </span>
          <div className="grid gap-0.5 text-center">
            <p className="text-sm font-medium text-foreground">
              {busy
                ? 'Reading file…'
                : dragging
                  ? 'Drop file here'
                  : 'Drop a file or browse'}
            </p>
            <p className="text-xs text-muted-foreground">Embedded copy · up to 5 MB</p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            Choose file
          </Button>
        </div>
      ) : (
        <div className="nv-file-card nv-file-staged">
          <div className="nv-file-main">
            <span className="nv-file-icon" aria-hidden="true">
              <FileIcon size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="nv-file-title">{selected.name}</p>
              <p className="nv-file-meta">Ready to attach · {formatBytes(selected.size)}</p>
            </div>
          </div>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Remove selected file"
            onClick={() => {
              setSelected(undefined)
              setError('')
            }}
          >
            <X size={14} aria-hidden="true" />
          </Button>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
        <DialogClose render={<Button type="button" variant="ghost" size="sm" />}>
          Cancel
        </DialogClose>
        <Button
          type="button"
          size="sm"
          disabled={!selected || busy}
          onClick={() => {
            if (selected) finish(selected.payload)
          }}
        >
          <Paperclip size={13} aria-hidden="true" />
          Attach file
        </Button>
      </div>
    </div>
  )
}
