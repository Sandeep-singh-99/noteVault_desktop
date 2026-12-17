import { useMemo, useState, type JSX } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CirclePlay,
  ExternalLink,
  Images,
  Plus,
  Trash2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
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

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const url = imageUrl(String(reader.result))
      if (url) resolve(writeMarkdownImage({ url, alt: file.name.replace(/\.[^.]+$/, '') }))
      else reject(new Error('Invalid image'))
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function GalleryPicker({ add }: { add: (lines: string[]) => void }): JSX.Element {
  const [url, setUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [files, setFiles] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const link = imageUrl(url)
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (busy || (!link && !files.length)) return
        add(link ? [...files, writeMarkdownImage({ url: link, alt: caption })] : files)
      }}
    >
      <label>
        Choose images
        <input
          className="block w-full py-2"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          disabled={busy}
          onChange={async (e) => {
            const selected = Array.from(e.target.files ?? [])
            setFiles([])
            setError('')
            if (selected.some((file) => !/^image\/(png|jpeg|webp|gif)$/.test(file.type))) {
              setError('Choose PNG, JPEG, WebP or GIF images.')
              return
            }
            setBusy(true)
            try {
              setFiles(await Promise.all(selected.map(readFile)))
            } catch {
              setError('Could not read the selected images.')
            } finally {
              setBusy(false)
            }
          }}
        />
      </label>
      <input
        className="rounded border p-2"
        placeholder="Or paste an image URL"
        aria-label="Image URL"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
      />
      {url && (
        <input
          className="rounded border p-2"
          placeholder="Caption"
          aria-label="Caption"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />
      )}
      {(error || (url && !link)) && <p role="alert">{error || 'Enter a valid image URL.'}</p>}
      <Button type="submit" disabled={busy || !!error || (url ? !link : !files.length)}>
        {busy ? 'Reading images…' : 'Add images'}
      </Button>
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
          <DialogContent>
            <DialogTitle>Add to gallery</DialogTitle>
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
