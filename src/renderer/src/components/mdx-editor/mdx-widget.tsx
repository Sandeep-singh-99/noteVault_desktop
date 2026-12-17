import { Plus } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { codeLanguages } from './code-highlighting'
import { MdxTabs } from './mdx-tabs'
import { LabelBlock, ProgressBlock, StructuredBlock, DeveloperBlock } from './mdx-extra-blocks'
import { Video, Gallery } from './mdx-media-blocks'
import { DateStamp } from './mdx-date'
import { Flowchart } from './mdx-flowchart'
import { tocEntries, readToc, readPanels, writePanels } from './widget-parts'
import { slashCommands } from './slash-commands'
import { lazy, Suspense, useContext, useState, useEffect, type JSX } from 'react'
import katex from 'katex'
import 'katex/dist/katex.min.css'
import { VaultContext, InsertContext } from './mdx-context'
import { MdxCodeFrame } from './mdx-code-frame'
import { markdownPreview } from './markdown-preview'

function Drawing({ body }: { body: string }): JSX.Element {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    let active = true
    async function render(): Promise<void> {
      const scene = JSON.parse(body || '{}')
      if (!scene.elements?.some((el: { isDeleted: boolean }) => !el.isDeleted)) {
        if (active) setSrc('')
        return
      }
      const { exportToSvg, restore } = await import('@excalidraw/excalidraw')
      const data = restore(scene, null, null)
      const svg = await exportToSvg({
        elements: data.elements,
        files: data.files,
        appState: { ...data.appState, exportBackground: true }
      })
      if (active)
        setSrc(
          'data:image/svg+xml;charset=utf-8,' +
            encodeURIComponent(new XMLSerializer().serializeToString(svg))
        )
    }
    render().catch(() => {
      if (active) setSrc('')
    })
    return () => {
      active = false
    }
  }, [body])
  return src ? (
    <img alt="Drawing preview" src={src} />
  ) : (
    <span>{src === undefined ? 'Loading drawing…' : 'Empty or unavailable drawing'}</span>
  )
}

function parseAttachment(value: string): { name: string; data: string } | undefined {
  try {
    const { name, data } = JSON.parse(value)
    if (
      typeof name === 'string' &&
      typeof data === 'string' &&
      /^[A-Za-z0-9+/]*={0,2}$/.test(data) &&
      data.length % 4 === 0
    )
      return { name, data }
  } catch {
    /* A source edit may be incomplete. */
  }
  return undefined
}
function Attachment({ value }: { value: string }): JSX.Element {
  const file = parseAttachment(value)
  return file ? (
    <a download={file.name} href={'data:application/octet-stream;base64,' + file.data}>
      Download {file.name}
    </a>
  ) : (
    <span>Invalid file attachment</span>
  )
}

const Equation = lazy(() => import('./mdx-equation'))
type Change = (value: string) => void

function Markdown({
  text,
  label,
  onChange
}: {
  text: string
  label: string
  onChange?: Change
}): JSX.Element {
  const [editing, setEditing] = useState(false)
  if (onChange && editing)
    return (
      <textarea
        rows={1}
        autoFocus
        aria-label={label}
        placeholder={label}
        value={text}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') e.currentTarget.blur()
        }}
      />
    )
  return (
    <div
      className="nv-text"
      role={onChange ? 'button' : undefined}
      aria-label={label}
      tabIndex={onChange ? 0 : undefined}
      onClick={
        onChange
          ? (e) => {
              e.preventDefault()
              setEditing(true)
            }
          : undefined
      }
      onKeyDown={
        onChange
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                setEditing(true)
              }
            }
          : undefined
      }
      dangerouslySetInnerHTML={{
        __html: markdownPreview(text).html || (onChange && label !== 'Tab content' ? label : '')
      }}
    />
  )
}

