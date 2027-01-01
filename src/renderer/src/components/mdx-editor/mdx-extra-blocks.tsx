import { useState, type JSX } from 'react'
import {
  Check,
  Copy,
  File,
  Folder,
  GitCompare,
  FolderTree,
  SquareTerminal,
  Plus,
  X,
  ArrowUp,
  ArrowDown,
  CalendarClock
} from 'lucide-react'
import { readPanels, writePanels } from './widget-parts'
import { progressValue, treeLines } from './mdx-block-data'
import { tokenizeTerminalLine } from './mdx-terminal-data'

interface Props {
  language: string
  value: string
  onChange?: (value: string) => void
}

const colors = ['blue', 'green', 'yellow', 'red', 'purple']
export function LabelBlock({ language, value, onChange }: Props): JSX.Element {
  const [first, ...rest] = value.split('\n')
  const color = colors.includes(first) ? first : 'blue'
  const text = colors.includes(first) ? rest.join('\n') : value
  const badge = language === 'nv-badge'
  const label = badge ? 'Badge' : 'Highlight'
  return (
    <div className="nv-label-block" data-color={color}>
      {onChange ? (
        <>
          <input
            aria-label={label + ' text'}
            className={badge ? 'nv-badge' : 'nv-mark'}
            value={text}
            placeholder={label}
            onChange={(e) => onChange(color + '\n' + e.target.value)}
          />
          <div role="group" aria-label={label + ' color'}>
            {colors.map((tone) => (
              <button
                key={tone}
                data-color={tone}
                type="button"
                title={tone}
                aria-label={tone}
                aria-pressed={color === tone}
                onClick={() => onChange(tone + '\n' + text)}
              >
                {color === tone && <Check size={13} />}
              </button>
            ))}
          </div>
        </>
      ) : badge ? (
        <span className="nv-badge">{text}</span>
      ) : (
        <mark className="nv-mark">{text}</mark>
      )}
    </div>
  )
}

export function ProgressBlock({ value, onChange }: Props): JSX.Element {
  const [number, ...lines] = value.split('\n')
  const percent = progressValue(number)
  const label = lines.join('\n')
  return (
    <div className="nv-progress">
      <div>
        {onChange ? (
          <input
            aria-label="Progress label"
            value={label}
            placeholder="Progress"
            onChange={(e) => onChange(number + '\n' + e.target.value)}
          />
        ) : (
          <strong>{label || 'Progress'}</strong>
        )}
        <span>{percent}%</span>
      </div>
      {onChange ? (
        <input
          type="range"
          aria-label="Progress percentage"
          min="0"
          max="100"
          value={percent}
          onChange={(e) => onChange(e.target.value + '\n' + label)}
        />
      ) : (
        <progress aria-label={label || 'Progress'} max={100} value={percent} />
      )}
    </div>
  )
}

