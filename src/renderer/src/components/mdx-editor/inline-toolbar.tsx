import { useState, type CSSProperties, type JSX } from 'react'
import { Bold, Code, Highlighter, Italic, Link, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { HighlightColor, InlineFormat } from './markdown-inline'

const highlightColors: { id: HighlightColor; label: string }[] = [
  { id: 'yellow', label: 'Yellow' },
  { id: 'green', label: 'Green' },
  { id: 'blue', label: 'Blue' },
  { id: 'purple', label: 'Purple' },
  { id: 'red', label: 'Red' }
]

const tools = [
  { id: 'bold', title: 'Bold', icon: Bold },
  { id: 'italic', title: 'Italic', icon: Italic },
  { id: 'highlight', title: 'Highlight', icon: Highlighter },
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
  const [pickingColor, setPickingColor] = useState(false)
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
      ) : pickingColor ? (
        <div className="nv-highlight-swatches" role="group" aria-label="Choose highlight color">
          {highlightColors.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="nv-highlight-swatch"
              data-color={id}
              title={label}
              aria-label={`Highlight ${label}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => apply('highlight', id)}
            />
          ))}
          <button
            type="button"
            className="nv-highlight-clear"
            title="Remove highlight"
            aria-label="Remove highlight"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => apply('highlight', 'clear')}
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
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
                    onClick={() =>
                      id === 'link'
                        ? setAddingLink(true)
                        : id === 'highlight'
                          ? setPickingColor(true)
                          : apply(id)
                    }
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
