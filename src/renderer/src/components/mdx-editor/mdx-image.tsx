import { useMemo, useRef, useState, type JSX, type RefCallback } from 'react'
import { Image as ImageIcon, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { imageUrl, websiteUrl, type MarkdownImage } from './markdown-media'

export function MdxImage({
  image,
  centered,
  readOnly,
  inputRef,
  onChange
}: {
  image: MarkdownImage
  centered?: boolean
  readOnly?: boolean
  inputRef: RefCallback<HTMLInputElement>
  onChange: (image: MarkdownImage) => void
}): JSX.Element {
  const url = useMemo(() => imageUrl(image.url), [image.url])
  const [editing, setEditing] = useState(!url)
  const [invalid, setInvalid] = useState(false)
  const [failedUrl, setFailedUrl] = useState<string>()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const formRef = useRef<HTMLFormElement>(null)
  const [linkError, setLinkError] = useState(false)
  const [dragWidth, setDragWidth] = useState<number>()
  const drag = useRef<{ x: number; width: number } | null>(null)

  function formImage(): MarkdownImage | undefined {
    const form = formRef.current
    if (!form) return image
    if (!form.reportValidity()) return
    const data = new FormData(form)
    const target = String(data.get('link') ?? '').trim()
    const link = websiteUrl(target)
    if (target && !link) {
      setLinkError(true)
      return
    }
    return {
      ...image,
      link,
      width: Number(data.get('width')) || undefined,
      alt: String(data.get('alt') ?? '')
    }
  }

  function handleLocalFile(file: File): void {
    const draft = formImage()
    if (!draft) return
    const reader = new FileReader()
    reader.onload = () => {
      const next = imageUrl(String(reader.result ?? ''))
      if (!next) {
        setInvalid(true)
        return
      }
      onChange({
        ...draft,
        url: next,
        alt: draft.alt || file.name.replace(/\.[^.]+$/, '')
      })
      setFailedUrl(undefined)
      setInvalid(false)
      setEditing(false)
    }
    reader.readAsDataURL(file)
  }

  const picture = (
    <img
      src={url}
      alt={image.alt}
      title={image.title}
      width={dragWidth ?? image.width}
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(url)}
    />
  )

  return (
    <figure className="vault-mdx-image" data-centered={centered}>
      {!readOnly && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) handleLocalFile(file)
            e.target.value = ''
          }}
        />
      )}
      {url && failedUrl !== url && (
        <div className="vault-mdx-image-frame">
          {image.link ? (
            <a
              href={image.link}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={image.alt || image.link}
              title={image.link}
            >
              {picture}
            </a>
          ) : (
            picture
          )}
          {!readOnly && !editing && (
            <span
              className="vault-mdx-image-grip"
              title="Drag to resize image"
              onPointerDown={(e) => {
                if (e.button !== 0) return
                e.preventDefault()
                const frame = e.currentTarget.parentElement!
                drag.current = { x: e.clientX, width: frame.getBoundingClientRect().width }
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (!drag.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
                const max = e.currentTarget.closest('figure')!.clientWidth
                const delta = (e.clientX - drag.current.x) * (centered ? 2 : 1)
                setDragWidth(Math.min(max, Math.max(32, Math.round(drag.current.width + delta))))
              }}
              onPointerUp={(e) => {
                if (dragWidth && e.currentTarget.hasPointerCapture(e.pointerId))
                  onChange({ ...image, width: dragWidth })
              }}
              onLostPointerCapture={() => {
                drag.current = null
                setDragWidth(undefined)
              }}
            />
          )}
        </div>
      )}
      {url && failedUrl === url && (
        <p role="status">
          The image couldn’t be loaded.{' '}
          <button
            type="button"
            className="underline cursor-pointer"
            onClick={() => setFailedUrl(undefined)}
          >
            Retry
          </button>
        </p>
      )}
      {readOnly && !url && <p>{image.alt || 'Image URL missing'}</p>}
      {!readOnly &&
        (editing ? (
          <form
            ref={formRef}
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              const draft = formImage()
              if (!draft) return
              const source = String(data.get('url') ?? '').trim()
              const next = imageUrl(source || (image.url.startsWith('data:') ? image.url : ''))
              if (!next) {
                setInvalid(true)
                return
              }
              onChange({ ...draft, url: next })
              setFailedUrl(undefined)
              setEditing(false)
            }}
          >
            <label>
              Image URL
              <Input
                type="text"
                name="url"
                ref={inputRef}
                defaultValue={image.url.startsWith('data:') ? '' : image.url}
                placeholder={
                  image.url.startsWith('data:') ? 'Uploaded image' : 'https://example.com/image.png'
                }
                aria-invalid={invalid}
                onChange={() => setInvalid(false)}
              />
            </label>
            <label>
              Alt text
              <Input name="alt" defaultValue={image.alt} placeholder="Describe the image" />
            </label>
            <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-3">
              <label>
                Website link (optional)
                <Input
                  name="link"
                  defaultValue={image.link}
                  placeholder="https://example.com"
                  aria-invalid={linkError}
                  onChange={() => setLinkError(false)}
                />
              </label>
              <label>
                Width (px)
                <Input
                  name="width"
                  type="number"
                  min={1}
                  max={99999}
                  defaultValue={image.width}
                  placeholder="Auto"
                />
              </label>
            </div>
            {linkError && (
              <p role="alert">Enter a website link starting with http:// or https://.</p>
            )}
            {invalid && <p role="alert">Enter an HTTP/HTTPS URL or upload an image file.</p>}
            <div className="vault-mdx-image-actions">
              <Button type="submit" size="sm">
                {url ? 'Save image' : 'Insert image'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload aria-hidden="true" /> Upload file
              </Button>
              {url && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        ) : (
          <div className="vault-mdx-image-actions-inline flex flex-wrap items-center gap-1.5">
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <ImageIcon aria-hidden="true" /> Edit image
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload aria-hidden="true" /> Upload file
            </Button>
            {image.width && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange({ ...image, width: undefined })}
              >
                Reset size
              </Button>
            )}
          </div>
        ))}
    </figure>
  )
}
