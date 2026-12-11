import { useState, type JSX, type ReactNode } from 'react'
import { Code, Eye, FileCode, SquarePen } from 'lucide-react'
import PreviewMdx from '@/components/preview.mdx'
import { Button } from '@/components/ui/button'
import { MdxBlockEditor } from './mdx-block-editor'
import { MdxSourceEditor, type MdxSourceProps } from './mdx-source-editor'

export function MdxDocument({
  heading,
  value,
  readOnly,
  onChange
}: MdxSourceProps & { heading: ReactNode }): JSX.Element {
  const [mode, setMode] = useState<'edit' | 'preview' | 'source'>('edit')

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
          <Button variant="ghost" aria-pressed={mode === 'edit'} onClick={() => setMode('edit')}>
            <SquarePen aria-hidden="true" /> Edit
          </Button>
          <Button
            variant="ghost"
            aria-pressed={mode === 'preview'}
            onClick={() => setMode('preview')}
          >
            <Eye aria-hidden="true" /> Preview
          </Button>
          <Button
            variant="ghost"
            aria-pressed={mode === 'source'}
            onClick={() => setMode('source')}
          >
            <Code aria-hidden="true" /> Source
          </Button>
        </div>
      </header>
      <div className="vault-mdx-canvas">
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
