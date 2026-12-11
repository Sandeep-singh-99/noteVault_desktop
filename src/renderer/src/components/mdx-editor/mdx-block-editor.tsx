import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent
} from 'react'
import { blockAtCaret, markdownBlocks, type MarkdownBlock } from './markdown-blocks'
import {
  filterSlashCommands,
  getSlashQuery,
  insertSlashCommand,
  type SlashCommand
} from './slash-commands'
import { SlashMenu } from './slash-menu'

interface MenuState {
  query: NonNullable<ReturnType<typeof getSlashQuery>>
  selected: number
  position: CSSProperties
}

const normalizeLines = (value: string): string => value.replace(/\r\n?/g, '\n')

function sourceOffset(text: string, caret: number): number {
  let offset = 0
  for (let position = 0; position < caret; position++) {
    offset += text.startsWith('\r\n', offset) ? 2 : 1
  }
  return offset
}

export function MdxBlockEditor({
  value,
  readOnly,
  onChange
}: {
  value: string
  readOnly?: boolean
  onChange: (value: string) => void
}): JSX.Element {
  const id = useId()
  const scrollArea = useRef<HTMLDivElement>(null)
  const fields = useRef(new Map<number, HTMLTextAreaElement>())
  const pendingCaret = useRef<number | null>(null)
  const activeBlock = useRef<MarkdownBlock | null>(null)
  const dismissed = useRef<number | null>(null)
  const [menu, setMenu] = useState<MenuState | null>(null)
  const blocks = markdownBlocks(value)
  const commands = menu ? filterSlashCommands(menu.query.text) : []
  const activeCommand = menu && commands[menu.selected]
  const lineEnding = /\r\n|\n|\r/.exec(value)?.[0] ?? '\n'

  useLayoutEffect(() => {
    const caret = pendingCaret.current
    if (caret === null) return
    pendingCaret.current = null
    const block = blockAtCaret(blocks, caret)
    if (!block) return
    const field = fields.current.get(block.start)
    if (!field) return
    const local = normalizeLines(
      value.slice(
        block.contentStart,
        Math.max(block.contentStart, Math.min(block.contentEnd, caret))
      )
    ).length
    field.focus()
    field.setSelectionRange(local, local)
  }, [blocks, value])

  function commit(next: string, caret: number): void {
    pendingCaret.current = next === value ? null : caret
    onChange(next)
  }

  function refreshMenu(field: HTMLTextAreaElement, block: MarkdownBlock, source: string): void {
    const after = source.slice(block.contentStart)
    const query =
      block.kind === 'text'
        ? getSlashQuery(
            source,
            block.contentStart + sourceOffset(after, field.selectionStart),
            block.contentStart + sourceOffset(after, field.selectionEnd)
          )
        : null
    if (query?.start !== dismissed.current) dismissed.current = null
    const area = scrollArea.current
    if (!query || query.start === dismissed.current || readOnly || !area) {
      setMenu(null)
      return
    }

    const bounds = area.getBoundingClientRect()
    const row = field.getBoundingClientRect()
    const gap = 4
    const spaceBelow = bounds.bottom - row.bottom - gap
    const spaceAbove = row.top - bounds.top - gap
    const below = spaceBelow >= Math.min(245, spaceAbove)
    const position = {
      left: Math.max(4, row.left - bounds.left),
      top: (below ? row.bottom + gap : row.top - gap) - bounds.top + area.scrollTop,
      transform: below ? undefined : 'translateY(-100%)',
      width: Math.min(300, bounds.width - 8),
      maxHeight: Math.max(48, Math.min(245, below ? spaceBelow : spaceAbove))
    }
    setMenu((previous) => ({
      query,
      position,
      selected: previous?.query.text === query.text ? previous.selected : 0
    }))
  }

  function choose(command: SlashCommand): void {
    if (!menu || readOnly) return
    const next = insertSlashCommand(value, menu.query, command)
    setMenu(null)
    commit(next.value, next.caret)
  }

  function replaceBody(field: HTMLTextAreaElement, block: MarkdownBlock, composing: boolean): void {
    let body = field.value.replace(/\n/g, lineEnding)
    if (block.kind === 'code' && block.needsBreak && body) body += lineEnding
    const next = value.slice(0, block.contentStart) + body + value.slice(block.contentEnd)
    const caret = block.contentStart + sourceOffset(body, field.selectionStart)
    if (composing) onChange(next)
    else {
      commit(next, caret)
      refreshMenu(field, block, next)
    }
  }

  function handleKey(
    event: KeyboardEvent<HTMLTextAreaElement>,
    block: MarkdownBlock,
    index: number
  ): void {
    if (readOnly || event.nativeEvent.isComposing) return
    const field = event.currentTarget
    if (menu && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      dismissed.current = menu.query.start
      setMenu(null)
      return
    }
    if (menu && activeCommand && event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      choose(activeCommand)
      return
    }
    if (menu && commands.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setMenu({
        ...menu,
        selected: (menu.selected + direction + commands.length) % commands.length
      })
      return
    }

    const raw = value.slice(block.contentStart, block.contentEnd)
    const start = block.contentStart + sourceOffset(raw, field.selectionStart)
    const end = block.contentStart + sourceOffset(raw, field.selectionEnd)
    if (event.key === 'Enter') {
      setMenu(null)
      if (block.kind === 'code') {
        if (event.ctrlKey || event.metaKey) {
          event.preventDefault()
          const next = blocks[index + 1]
          if (next) fields.current.get(next.start)?.focus()
          else commit(value + lineEnding, value.length + lineEnding.length)
        }
        return
      }
      event.preventDefault()
      const isList = block.kind === 'bullet' || block.kind === 'number'
      if (isList && !raw.trim()) {
        commit(value.slice(0, block.start) + value.slice(block.end), block.start)
        return
      }
      const prefix =
        block.kind === 'bullet'
          ? '- '
          : block.kind === 'number'
            ? `${(block.ordinal ?? 1) + 1}. `
            : ''
      const inserted = lineEnding + prefix
      commit(value.slice(0, start) + inserted + value.slice(end), start + inserted.length)
      return
    }

    if (
      event.key === 'Backspace' &&
      start === end &&
      start === block.contentStart &&
      block.kind !== 'code'
    ) {
      if (block.contentStart > block.start) {
        event.preventDefault()
        commit(value.slice(0, block.start) + value.slice(block.contentStart), block.start)
      } else {
        const previous = blocks[index - 1]
        if (previous && previous.kind !== 'code') {
          event.preventDefault()
          commit(value.slice(0, previous.end) + value.slice(block.start), previous.end)
        }
      }
      return
    }

    if (start !== end) return
    const up = event.key === 'ArrowUp' && field.selectionStart === 0
    const down = event.key === 'ArrowDown' && field.selectionEnd === field.value.length
    if (!up && !down) return
    const neighbor = blocks[index + (up ? -1 : 1)]
    const target = neighbor && fields.current.get(neighbor.start)
    if (target) {
      event.preventDefault()
      target.focus()
      const caret = up ? target.value.length : 0
      target.setSelectionRange(caret, caret)
    } else if (down && block.kind === 'code') {
      event.preventDefault()
      commit(value + lineEnding, value.length + lineEnding.length)
    }
  }

  return (
    <div className="vault-mdx-block-editor" ref={scrollArea} role="group" aria-label="Note body">
      {blocks.map((block, index) => {
        const active = !!menu && menu.query.start >= block.start && menu.query.end <= block.end
        const label =
          block.kind === 'heading'
            ? `Heading ${block.level}`
            : block.kind === 'code'
              ? 'Code block'
              : block.kind === 'text'
                ? 'Paragraph'
                : 'List item'
        return (
          <div
            key={index}
            className="vault-mdx-block"
            data-kind={block.kind}
            data-level={block.level}
          >
            {block.kind === 'bullet' && <span aria-hidden="true">•</span>}
            {block.kind === 'number' && <span aria-hidden="true">{block.ordinal}.</span>}
            {block.kind === 'code' && block.language && (
              <span className="vault-mdx-block-language">{block.language}</span>
            )}
            <textarea
              ref={(field) => {
                if (field) fields.current.set(block.start, field)
                else fields.current.delete(block.start)
              }}
              rows={1}
              readOnly={readOnly}
              aria-label={label}
              aria-autocomplete={block.kind === 'text' && !readOnly ? 'list' : undefined}
              aria-controls={active ? id : undefined}
              aria-activedescendant={
                active && activeCommand ? `${id}-${activeCommand.id}` : undefined
              }
              placeholder={
                block.kind === 'heading'
                  ? label
                  : block.kind === 'code'
                    ? 'Write code…'
                    : index === 0
                      ? 'Write something or type / for blocks…'
                      : undefined
              }
              spellCheck={block.kind !== 'code'}
              value={normalizeLines(value.slice(block.contentStart, block.contentEnd))}
              onFocus={() => {
                activeBlock.current = block
              }}
              onBlur={() => {
                activeBlock.current = null
                setMenu(null)
              }}
              onSelect={(event) => {
                if (menu && activeBlock.current) refreshMenu(event.currentTarget, block, value)
              }}
              onKeyDown={(event) => handleKey(event, block, index)}
              onChange={(event) =>
                replaceBody(
                  event.currentTarget,
                  block,
                  (event.nativeEvent as InputEvent).isComposing
                )
              }
              onCompositionEnd={(event) => refreshMenu(event.currentTarget, block, value)}
            />
          </div>
        )
      })}
      {menu && (
        <SlashMenu
          id={id}
          commands={commands}
          activeIndex={menu.selected}
          position={menu.position}
          onChoose={choose}
        />
      )}
    </div>
  )
}
