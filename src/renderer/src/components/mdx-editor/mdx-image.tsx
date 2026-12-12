import { useRef, useState, type JSX, type RefCallback } from 'react'
import { Image as ImageIcon, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { imageUrl, type MarkdownImage } from './markdown-media'

export function MdxImage({
  image,
  readOnly,
  inputRef,
  onChange
}: {
  image: MarkdownImage
  readOnly?: boolean
  inputRef: RefCallback<HTMLInputElement>
  onChange: (image: MarkdownImage) => void
}): JSX.Element {
  const url = imageUrl(image.url)
  const [editing, setEditing] = useState(!url)
  const [invalid, setInvalid] = useState(false)
  const [failedUrl, setFailedUrl] = useState<string>()
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleLocalFile(file: File): void {
    const reader = new FileReader()
    reader.onload = () => {
      const next = imageUrl(String(reader.result ?? ''))
      if (!next) {
        setInvalid(true)
        return
      }
      onChange({
        ...image,
        url: next,
        alt: image.alt || file.name.replace(/\.[^.]+$/, '')
      })
      setFailedUrl(undefined)
      setInvalid(false)
      setEditing(false)
    }
    reader.readAsDataURL(file)
  }

  return (
    <figure className="vault-mdx-image">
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
        <img
          src={url}
          alt={image.alt}
          title={image.title}
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(url)}
        />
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
            onSubmit={(event) => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              const next = imageUrl(String(data.get('url') ?? '').trim())
              if (!next) {
                setInvalid(true)
                return
              }
              onChange({ ...image, url: next, alt: String(data.get('alt') ?? '') })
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
                placeholder="https://example.com/image.png"
                aria-invalid={invalid}
                onChange={() => setInvalid(false)}
              />
            </label>
            <label>
              Alt text
              <Input name="alt" defaultValue={image.alt} placeholder="Describe the image" />
            </label>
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
          <div className="flex items-center gap-1.5">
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
          </div>
        ))}
    </figure>
  )
}
