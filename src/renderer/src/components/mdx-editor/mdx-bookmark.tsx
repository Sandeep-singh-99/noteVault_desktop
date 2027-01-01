import { useState, type JSX } from 'react'
import { Check, Copy, ExternalLink, Globe, Link2, Pencil, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

function parseBookmark(value: string): { url?: URL; rawUrl: string; title: string } {
  const [firstLine = '', ...rest] = value.trim().split('\n')
  const rawUrl = firstLine.trim()
  const title = rest.join(' ').trim()
  const parsed = rawUrl ? URL.parse(rawUrl) : null
  const url = parsed && /^https?:$/.test(parsed.protocol) ? parsed : undefined
  return { url, rawUrl, title }
}

function serializeBookmark(href: string, title: string): string {
  const cleanTitle = title.replace(/\s+/g, ' ').trim()
  return cleanTitle ? `${href}\n${cleanTitle}` : href
}

function displayHost(url: URL): string {
  return url.hostname.replace(/^www\./, '')
}

function displayPath(url: URL): string {
  const rest = `${url.pathname === '/' ? '' : url.pathname}${url.search}${url.hash}`
  return rest ? `${displayHost(url)}${rest}` : url.href
}

export function BookmarkBlock({
  value,
  onChange
}: {
  value: string
  onChange?: (next: string) => void
}): JSX.Element {
  const parsed = parseBookmark(value)
  const [editing, setEditing] = useState(() => Boolean(onChange && !parsed.url))
  const [urlDraft, setUrlDraft] = useState(parsed.rawUrl)
  const [titleDraft, setTitleDraft] = useState(parsed.title)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  function startEdit(): void {
    setUrlDraft(parsed.rawUrl)
    setTitleDraft(parsed.title)
    setError('')
    setEditing(true)
  }

  function cancelEdit(): void {
    setError('')
    setEditing(false)
  }

  function save(): void {
    const trimmed = urlDraft.trim()
    const candidate = URL.parse(trimmed)
    if (!candidate || !/^https?:$/.test(candidate.protocol)) {
      setError('Enter a valid HTTP or HTTPS address (e.g. https://example.com).')
      return
    }
    onChange?.(serializeBookmark(candidate.href, titleDraft))
    setError('')
    setEditing(false)
  }

  async function copyUrl(href: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  if (onChange && editing) {
    return (
      <form
        className="nv-bookmark-card nv-bookmark-editing"
        onSubmit={(event) => {
          event.preventDefault()
          save()
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && parsed.url) {
            event.preventDefault()
            cancelEdit()
          }
        }}
      >
        <div className="nv-bookmark-edit-header">
          <span className="nv-bookmark-icon" aria-hidden="true">
            <Globe size={15} />
          </span>
          <span className="text-xs font-semibold text-foreground">Web bookmark</span>
        </div>
        <div className="grid gap-2">
          <div className="relative">
            <Link2
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              autoFocus
              aria-label="Web address"
              placeholder="https://example.com"
              value={urlDraft}
              onChange={(event) => {
                setUrlDraft(event.target.value)
                if (error) setError('')
              }}
              className="pl-9 pr-8"
            />
            {urlDraft && (
              <button
                type="button"
                aria-label="Clear address"
                onClick={() => {
                  setUrlDraft('')
                  setError('')
                }}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <Input
            aria-label="Bookmark title"
            placeholder="Custom title (optional)"
            value={titleDraft}
            onChange={(event) => setTitleDraft(event.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {error}
          </p>
        )}
        <div className="flex items-center justify-end gap-2">
          {parsed.url && (
            <Button type="button" size="sm" variant="ghost" onClick={cancelEdit}>
              Cancel
            </Button>
          )}
          <Button type="submit" size="sm">
            <Check size={13} aria-hidden="true" />
            Save bookmark
          </Button>
        </div>
      </form>
    )
  }

  if (!parsed.url) {
    return (
      <section className="nv-bookmark-card nv-bookmark-missing" aria-label="Invalid web bookmark">
        <div className="nv-bookmark-main">
          <span className="nv-bookmark-icon" aria-hidden="true">
            <Globe size={15} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="nv-bookmark-title">Invalid web address</p>
            <p className="nv-bookmark-meta">
              {parsed.rawUrl || 'No URL provided for this bookmark.'}
            </p>
          </div>
        </div>
        {onChange && (
          <Button type="button" size="sm" variant="outline" onClick={startEdit}>
            <Pencil size={13} aria-hidden="true" />
            Edit URL
          </Button>
        )}
      </section>
    )
  }

  const label = parsed.title || displayHost(parsed.url)
  const subtitle = displayPath(parsed.url)

  return (
    <section className="nv-bookmark-card" aria-label={`Web bookmark: ${label}`}>
      <a
        href={parsed.url.href}
        target="_blank"
        rel="noopener noreferrer"
        className="nv-bookmark-link"
      >
        <span className="nv-bookmark-icon" aria-hidden="true">
          <Globe size={15} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="nv-bookmark-title block">{label}</span>
          <span className="nv-bookmark-meta block">{subtitle}</span>
        </span>
      </a>
      <div className="nv-bookmark-actions">
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={copied ? 'Copied URL' : 'Copy URL'}
          title={copied ? 'Copied' : 'Copy URL'}
          onClick={() => void copyUrl(parsed.url!.href)}
        >
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
        </Button>
        {onChange && (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label="Edit bookmark"
            title="Edit bookmark"
            onClick={startEdit}
          >
            <Pencil size={13} aria-hidden="true" />
          </Button>
        )}
        <a
          href={parsed.url.href}
          target="_blank"
          rel="noopener noreferrer"
          className="nv-bookmark-open"
          aria-label={`Open ${label}`}
          title="Open in browser"
        >
          <ExternalLink size={13} aria-hidden="true" />
        </a>
      </div>
    </section>
  )
}
