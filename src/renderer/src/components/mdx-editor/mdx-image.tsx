import { useState, type JSX, type RefCallback } from 'react'
import { Image as ImageIcon } from 'lucide-react'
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

  return (
    <figure className="vault-mdx-image">
      {url && failedUrl !== url && (
        <img
          src={url}
          alt={image.alt}
          title={image.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(url)}
        />
      )}
      {url && failedUrl === url && <p role="status">The image couldn’t be loaded.</p>}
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
                type="url"
                name="url"
                ref={inputRef}
                defaultValue={image.url}
                required
                placeholder="https://example.com/image.png"
                aria-invalid={invalid}
                onChange={() => setInvalid(false)}
              />
            </label>
            <label>
              Alt text
              <Input name="alt" defaultValue={image.alt} placeholder="Describe the image" />
            </label>
            {invalid && <p role="alert">Enter an HTTP or HTTPS image URL.</p>}
            <div className="vault-mdx-image-actions">
              <Button type="submit" size="sm">
                {url ? 'Save image' : 'Insert image'}
              </Button>
              {url && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
            <ImageIcon aria-hidden="true" /> Edit image
          </Button>
        ))}
    </figure>
  )
}
