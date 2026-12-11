import { useState, type CSSProperties, type JSX } from 'react'
import { Bold, Code, Italic, Link } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { InlineFormat } from './markdown-inline'

const tools = [
  { id: 'bold', title: 'Bold', icon: Bold },
  { id: 'italic', title: 'Italic', icon: Italic },
  { id: 'link', title: 'Link', icon: Link },
  { id: 'code', title: 'Inline code', icon: Code }
] as const

export function InlineToolbar({
  position,
  onApply,
  onClose
}: {
  position: CSSProperties
  onApply: (format: InlineFormat, url?: string) => boolean
  onClose: () => void
}): JSX.Element {
  const [addingLink, setAddingLink] = useState(false)
  const [error, setError] = useState('')

  function apply(format: InlineFormat, url?: string): void {
    if (!onApply(format, url)) setError('Select a whole formatted span or unformatted text.')
  }

  return (
    <div
      className="vault-inline-toolbar"
      style={position}
      role="group"
      aria-label="Format selected text"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      {addingLink ? (
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const value = String(new FormData(event.currentTarget).get('url') ?? '').trim()
            try {
              const url = new URL(value)
              if (!(url.protocol === 'http:' || url.protocol === 'https:')) throw new Error()
              apply('link', url.href)
            } catch {
              setError('Enter an http or https URL.')
            }
          }}
        >
          <Input
            autoFocus
            name="url"
            aria-label="Link URL"
            placeholder="https://example.com"
            required
            aria-invalid={!!error}
          />
          <Button type="submit" size="sm">
            Apply
          </Button>
        </form>
      ) : (
        <TooltipProvider delay={250}>
          {tools.map(({ id, title, icon: Icon }) => (
            <Tooltip key={id}>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={title}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => (id === 'link' ? setAddingLink(true) : apply(id))}
                  />
                }
              >
                <Icon aria-hidden="true" />
              </TooltipTrigger>
              <TooltipContent>{title}</TooltipContent>
            </Tooltip>
          ))}
        </TooltipProvider>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
