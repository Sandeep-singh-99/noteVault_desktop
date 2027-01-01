import { useMemo, useRef, useState, type JSX } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  ExternalLink,
  ImagePlus,
  Images,
  Link2,
  Plus,
  Trash2,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { imageUrl, readMarkdownImage, writeMarkdownImage } from './markdown-media'
import { youtubeId } from './mdx-block-data'

type Finish = (value: string) => void
const emojiGroups = [
  [
    'Faces',
    '😀:grin 😃:smile 😄:happy 😁:beam 😆:laugh 😅:sweat 😂:funny 🤣:joy 😊:blush 😇:angel 🙂:slight 🙃:upside 😉:wink 😌:relief 😍:heart-eyes 🥰:love 😘:kiss 😎:cool 🤓:nerd 🥳:party 🤔:thinking 🤗:hug 😴:sleep 😢:sad 😭:cry 😱:scream 😡:angry 🤯:mind-blown 🫡:salute 🥹:tears'
  ],
  [
    'Reactions',
    '👍:like 👎:dislike 👏:clap 🙌:celebrate 🤝:handshake 🙏:prayer 💪:strong 👋:wave ✌️:peace 👌:ok 🤞:luck 👀:eyes 💯:hundred ❤️:red-heart 🧡:orange-heart 💛:yellow-heart 💚:green-heart 💙:blue-heart 💜:purple-heart 🖤:black-heart'
  ],
  [
    'Notes',
    '✅:check ❌:cross ⚠️:warning ❗:exclamation ❓:question 💡:idea 📌:pin 📍:location ✏️:pencil 📝:memo 📚:books 📂:folder 📅:calendar 🔗:link 🔒:lock 🔍:search 📊:chart 🎯:target ⏰:alarm 🔔:bell'
  ],
  [
    'Favorites',
    '⭐:star ✨:sparkles 🔥:fire 🚀:rocket 🎉:party 🏆:trophy 💎:diamond 🌈:rainbow ☀️:sun 🌙:moon 🌱:plant 🌻:flower 🌍:earth ☕:coffee 🍕:pizza 🐱:cat 🐶:dog 💻:laptop 🛠️:tools 🐛:bug'
  ]
]
export function EmojiPicker({ finish }: { finish: Finish }): JSX.Element {
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()
  const groups = emojiGroups
    .map(([name, icons]) => {
      const options = icons
        .split(' ')
        .filter((item) => name.toLowerCase().includes(term) || item.includes(term))
        .map((item) => item.split(':'))
      return { name, options }
    })
    .filter((group) => group.options.length)
  return (
    <>
      <input
        className="rounded border p-2"
        aria-label="Search emojis"
        placeholder="Search emojis…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="max-h-72 overflow-auto">
        {groups.map(({ name, options }) => (
          <section className="mb-3" key={name}>
            <h4 className="mb-1 text-xs text-muted-foreground">{name}</h4>
            <div className="nv-emoji-grid">
              {options.map(([icon, title]) => (
                <button key={icon} title={title} type="button" onClick={() => finish(icon)}>
                  {icon}
                </button>
              ))}
            </div>
          </section>
        ))}
        {!groups.length && <p>No matching emojis</p>}
      </div>
    </>
  )
}

export function VideoPicker({ initial, finish }: { initial: string; finish: Finish }): JSX.Element {
  const [url, setUrl] = useState(initial)
  const id = youtubeId(url)
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (id) finish('https://www.youtube.com/watch?v=' + id)
      }}
    >
      <input
        className="rounded border p-2"
        aria-label="YouTube URL"
        placeholder="Paste a YouTube link or video ID"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      {url && !id && <p role="alert">Enter a valid YouTube video link.</p>}
      <Button type="submit" disabled={!id}>
        {initial ? 'Save video' : 'Insert video'}
      </Button>
    </form>
  )
}

export function Video({ value, edit }: { value: string; edit?: () => void }): JSX.Element {
  const id = youtubeId(value)
  const [loaded, setLoaded] = useState<string>()
  const [thumbErrorId, setThumbErrorId] = useState<string>()
  return (
    <section className="nv-video">
      {id ? (
        loaded === id ? (
          <iframe
            title="YouTube video"
            src={'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1'}
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="nv-video-load"
            aria-label="Play YouTube video"
            onClick={() => setLoaded(id)}
          >
            {thumbErrorId !== id && (
              <img
                className="nv-video-thumb"
                src={'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'}
                alt="YouTube video thumbnail"
                onError={() => setThumbErrorId(id)}
              />
            )}
            <span className="nv-video-play">
              <CirclePlay size={28} aria-hidden="true" />
              Play video
            </span>
          </button>
        )
      ) : (
        <p>Invalid YouTube link</p>
      )}
      <div className="nv-tools">
        {id && (
          <a
            href={'https://www.youtube.com/watch?v=' + id}
            target="_blank"
            rel="noopener noreferrer"
          >
            Watch on YouTube <ExternalLink size={13} />
          </a>
        )}
        {edit && (
          <button type="button" onClick={edit}>
            Change video
          </button>
        )}
      </div>
    </section>
  )
}

