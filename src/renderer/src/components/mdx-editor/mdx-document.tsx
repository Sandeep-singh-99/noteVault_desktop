import { EditorView } from '@uiw/react-codemirror'
import { markdownBlocks } from './markdown-blocks'
import {
  memo,
  useDeferredValue,
  useId,
  useMemo,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent,
  type ReactNode
} from 'react'
import { Code, Columns2, Eye, FileCode, ListTree, Pencil } from 'lucide-react'
import PreviewMdx from '@/components/preview.mdx'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MdxBlockEditor } from './mdx-block-editor'
import { MdxSourceEditor, type MdxSourceProps } from './mdx-source-editor'

import { MdxInsert } from './mdx-insert'
import type { VaultLinks } from './mdx-context'

const Preview = memo(PreviewMdx)

function MdxPreview({ value, split }: { value: string; split: boolean }): JSX.Element {
  const deferred = useDeferredValue(value)
  return <Preview value={split ? deferred : value} />
}

const modes = [
  { id: 'edit', label: 'Edit', icon: Pencil },
  { id: 'source', label: 'Source', icon: Code },
  { id: 'split', label: 'Split', icon: Columns2 },
  { id: 'preview', label: 'Preview', icon: Eye }
] as const

type Mode = (typeof modes)[number]['id']

export function MdxDocument({
  notes,
  openNote,
  heading,
  value,
  readOnly,
  onChange
}: MdxSourceProps & VaultLinks & { heading: ReactNode }): JSX.Element {
  const [mode, setMode] = useState<Mode>(!readOnly && !value ? 'edit' : 'preview')
  const [outline, setOutline] = useState(false)
  const canvas = useRef<HTMLDivElement>(null)
  const headings = useMemo(
    () => (outline ? markdownBlocks(value).filter((block) => block.kind === 'heading') : []),
    [outline, value]
  )
  function jump(index: number): void {
    const root = canvas.current
    if (!root) return
    const source = root.querySelector<HTMLElement>('.vault-mdx-source-editor .cm-content')
    if (source) {
      const editor = EditorView.findFromDOM(source)
      const offset = headings[index].start
      const anchor = value.slice(0, offset).replace(/\r\n/g, '\n').length
      if (editor && anchor <= editor.state.doc.length) {
        editor.dispatch({ selection: { anchor }, scrollIntoView: true })
        editor.focus()
      }
    }
    const targets = root.querySelectorAll(
      '.vault-mdx-block[data-kind="heading"], .vault-mdx-preview > div > :is(h1,h2,h3,h4,h5,h6)'
    )
    targets[index]?.scrollIntoView({ block: 'start' })
  }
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
    <MdxInsert notes={notes} openNote={openNote} value={value}>
      <article className="vault-mdx-document">
        <header className="vault-mdx-header">
          <div className="vault-mdx-identity">
            <span className="vault-mdx-file-icon" data-ext="mdx">
              <FileCode size={22} aria-hidden="true" />
            </span>
            <div className="vault-mdx-heading">{heading}</div>
          </div>
          <Button
            size="icon-sm"
            variant={outline ? 'secondary' : 'ghost'}
            title="Document outline"
            aria-label="Document outline"
            aria-pressed={outline}
            onClick={() => setOutline(!outline)}
          >
            <ListTree size={16} />
          </Button>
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
        <div className="vault-mdx-workarea">
          {outline && (
            <aside className="vault-document-outline" aria-label="Document outline">
              <strong>Outline</strong>
              {!headings.length && <p>Add a heading to see it here.</p>}
              {headings.map((entry, index) => (
                <button
                  key={entry.start}
                  onClick={() => jump(index)}
                  style={{ paddingLeft: 6 + ((entry.level ?? 1) - 1) * 12 }}
                >
                  {value.slice(entry.contentStart, entry.contentEnd) || 'Untitled heading'}
                </button>
              ))}
            </aside>
          )}
          <div
            ref={canvas}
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
            {(mode === 'preview' || mode === 'split') && (
              <MdxPreview value={value} split={mode === 'split'} />
            )}
          </div>
        </div>
      </article>
    </MdxInsert>
  )
}