export function StructuredBlock({ language, value, onChange }: Props): JSX.Element {
  const timeline = language === 'nv-timeline'
  const card = language === 'nv-card'
  const parts = card ? [value] : readPanels(value)
  const noun = card ? 'Card' : timeline ? 'Event' : 'Step'
  function save(next: string[]): void {
    onChange?.(card ? next[0] : writePanels(next))
  }
  function move(i: number, to: number): void {
    const next = [...parts]
    next.splice(to, 0, ...next.splice(i, 1))
    save(next)
  }
  function addEntry(): void {
    save([...parts, timeline ? 'New date\nNew event\n' : 'New step\n'])
  }
  return (
    <section className="nv-structure" data-kind={language}>
      {timeline && (
        <header className="nv-timeline-header">
          <span className="nv-timeline-header-title">
            <CalendarClock size={15} aria-hidden="true" />
            <strong>Timeline</strong>
            <span className="nv-timeline-count">
              {parts.length} {parts.length === 1 ? 'event' : 'events'}
            </span>
          </span>
          {onChange && (
            <button type="button" className="nv-timeline-add" onClick={addEntry}>
              <Plus size={13} aria-hidden="true" />
              Add event
            </button>
          )}
        </header>
      )}
      <div className={timeline ? 'nv-timeline-list' : undefined}>
        {parts.map((part, i) => {
          const lines = part.split('\n')
          const date = timeline ? (lines.shift() ?? '') : ''
          const title = lines.shift() ?? ''
          const body = lines.join('\n')
          function update(heading: string, description: string, when = date): void {
            const next = [...parts]
            next[i] = (timeline ? when + '\n' : '') + heading + '\n' + description
            save(next)
          }
          return (
            <div className="nv-entry" key={i}>
              {!card && (
                <span className="nv-node" aria-hidden="true">
                  {!timeline && i + 1}
                </span>
              )}
              <div className="nv-entry-copy">
                {timeline &&
                  (onChange ? (
                    <input
                      className="nv-when"
                      aria-label={'Event date ' + (i + 1)}
                      placeholder="Date or milestone"
                      value={date}
                      onChange={(e) => update(title, body, e.target.value)}
                    />
                  ) : (
                    date.trim() && <span className="nv-when">{date}</span>
                  ))}
                {onChange ? (
                  <>
                    <input
                      className="nv-heading"
                      aria-label={noun + ' title ' + (i + 1)}
                      placeholder={noun + ' title'}
                      value={title}
                      onChange={(e) => update(e.target.value, body)}
                    />
                    <textarea
                      rows={1}
                      aria-label={noun + ' description ' + (i + 1)}
                      placeholder="Description"
                      value={body}
                      onChange={(e) => update(title, e.target.value)}
                    />
                  </>
                ) : (
                  <>
                    <strong>{title}</strong>
                    {body.trim() && <div className="nv-description">{body}</div>}
                  </>
                )}
              </div>
              {onChange && !card && parts.length > 1 && (
                <div className="nv-entry-tools">
                  <button
                    type="button"
                    disabled={!i}
                    aria-label={'Move ' + noun + ' ' + (i + 1) + ' up'}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp size={14} />
                  </button>
                  <button
                    type="button"
                    disabled={i === parts.length - 1}
                    aria-label={'Move ' + noun + ' ' + (i + 1) + ' down'}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label={'Remove ' + noun + ' ' + (i + 1)}
                    onClick={() => save(parts.filter((_, j) => j !== i))}
                  >
                    <X size={14} />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
      {onChange && !card && !timeline && (
        <div className="nv-tools">
          <button type="button" onClick={addEntry}>
            <Plus size={14} />
            Add {noun.toLowerCase()}
          </button>
        </div>
      )}
    </section>
  )
}

export function DeveloperBlock({ language, value, onChange }: Props): JSX.Element {
  const [editing, setEditing] = useState(false)
  const [copy, setCopy] = useState('')
  const tree = language === 'nv-filetree'
  const diff = language === 'nv-diff'
  const title = tree ? 'File tree' : diff ? 'Diff' : 'Terminal'
  const Icon = tree ? FolderTree : diff ? GitCompare : SquareTerminal
  async function copyText(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value)
      setCopy('Copied')
    } catch {
      setCopy('Copy failed')
    }
  }
  return (
    <section className="nv-dev">
      <header>
        <Icon size={16} />
        <strong>{title}</strong>
        {onChange && (
          <button
            type="button"
            onClick={() => {
              setEditing(!editing)
              setCopy('')
            }}
          >
            {editing ? 'Done' : 'Edit'}
          </button>
        )}
        <button type="button" onClick={copyText}>
          <Copy size={13} />
          {copy || 'Copy'}
        </button>
      </header>
      {editing && onChange ? (
        <>
          <textarea
            autoFocus
            rows={3}
            spellCheck={false}
            aria-label={title + ' content'}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditing(false)
              if (e.key === 'Tab' && !e.shiftKey && tree) {
                e.preventDefault()
                const input = e.currentTarget
                const offset = input.selectionStart
                onChange(value.slice(0, offset) + '  ' + value.slice(input.selectionEnd))
                requestAnimationFrame(() => input.setSelectionRange(offset + 2, offset + 2))
              }
            }}
          />
          <small>
            {tree
              ? 'Indent two spaces per level. End folder names with /.'
              : diff
                ? 'Start added lines with + and removed lines with -.'
                : 'Commands are displayed only.'}
          </small>
        </>
      ) : (
        <div
          className="nv-dev-body"
          onDoubleClick={() => {
            if (onChange) setEditing(true)
          }}
        >
          {tree
            ? treeLines(value).map(({ depth, name, folder }, i) => (
                <div key={i} className="nv-tree-line" style={{ paddingLeft: 12 + depth * 18 }}>
                  {folder ? <Folder size={15} /> : <File size={14} />} {name}
                </div>
              ))
            : value.split('\n').map((line, i) => (
                <div
                  key={i}
                  className="nv-command"
                  data-diff={
                    diff
                      ? line.startsWith('+')
                        ? 'add'
                        : line.startsWith('-')
                          ? 'remove'
                          : undefined
                      : undefined
                  }
                >
                  <span aria-hidden="true">{diff ? i + 1 : '$'}</span>
                  {diff
                    ? line || ' '
                    : tokenizeTerminalLine(line).map((token, t) =>
                        token.kind === 'text' ? (
                          token.text
                        ) : (
                          <span key={t} className="nv-tok" data-kind={token.kind}>
                            {token.text}
                          </span>
                        )
                      )}
                </div>
              ))}
        </div>
      )}
    </section>
  )
}