interface PendingImage {
  id: string
  name: string
  url: string
  markdown: string
}

function readFile(file: File): Promise<PendingImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const url = imageUrl(String(reader.result))
      const alt = file.name.replace(/\.[^.]+$/, '')
      if (url)
        resolve({
          id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          url,
          markdown: writeMarkdownImage({ url, alt })
        })
      else reject(new Error('Invalid image'))
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

const allowedImageType = /^image\/(png|jpeg|webp|gif)$/

function GalleryPicker({ add }: { add: (lines: string[]) => void }): JSX.Element {
  const [mode, setMode] = useState<'upload' | 'url'>('upload')
  const [url, setUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [files, setFiles] = useState<PendingImage[]>([])
  const [stagedUrls, setStagedUrls] = useState<PendingImage[]>([])
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [previewFailedUrl, setPreviewFailedUrl] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const link = imageUrl(url.trim())

  function stageCurrentUrl(): void {
    const trimmed = url.trim()
    if (!trimmed) return
    const valid = imageUrl(trimmed)
    if (!valid) {
      setError('Enter a valid HTTP or HTTPS image URL.')
      return
    }
    const cleanCaption = caption.trim()
    setStagedUrls((prev) => [
      ...prev,
      {
        id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: cleanCaption || valid,
        url: valid,
        markdown: writeMarkdownImage({ url: valid, alt: cleanCaption })
      }
    ])
    setUrl('')
    setCaption('')
    setPreviewFailedUrl('')
    setError('')
  }

  async function ingestFiles(selected: File[]): Promise<void> {
    if (!selected.length) return
    setError('')
    const invalid = selected.some((file) => !allowedImageType.test(file.type))
    if (invalid) {
      setError('Choose PNG, JPEG, WebP, or GIF images.')
      return
    }
    setBusy(true)
    try {
      const next = await Promise.all(selected.map(readFile))
      setFiles((prev) => [...prev, ...next])
    } catch {
      setError('Could not read the selected images.')
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const pendingUrlCount = stagedUrls.length + (link ? 1 : 0)
  const totalReady = mode === 'upload' ? files.length : pendingUrlCount
  const canSubmit = !busy && totalReady > 0 && !(mode === 'url' && url.trim() && !link)

  const submitLabel = busy
    ? 'Reading images…'
    : totalReady > 1
      ? `Add ${totalReady} images`
      : 'Add image'

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (!canSubmit) return
        if (mode === 'upload') {
          add(files.map((item) => item.markdown))
          return
        }
        const items = [...stagedUrls.map((item) => item.markdown)]
        if (link) items.push(writeMarkdownImage({ url: link, alt: caption.trim() }))
        add(items)
      }}
    >
      <div className="flex rounded-lg bg-muted p-1" role="group" aria-label="Image source">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="flex-1 text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
          aria-pressed={mode === 'upload'}
          onClick={() => {
            setMode('upload')
            setError('')
          }}
        >
          <ImagePlus size={14} aria-hidden="true" />
          Upload files
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="flex-1 text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
          aria-pressed={mode === 'url'}
          onClick={() => {
            setMode('url')
            setError('')
          }}
        >
          <Link2 size={14} aria-hidden="true" />
          Image URL
        </Button>
      </div>

      {mode === 'upload' ? (
        <div className="grid gap-3">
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
              void ingestFiles(Array.from(e.dataTransfer.files))
            }}
          >
            <input
              ref={inputRef}
              id="nv-gallery-file-input"
              className="sr-only"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              multiple
              disabled={busy}
              onChange={(e) => {
                void ingestFiles(Array.from(e.target.files ?? []))
              }}
            />
            <span className="nv-gallery-dropzone-icon" aria-hidden="true">
              <ImagePlus size={20} />
            </span>
            <div className="grid gap-0.5 text-center">
              <p className="text-sm font-medium text-foreground">
                {dragging ? 'Drop images here' : 'Drop images or browse'}
              </p>
              <p className="text-xs text-muted-foreground">PNG, JPEG, WebP, or GIF</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              Choose files
            </Button>
          </div>

          {files.length > 0 && (
            <div className="grid gap-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {files.length} {files.length === 1 ? 'image' : 'images'} selected
                </span>
                <button
                  type="button"
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                  onClick={() => setFiles([])}
                >
                  Clear all
                </button>
              </div>
              <div className="grid max-h-48 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                {files.map((item) => (
                  <div key={item.id} className="nv-gallery-staged">
                    <img src={item.url} alt={item.name} />
                    <button
                      type="button"
                      className="nv-gallery-staged-remove"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => setFiles((prev) => prev.filter((f) => f.id !== item.id))}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-3">
          <div className="grid gap-1.5">
            <label htmlFor="nv-gallery-url" className="text-xs font-medium text-foreground">
              Image address
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="nv-gallery-url"
                  autoFocus
                  placeholder="https://example.com/image.png"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value)
                    setPreviewFailedUrl('')
                    setError('')
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && url.trim()) {
                      e.preventDefault()
                      stageCurrentUrl()
                    }
                  }}
                  className="pl-9 pr-8"
                />
                {url && (
                  <button
                    type="button"
                    aria-label="Clear URL"
                    onClick={() => {
                      setUrl('')
                      setPreviewFailedUrl('')
                      setError('')
                    }}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={!link}
                onClick={stageCurrentUrl}
              >
                <Plus size={14} aria-hidden="true" />
                Add
              </Button>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label htmlFor="nv-gallery-caption" className="text-xs font-medium text-foreground">
              Caption <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="nv-gallery-caption"
              placeholder="Describe this image…"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && link) {
                  e.preventDefault()
                  stageCurrentUrl()
                }
              }}
            />
          </div>

          {link && (
            <div className="nv-gallery-url-preview">
              {previewFailedUrl === link ? (
                <span className="text-xs text-muted-foreground">
                  Preview unavailable — you can still add this URL.
                </span>
              ) : (
                <img
                  src={link}
                  alt={caption.trim() || 'URL preview'}
                  referrerPolicy="no-referrer"
                  onError={() => setPreviewFailedUrl(link)}
                />
              )}
            </div>
          )}

          {stagedUrls.length > 0 && (
            <div className="grid gap-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {stagedUrls.length} {stagedUrls.length === 1 ? 'URL' : 'URLs'} queued
                </span>
                <button
                  type="button"
                  className="text-xs font-medium text-muted-foreground hover:text-foreground"
                  onClick={() => setStagedUrls([])}
                >
                  Clear all
                </button>
              </div>
              <div className="grid max-h-40 grid-cols-3 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                {stagedUrls.map((item) => (
                  <div key={item.id} className="nv-gallery-staged">
                    <img src={item.url} alt={item.name} referrerPolicy="no-referrer" />
                    <button
                      type="button"
                      className="nv-gallery-staged-remove"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => setStagedUrls((prev) => prev.filter((u) => u.id !== item.id))}
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {(error || (mode === 'url' && url.trim() && !link)) && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {error || 'Enter a valid HTTP or HTTPS image URL.'}
        </p>
      )}

      <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
        <DialogClose render={<Button type="button" variant="ghost" size="sm" />}>
          Cancel
        </DialogClose>
        <Button type="submit" size="sm" disabled={!canSubmit}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

