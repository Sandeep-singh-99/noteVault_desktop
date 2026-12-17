import { useState, type JSX } from 'react'
import { ListTree } from 'lucide-react'
import type { MarkdownBlock } from './markdown-blocks'
import {
  tocEntries,
  editTocEntry,
  headingLevels,
  readToc,
  updateToc,
  replaceWidget
} from './widget-parts'

export function TocSettings({
  source,
  blocks,
  block,
  onChange,
  index
}: {
  source: string
  blocks: MarkdownBlock[]
  block: MarkdownBlock
  onChange: (source: string) => void
  index?: number
}): JSX.Element {
  const [name, setName] = useState('')
  const body = source.slice(block.contentStart, block.contentEnd).replace(/\r\n?/g, '\n')
  const { title, levels } = readToc(body)
  function change(key: 'title' | 'levels', setting: string): void {
    onChange(replaceWidget(source, block, updateToc(body, key, setting)))
  }
  const manual = tocEntries(body)
  function changeEntry(i: number, text: string | null): void {
    onChange(replaceWidget(source, block, editTocEntry(body, i, text)))
  }
  const entries = blocks.filter((b) => b.kind === 'heading' && levels.includes(b.level ?? 1))
  return (
    <details className="nv-toc-settings">
      <summary>
        <ListTree size={15} aria-hidden="true" />
        Edit table of contents{index !== undefined ? ' ' + (index + 1) : ''}
      </summary>
      <label>
        Title
        <input
          value={title}
          placeholder="Table of contents"
          onChange={(event) => change('title', event.target.value)}
        />
      </label>
      <fieldset>
        <legend>Heading levels</legend>
        {headingLevels.map((level) => (
          <button
            key={level}
            type="button"
            aria-pressed={levels.includes(level)}
            disabled={levels.length === 1 && levels.includes(level)}
            onClick={() =>
              change(
                'levels',
                headingLevels
                  .filter((n) => (n === level ? !levels.includes(n) : levels.includes(n)))
                  .join(', ')
              )
            }
          >
            H{level}
          </button>
        ))}
      </fieldset>
      {entries.length > 0 && (
        <p>These headings are linked to the note. Renaming one updates the note.</p>
      )}
      <div className="nv-toc-entries">
        {entries.map((heading, i) => (
          <label key={i}>
            H{heading.level}
            <input
              aria-label={'Heading ' + (i + 1) + ' text'}
              value={source.slice(heading.contentStart, heading.contentEnd)}
              onChange={(e) =>
                onChange(
                  source.slice(0, heading.contentStart) +
                    e.target.value +
                    source.slice(heading.contentEnd)
                )
              }
            />
          </label>
        ))}
      </div>
      <p>Headings added here appear only in this table of contents.</p>
      <div className="nv-toc-entries">
        {manual.map((text, i) => (
          <div className="nv-toc-row" key={i}>
            <input
              aria-label={'Contents entry ' + (i + 1)}
              value={text}
              onChange={(e) => changeEntry(i, e.target.value)}
            />
            <button
              type="button"
              aria-label={'Remove contents entry ' + (i + 1)}
              onClick={() => changeEntry(i, null)}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          changeEntry(manual.length, name.trim())
          setName('')
        }}
      >
        <input
          aria-label="New heading"
          placeholder="New contents heading"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button type="submit" disabled={!name.trim()}>
          Add heading
        </button>
      </form>
    </details>
  )
}