function Panels({
  language,
  value,
  onChange
}: {
  language: string
  value: string
  onChange?: Change
}): JSX.Element {
  const [selected, setSelected] = useState(0)
  const parts = readPanels(value)
  const current = Math.min(selected, parts.length - 1)
  function update(i: number, text: string): void {
    onChange?.(writePanels(parts.map((p, j) => (i === j ? text : p))))
  }
  if (language === 'nv-columns')
    return (
      <>
        <div className="nv-columns">
          {parts.map((column, i) => (
            <Markdown
              key={i}
              label={'Column ' + (i + 1)}
              text={column}
              onChange={onChange ? (text) => update(i, text) : undefined}
            />
          ))}
        </div>
        {onChange && (
          <div className="nv-tools">
            <button type="button" onClick={() => onChange(writePanels([...parts, '']))}>
              + Column
            </button>
            {parts.length > 1 && !parts.at(-1) && (
              <button type="button" onClick={() => onChange(writePanels(parts.slice(0, -1)))}>
                Remove empty column
              </button>
            )}
          </div>
        )}
      </>
    )
  const [label, ...lines] = parts[current].split('\n')
  const body = lines.join('\n')
  function addTab(title: string): void {
    onChange?.(writePanels([...parts, title + '\n']))
    setSelected(parts.length)
  }
  const changeBody = onChange ? (text: string) => update(current, label + '\n' + text) : undefined
  if (language === 'nv-tabs')
    return (
      <MdxTabs parts={parts} current={current} select={setSelected} onChange={onChange}>
        <Markdown key={current} label="Tab content" text={body} onChange={changeBody} />
      </MdxTabs>
    )
  const addCodeTab = (
    <DropdownMenu>
      <DropdownMenuTrigger type="button" aria-label="Add code tab" title="Choose language">
        <Plus size={16} aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        aria-label="Choose language"
        className="w-48"
        style={{ maxHeight: 'min(18rem, var(--available-height))' }}
      >
        {codeLanguages.map(({ id, name }) => (
          <DropdownMenuItem key={id} onClick={() => addTab(id)}>
            {name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
  return (
    <MdxTabs
      parts={parts}
      current={current}
      select={setSelected}
      onChange={onChange}
      label="Code tabs"
      addControl={addCodeTab}
    >
      <MdxCodeFrame
        key={current}
        language={label}
        value={body}
        onLanguageChange={onChange ? (next) => update(current, next + '\n' + body) : undefined}
      >
        {changeBody ? (
          <textarea
            aria-label="Snippet"
            rows={1}
            spellCheck={false}
            wrap="off"
            value={body}
            onChange={(e) => changeBody(e.target.value)}
          />
        ) : undefined}
      </MdxCodeFrame>
    </MdxTabs>
  )
}

export function MdxWidget({
  language,
  value,
  onChange,
  headings = []
}: {
  language: string
  value: string
  onChange?: Change
  headings?: { title: string; level: number; jump: () => void }[]
}): JSX.Element {
  const { notes, openNote } = useContext(VaultContext)
  const choose = useContext(InsertContext)
  const picker = slashCommands.find(
    (c) => 'language' in c && c.language === language && !('body' in c)
  )
  const edit =
    picker && onChange
      ? () =>
          choose(
            picker,
            (next) => {
              if (next !== undefined) onChange(next)
            },
            value
          )
      : undefined
  if (language === 'nv-date') return <DateStamp value={value} edit={edit} />
  const props = { language, value, onChange }
  if (language === 'nv-badge' || language === 'nv-highlight') return <LabelBlock {...props} />
  function render(): JSX.Element {
    switch (language) {
      case 'nv-terminal':
      case 'nv-filetree':
      case 'nv-diff':
        return <DeveloperBlock {...props} />
      case 'nv-steps':
      case 'nv-card':
      case 'nv-timeline':
        return <StructuredBlock {...props} />
      case 'nv-progress':
        return <ProgressBlock {...props} />
      case 'nv-gallery':
        return <Gallery value={value} onChange={onChange} />
      case 'nv-youtube':
        return <Video key={value} value={value} edit={edit} />
      case 'nv-toc': {
        const { title, levels } = readToc(value)
        const manual = tocEntries(value).filter((text) => text.trim())
        const visible = headings.filter((h) => levels.includes(h.level) && h.title.trim())
        return (
          <nav aria-label="Table of contents">
            <strong>{title.trim() || 'Table of contents'}</strong>
            {visible.length > 0 &&
              visible.map((heading, i) => (
                <button
                  type="button"
                  key={i}
                  style={{ paddingLeft: (heading.level - 1) * 12 }}
                  onClick={heading.jump}
                >
                  {heading.title}
                </button>
              ))}
            {manual.map((text, i) => (
              <div key={i}>{text}</div>
            ))}
            {!visible.length && !manual.length && (
              <p>
                {headings.length
                  ? 'No headings match the selected levels.'
                  : 'Add headings to populate this list.'}
              </p>
            )}
          </nav>
        )
      }
      case 'nv-file':
        return <Attachment value={value} />
      case 'nv-note':
      case 'nv-excalidraw': {
        const note = notes.find((item) => item.id === value.trim() && !item.trashed)
        const drawing = language === 'nv-excalidraw'
        if (!note || (drawing && !note.fileName?.toLowerCase().endsWith('.excalidraw')))
          return <span>{drawing ? 'Drawing' : 'Note'} unavailable</span>
        return (
          <button type="button" onClick={() => openNote(note)}>
            {drawing && <Drawing body={note.body} />}↗{' '}
            {note.title || note.fileName || 'Untitled note'}
          </button>
        )
      }
      case 'nv-bookmark': {
        const url = URL.parse(value.trim())
        if (!url || !/^https?:$/.test(url.protocol)) return <span>Invalid web address</span>
        return (
          <a href={url.href} target="_blank" rel="noopener noreferrer">
            <strong>{url.hostname}</strong>
            <br />
            {url.href}
          </a>
        )
      }
      case 'mermaid':
        return <Flowchart value={value} onChange={onChange} />
      case 'math':
        if (onChange)
          return (
            <Suspense fallback={<span>Loading equation…</span>}>
              <Equation value={value} onChange={onChange} />
            </Suspense>
          )
        return (
          <div
            className="overflow-x-auto"
            dangerouslySetInnerHTML={{
              __html: katex.renderToString(value, {
                throwOnError: false,
                displayMode: true,
                trust: false,
                maxSize: 20
              })
            }}
          />
        )
      case 'nv-toggle': {
        const [label, ...lines] = value.split('\n')
        return (
          <details>
            <summary>
              {onChange ? (
                <input
                  aria-label="Toggle title"
                  value={label}
                  placeholder="Details"
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onChange([e.target.value, ...lines].join('\n'))}
                />
              ) : (
                label || 'Details'
              )}
            </summary>
            <Markdown
              label="Toggle content"
              text={lines.join('\n')}
              onChange={onChange ? (text) => onChange(label + '\n' + text) : undefined}
            />
          </details>
        )
      }
      case 'nv-columns':
      case 'nv-tabs':
      case 'nv-codegroup':
        return <Panels language={language} value={value} onChange={onChange} />
      default:
        return <MdxCodeFrame language={language} value={value} />
    }
  }
  return (
    <div className="vault-mdx-widget">
      {render()}
      {picker && picker.id !== 'youtube' && onChange && (
        <div className="nv-tools">
          <button
            type="button"
            onClick={() =>
              choose(
                picker,
                (text) => {
                  if (text !== undefined) onChange(text)
                },
                picker.id === 'bookmark' ? value : ''
              )
            }
          >
            {picker.id === 'note'
              ? 'Change linked note'
              : picker.id === 'excalidraw'
                ? 'Change drawing'
                : picker.id === 'file'
                  ? 'Replace attachment'
                  : 'Edit bookmark'}
          </button>
        </div>
      )}
    </div>
  )
}