export function Gallery({ value, onChange }: { value: string; onChange?: Finish }): JSX.Element {
  const [adding, setAdding] = useState(false)
  const [zoom, setZoom] = useState<number>()
  const lines = useMemo(() => (value ? value.split('\n') : []), [value])
  const images = useMemo(
    () =>
      lines.map((line) => {
        const image = readMarkdownImage(line) ?? { url: line, alt: '' }
        return { ...image, src: imageUrl(image.url) }
      }),
    [lines]
  )
  const active = zoom === undefined ? undefined : images[zoom]

  function moveImage(index: number, offset: number): void {
    const next = index + offset
    if (!onChange || next < 0 || next >= lines.length) return
    const copy = [...lines]
    copy.splice(next, 0, ...copy.splice(index, 1))
    onChange(copy.join('\n'))
  }

  const layout =
    images.length <= 1
      ? 'single'
      : images.length === 2
        ? 'pair'
        : images.length === 3
          ? 'trio'
          : 'grid'

  return (
    <section className="nv-gallery-shell" data-editing={onChange ? 'true' : undefined}>
      {onChange && (
        <header className="nv-gallery-bar">
          <div className="nv-gallery-title">
            <Images size={16} aria-hidden="true" />
            <span>Gallery</span>
            <span className="nv-gallery-count">
              {images.length} {images.length === 1 ? 'image' : 'images'}
            </span>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={() => setAdding(true)}>
            <Plus size={14} aria-hidden="true" />
            Add images
          </Button>
        </header>
      )}

      {!lines.length ? (
        <div className="nv-gallery-empty">
          <Images size={24} aria-hidden="true" />
          <span>No images in gallery</span>
          {onChange && (
            <Button type="button" size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus size={14} aria-hidden="true" />
              Add images
            </Button>
          )}
        </div>
      ) : onChange ? (
        <div className="nv-gallery nv-gallery-edit">
          {images.map((image, i) => {
            const url = image.src
            const alt = image.alt || 'Image ' + (i + 1)
            return (
              <figure key={i} className="nv-gallery-card">
                <div className="nv-gallery-media">
                  {url ? (
                    <button
                      type="button"
                      className="nv-gallery-zoom"
                      aria-label={'Enlarge ' + alt}
                      onClick={() => setZoom(i)}
                    >
                      <img
                        src={url}
                        alt={alt}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  ) : (
                    <span className="nv-gallery-invalid">Invalid image URL</span>
                  )}
                  <div className="nv-gallery-actions">
                    <button
                      type="button"
                      aria-label={'Move ' + alt + ' left'}
                      title="Move left"
                      disabled={i === 0}
                      onClick={() => moveImage(i, -1)}
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={'Move ' + alt + ' right'}
                      title="Move right"
                      disabled={i === images.length - 1}
                      onClick={() => moveImage(i, 1)}
                    >
                      <ChevronRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="nv-gallery-remove"
                      aria-label={'Remove ' + alt}
                      title="Remove image"
                      onClick={() => onChange(lines.filter((_, j) => i !== j).join('\n'))}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <input
                  className="nv-gallery-caption-input"
                  aria-label={'Caption ' + (i + 1)}
                  placeholder="Add caption…"
                  value={image.alt}
                  onChange={(e) =>
                    onChange(
                      lines
                        .map((line, j) =>
                          i === j ? writeMarkdownImage({ ...image, alt: e.target.value }) : line
                        )
                        .join('\n')
                    )
                  }
                />
              </figure>
            )
          })}
        </div>
      ) : (
        <div className="nv-gallery nv-gallery-preview" data-layout={layout}>
          {images.map((image, i) => {
            const url = image.src
            const alt = image.alt || 'Image ' + (i + 1)
            return (
              <figure key={i} className="nv-gallery-tile">
                {url ? (
                  <button
                    type="button"
                    className="nv-gallery-zoom"
                    aria-label={'Enlarge ' + alt}
                    onClick={() => setZoom(i)}
                  >
                    <img
                      src={url}
                      alt={alt}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                    />
                    {image.alt && <figcaption className="nv-gallery-overlay">{image.alt}</figcaption>}
                  </button>
                ) : (
                  <span className="nv-gallery-invalid">Invalid image URL</span>
                )}
              </figure>
            )
          })}
        </div>
      )}

      {adding && onChange && (
        <Dialog open onOpenChange={setAdding}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader className="gap-1 pr-6">
              <DialogTitle>Add to gallery</DialogTitle>
              <DialogDescription>
                Upload images from your device or paste an image link.
              </DialogDescription>
            </DialogHeader>
            <GalleryPicker
              add={(items) => {
                onChange([...lines, ...items].join('\n'))
                setAdding(false)
              }}
            />
          </DialogContent>
        </Dialog>
      )}
      {active && zoom !== undefined && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setZoom(undefined)
          }}
        >
          <DialogContent
            className="sm:max-w-4xl"
            onKeyDown={(e) => {
              if (images.length < 2) return
              if (e.key === 'ArrowLeft') {
                e.preventDefault()
                setZoom((zoom + images.length - 1) % images.length)
              } else if (e.key === 'ArrowRight') {
                e.preventDefault()
                setZoom((zoom + 1) % images.length)
              }
            }}
          >
            <DialogTitle className="flex items-center justify-between gap-3 pr-8">
              <span className="truncate">{active.alt || 'Gallery image'}</span>
              {images.length > 1 && (
                <span className="shrink-0 text-xs font-normal text-muted-foreground">
                  {zoom + 1} / {images.length}
                </span>
              )}
            </DialogTitle>
            <div className="relative flex items-center justify-center">
              {images.length > 1 && (
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="absolute left-2 z-10 rounded-full opacity-90 shadow"
                  aria-label="Previous image"
                  onClick={() => setZoom((zoom + images.length - 1) % images.length)}
                >
                  <ChevronLeft size={18} />
                </Button>
              )}
              <img
                className="mx-auto max-h-[75vh] rounded-md object-contain"
                src={active.src}
                alt={active.alt || 'Gallery image'}
                referrerPolicy="no-referrer"
              />
              {images.length > 1 && (
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="absolute right-2 z-10 rounded-full opacity-90 shadow"
                  aria-label="Next image"
                  onClick={() => setZoom((zoom + 1) % images.length)}
                >
                  <ChevronRight size={18} />
                </Button>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  )
}
