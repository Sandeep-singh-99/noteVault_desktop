import { useState, type JSX, type ReactNode } from 'react'
import { Code, Columns2, Eye, FileCode } from 'lucide-react'
import PreviewMdx from '@/components/preview.mdx'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MdxSourceEditor, type MdxSourceProps } from './mdx-source-editor'

const modes = [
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
                      onClick={() => setMode(id)}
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
      <div className="vault-mdx-canvas" data-split={mode === 'split' || undefined}>
        {(mode === 'source' || mode === 'split') && (
          <MdxSourceEditor value={value} readOnly={readOnly} onChange={onChange} />
        )}
        {(mode === 'preview' || mode === 'split') && <PreviewMdx value={value} />}
      </div>
    </article>
  )
}
