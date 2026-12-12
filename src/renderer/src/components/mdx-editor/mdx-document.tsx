import { useId, useRef, useState, type JSX, type KeyboardEvent, type ReactNode } from 'react'
import { Code, Columns2, Eye, FileCode, Pencil } from 'lucide-react'
import PreviewMdx from '@/components/preview.mdx'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MdxBlockEditor } from './mdx-block-editor'
import { MdxSourceEditor, type MdxSourceProps } from './mdx-source-editor'

const modes = [
  { id: 'edit', label: 'Edit', icon: Pencil },
  { id: 'source', label: 'Source', icon: Code },
  { id: 'split', label: 'Split', icon: Columns2 },
  { id: 'preview', label: 'Preview', icon: Eye }
] as const

type Mode = (typeof modes)[number]['id']

export function MdxDocument({
  heading,
  value,
  readOnly,
  onChange
}: MdxSourceProps & { heading: ReactNode }): JSX.Element {
  const [mode, setMode] = useState<Mode>('preview')
  const tabIdPrefix = useId()
  const tabRefs = useRef<Partial<Record<Mode, HTMLButtonElement | null>>>({})

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % modes.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + modes.length) % modes.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = modes.length - 1

    if (nextIndex === null) return
    event.preventDefault()
    const nextMode = modes[nextIndex].id
    setMode(nextMode)
    tabRefs.current[nextMode]?.focus()
  }

  return (
    <article className="vault-mdx-document">
      <header className="vault-mdx-header">
        <div className="vault-mdx-identity">
          <span className="vault-mdx-file-icon">
            <FileCode size={22} aria-hidden="true" />
          </span>
          <div className="vault-mdx-heading">{heading}</div>
        </div>
        <div className="vault-mdx-modes" role="tablist" aria-label="MDX view">
          <TooltipProvider delay={250}>
            {modes.map(({ id, label, icon: Icon }, index) => {
              const selected = mode === id
              return (
                <Tooltip key={id}>
                  <TooltipTrigger
                    render={
                      <Button
                        ref={(el) => {
                          tabRefs.current[id] = el
                        }}
                        id={`${tabIdPrefix}-${id}`}
                        type="button"
                        role="tab"
                        variant="ghost"
                        size="icon-lg"
                        aria-label={label}
                        aria-selected={selected}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => setMode(id)}
                        onKeyDown={(event) => handleTabKeyDown(event, index)}
                      />
                    }
                  >
                    <Icon aria-hidden="true" />
                  </TooltipTrigger>
                  <TooltipContent>{label}</TooltipContent>
                </Tooltip>
              )
            })}
          </TooltipProvider>
        </div>
      </header>
      <div
        className="vault-mdx-canvas"
        role="tabpanel"
        aria-labelledby={`${tabIdPrefix}-${mode}`}
        data-split={mode === 'split' || undefined}
      >
        {mode === 'edit' && (
          <MdxBlockEditor value={value} readOnly={readOnly} onChange={onChange} />
        )}
        {(mode === 'source' || mode === 'split') && (
          <MdxSourceEditor value={value} readOnly={readOnly} onChange={onChange} />
        )}
        {(mode === 'preview' || mode === 'split') && <PreviewMdx value={value} />}
      </div>
    </article>
  )
}
