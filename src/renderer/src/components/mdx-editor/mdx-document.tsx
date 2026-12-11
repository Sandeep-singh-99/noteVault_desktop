import { useLayoutEffect, useRef, useState, type JSX, type ReactNode } from 'react'
import { Code, Eye, FileCode, SquarePen } from 'lucide-react'
import PreviewMdx from '@/components/preview.mdx'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MdxBlockEditor } from './mdx-block-editor'
import { MdxSourceEditor, type MdxSourceProps } from './mdx-source-editor'

const modes = [
  { id: 'edit', label: 'Edit', icon: SquarePen },
  { id: 'preview', label: 'Preview', icon: Eye },
  { id: 'source', label: 'Source', icon: Code }
] as const

type Mode = (typeof modes)[number]['id']

function codeFields(scroller: Element): HTMLTextAreaElement[] {
  return Array.from(scroller.querySelectorAll('.vault-mdx-code-frame textarea'))
}

export function MdxDocument({
  heading,
  value,
  readOnly,
  onChange
}: MdxSourceProps & { heading: ReactNode }): JSX.Element {
  const [mode, setMode] = useState<Mode>('edit')
  const canvas = useRef<HTMLDivElement>(null)
  const scrollPosition = useRef<{
    top: number
    code?: { index: number; value: string; offset: number }
    codeOffsets: Map<string, { positions: number[]; next: number }>
  }>(null)

  function switchMode(next: Mode): void {
    if (next === mode) return
    const scroller = canvas.current?.firstElementChild
    if (mode !== 'source' && next !== 'source' && scroller) {
      const bounds = scroller.getBoundingClientRect()
      const fields = codeFields(scroller)
      const codeOffsets = new Map<string, { positions: number[]; next: number }>()
      for (const field of fields) {
        const offsets = codeOffsets.get(field.value)
        if (offsets) offsets.positions.push(field.scrollLeft)
        else codeOffsets.set(field.value, { positions: [field.scrollLeft], next: 0 })
      }
      const index = fields.findIndex((field) => {
        const rect = field.getBoundingClientRect()
        return rect.bottom > bounds.top && rect.top < bounds.bottom
      })
      const field = fields[index]
      scrollPosition.current = {
        top: scroller.scrollTop,
        codeOffsets,
        code: field && {
          index,
          value: field.value,
          offset: field.getBoundingClientRect().top - bounds.top
        }
      }
    }
    setMode(next)
  }

  useLayoutEffect(() => {
    const scroller = canvas.current?.firstElementChild
    const position = scrollPosition.current
    scrollPosition.current = null
    if (!scroller || !position) return

    // Preview mounts its code frames into the parsed Markdown before the next paint.
    const frame = requestAnimationFrame(() => {
      scroller.scrollTop = position.top
      const fields = codeFields(scroller)
      for (const field of fields) {
        const offsets = position.codeOffsets.get(field.value)
        if (offsets) field.scrollLeft = offsets.positions[offsets.next++] ?? 0
      }
      const code = position.code
      if (!code) return
      const field =
        fields[code.index]?.value === code.value
          ? fields[code.index]
          : fields.find((candidate) => candidate.value === code.value)
      if (field) {
        scroller.scrollTop +=
          field.getBoundingClientRect().top - scroller.getBoundingClientRect().top - code.offset
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [mode])

  return (
    <article className="vault-mdx-document">
      <header className="vault-mdx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon">
            <FileCode size={22} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>
        <div className="vault-mdx-modes" role="group" aria-label="MDX view">
          <TooltipProvider delay={250}>
            {modes.map(({ id, label, icon: Icon }) => (
              <Tooltip key={id}>
                <TooltipTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-lg"
                      aria-label={label}
                      aria-pressed={mode === id}
                      onClick={() => switchMode(id)}
                    />
                  }
                >
                  <Icon aria-hidden="true" />
                </TooltipTrigger>
                <TooltipContent>{label}</TooltipContent>
              </Tooltip>
            ))}
          </TooltipProvider>
        </div>
      </header>
      <div className="vault-mdx-canvas" ref={canvas}>
        {mode === 'preview' && <PreviewMdx value={value} />}
        {mode === 'source' && (
          <MdxSourceEditor value={value} readOnly={readOnly} onChange={onChange} />
        )}
        {mode === 'edit' && (
          <MdxBlockEditor value={value} readOnly={readOnly} onChange={onChange} />
        )}
      </div>
    </article>
  )
}
