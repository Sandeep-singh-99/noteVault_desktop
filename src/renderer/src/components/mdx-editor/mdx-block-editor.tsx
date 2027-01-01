import { replaceWidget } from './widget-parts'
import { TocSettings } from './mdx-toc'
import { MdxWidget } from './mdx-widget'
import { InsertContext, RecentContext } from './mdx-context'
import {
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent,
  type RefCallback
} from 'react'
import { Code, Plus, Trash2 } from 'lucide-react'
import {
  completeHtmlTag,
  filterHtmlTags,
  findAutoCloseTag,
  getHtmlTagQuery,
  VOID_HTML_TAGS
} from './html-tags'
import { focusEditorField, isSourceField, readEditorField, type EditorField } from './inline-field'
import { InlineToolbar } from './inline-toolbar'
import { blockAtCaret, markdownBlocks, type MarkdownBlock } from './markdown-blocks'
import { formatInline, inlineHtml, type InlineFormat } from './markdown-inline'
import { writeMarkdownCallout, writeMarkdownImage } from './markdown-media'
import { writeMarkdownTable } from './markdown-table'
import { MdxCallout } from './mdx-callout'
import { codePlaceholder, MdxCodeFrame } from './mdx-code-frame'
import { MdxImage } from './mdx-image'
import { MdxTable } from './mdx-table'
import {
  widgetTitle,
  slashGroups,
  getSlashQuery,
  insertSlashCommand,
  type SlashCommand
} from './slash-commands'
import { SlashMenu } from './slash-menu'
import { allEmojis, emojiGroups, filterEmojis, getEmojiQuery } from './emoji-shortcodes'

interface MenuState {
  query: NonNullable<ReturnType<typeof getSlashQuery>>
  selected: number
  position: CSSProperties
}

interface HtmlMenuState {
  blockStart: number
  start: number
  end: number
  query: string
  selected: number
  position: CSSProperties
}

interface EmojiMenuState {
  start: number
  end: number
  query: string
  selected: number
  position: CSSProperties
}

interface FormattingSelection {
  blockStart: number
  start: number
  end: number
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

function renderBlocks(
  blocks: MarkdownBlock[],
  render: (block: MarkdownBlock, index: number) => JSX.Element
): JSX.Element[] {
  const nodes: JSX.Element[] = []
  for (let i = 0; i < blocks.length; i++) {
    if (!blocks[i].imageRow) {
      nodes.push(render(blocks[i], i))
      continue
    }
    const start = i
    const row = [render(blocks[i], i)]
    while (blocks[i + 1]?.imageRow) {
      i++
      row.push(render(blocks[i], i))
    }
    nodes.push(<div key={start} className="vault-mdx-image-row">{row}</div>)
  }
  return nodes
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
  const fields = useRef(new Map<number, EditorField | HTMLInputElement>())
  const pendingCaret = useRef<number | null>(!readOnly && !value ? 0 : null)
  const pendingSlash = useRef(false)
  const activeBlock = useRef<MarkdownBlock | null>(null)
  const dismissed = useRef<number | null>(null)
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [htmlMenu, setHtmlMenu] = useState<HtmlMenuState | null>(null)
  const [emojiMenu, setEmojiMenu] = useState<EmojiMenuState | null>(null)
  const [emojiTab, setEmojiTab] = useState<string>(emojiGroups[0][0])
  const [formatting, setFormatting] = useState<FormattingSelection | null>(null)
  const blocks = markdownBlocks(value)
  const chooseInsert = useContext(InsertContext)
  const recent = useContext(RecentContext)
  const groups = menu ? slashGroups(menu.query.text, recent) : []
  const commands = groups.flatMap((group) => group.commands)
  const activeCommand = menu && commands[menu.selected]
  const htmlSuggestions = htmlMenu ? filterHtmlTags(htmlMenu.query) : []
  const activeHtmlTag = htmlMenu ? htmlSuggestions[htmlMenu.selected] : undefined
  const emojiSuggestions = emojiMenu
    ? emojiMenu.query
      ? filterEmojis(emojiMenu.query, 24)
      : allEmojis.filter((entry) => entry.group === emojiTab)
    : []
  const activeEmoji = emojiMenu ? emojiSuggestions[emojiMenu.selected] : undefined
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
    if (field instanceof HTMLInputElement) {
      field.focus()
      field.select()
    } else {
      focusEditorField(field as EditorField, local)
      if (pendingSlash.current) {
        pendingSlash.current = false
        refreshMenu(field as EditorField, block, value)
      }
    }
  }, [blocks, value])

  function commit(next: string, caret: number): void {
    pendingCaret.current = next === value ? null : caret
    onChange(next)
  }

  function refreshMenu(field: EditorField, block: MarkdownBlock, source: string): void {
    const after = source.slice(block.contentStart)
    const selection = readEditorField(field)
    const query =
      block.kind === 'text'
        ? getSlashQuery(
            source,
            block.contentStart + sourceOffset(after, selection.start),
            block.contentStart + sourceOffset(after, selection.end)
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

  function refreshHtmlMenu(field: EditorField, block: MarkdownBlock, source: string): void {
    const area = scrollArea.current
    if (readOnly || !area || (block.kind !== 'text' && block.kind !== 'code')) {
      setHtmlMenu(null)
      return
    }
    const selection = readEditorField(field)
    if (selection.start !== selection.end) {
      setHtmlMenu(null)
      return
    }
    const caret =
      block.contentStart + sourceOffset(source.slice(block.contentStart), selection.start)
    const query = getHtmlTagQuery(source.slice(block.contentStart, caret))
    if (!query || filterHtmlTags(query.query).length === 0) {
      setHtmlMenu(null)
      return
    }
    const bounds = area.getBoundingClientRect()
    const anchor = selection.rect ?? field.getBoundingClientRect()
    const gap = 4
    const spaceBelow = bounds.bottom - anchor.bottom - gap
    const spaceAbove = anchor.top - bounds.top - gap
    const below = spaceBelow >= Math.min(220, spaceAbove)
    setHtmlMenu((previous) => ({
      blockStart: block.start,
      start: block.contentStart + query.start,
      end: block.contentStart + query.end,
      query: query.query,
      selected: previous?.query === query.query ? previous.selected : 0,
      position: {
        left: Math.max(4, Math.min(anchor.left - bounds.left, area.clientWidth - 270)),
        top: (below ? anchor.bottom + gap : anchor.top - gap) - bounds.top + area.scrollTop,
        transform: below ? undefined : 'translateY(-100%)',
        width: Math.min(260, bounds.width - 8),
        maxHeight: Math.max(48, Math.min(220, below ? spaceBelow : spaceAbove))
      }
    }))
  }

  function refreshEmojiMenu(field: EditorField, block: MarkdownBlock, source: string): void {
    const area = scrollArea.current
    if (readOnly || !area || block.kind !== 'text') {
      setEmojiMenu(null)
      return
    }
    const selection = readEditorField(field)
    if (selection.start !== selection.end) {
      setEmojiMenu(null)
      return
    }
    const caret =
      block.contentStart + sourceOffset(source.slice(block.contentStart), selection.start)
    const query = getEmojiQuery(source.slice(block.contentStart, caret))
    if (!query || (query.query && filterEmojis(query.query, 24).length === 0)) {
      setEmojiMenu(null)
      return
    }
    const bounds = area.getBoundingClientRect()
    const anchor = selection.rect ?? field.getBoundingClientRect()
    const gap = 4
    const spaceBelow = bounds.bottom - anchor.bottom - gap
    const spaceAbove = anchor.top - bounds.top - gap
    const below = spaceBelow >= Math.min(240, spaceAbove)
    setEmojiMenu((previous) => ({
      start: block.contentStart + query.start,
      end: caret,
      query: query.query,
      selected: previous?.query === query.query ? previous.selected : 0,
      position: {
        left: Math.max(4, Math.min(anchor.left - bounds.left, area.clientWidth - 320)),
        top: (below ? anchor.bottom + gap : anchor.top - gap) - bounds.top + area.scrollTop,
        transform: below ? undefined : 'translateY(-100%)',
        width: Math.min(312, bounds.width - 8),
        maxHeight: Math.max(160, Math.min(300, below ? spaceBelow : spaceAbove))
      }
    }))
  }

  function chooseEmoji(icon: string): void {
    if (!emojiMenu || readOnly) return
    const next = value.slice(0, emojiMenu.start) + icon + value.slice(emojiMenu.end)
    const caret = emojiMenu.start + icon.length
    setEmojiMenu(null)
    commit(next, caret)
  }

  function chooseHtmlTag(tag: string): void {
    if (!htmlMenu || readOnly) return
    const { text, caretOffset } = completeHtmlTag(tag)
    const next = value.slice(0, htmlMenu.start) + text + value.slice(htmlMenu.end)
    const caret = htmlMenu.start + caretOffset
    setHtmlMenu(null)
    commit(next, caret)
  }

  function choose(command: SlashCommand): void {
    if (!menu || readOnly) return
    const query = menu.query
    setMenu(null)
    setHtmlMenu(null)
    setEmojiMenu(null)
    chooseInsert(command, (payload) => {
      const next = insertSlashCommand(value, query, command, payload)
      commit(next.value, next.caret)
    })
  }

  function showFormatting(field: EditorField, block: MarkdownBlock): void {
    if (readOnly || isSourceField(field)) return
    const { start, end, rect } = readEditorField(field)
    const area = scrollArea.current
    if (start === end || !rect || !area) {
      setFormatting(null)
      return
    }
    const bounds = area.getBoundingClientRect()
    setMenu(null)
    const above = rect.top - bounds.top > 46
    setFormatting({
      blockStart: block.start,
      start,
      end,
      position: {
        left: Math.max(4, Math.min(rect.left - bounds.left, area.clientWidth - 260)),
        top: (above ? rect.top - 6 : rect.bottom + 6) - bounds.top + area.scrollTop,
        transform: above ? 'translateY(-100%)' : undefined,
        maxWidth: area.clientWidth - 8
      }
    })
  }

  function applyFormat(format: InlineFormat, url?: string): boolean {
    if (!formatting) return false
    const block = blocks.find(({ start }) => start === formatting.blockStart)
    if (!block) return false
    const raw = value.slice(block.contentStart, block.contentEnd)
    const next = formatInline(raw, formatting.start, formatting.end, format, url)
    if (!next) return false
    setFormatting(null)
    commit(
      value.slice(0, block.contentStart) + next.value + value.slice(block.contentEnd),
      block.contentStart + next.caret
    )
    return true
  }

  function replaceBody(field: EditorField, block: MarkdownBlock, composing: boolean): void {
    setFormatting(null)
    const selection = readEditorField(field)
    let body = selection.text.replace(/\n/g, lineEnding)
    if (block.kind === 'code' && block.needsBreak && body) body += lineEnding
    const next = value.slice(0, block.contentStart) + body + value.slice(block.contentEnd)
    const caret = block.contentStart + sourceOffset(body, selection.start)
    if (composing) onChange(next)
    else {
      commit(next, caret)
      refreshMenu(field, block, next)
      refreshHtmlMenu(field, block, next)
      refreshEmojiMenu(field, block, next)
    }
  }

  function handleKey(event: KeyboardEvent<EditorField>, block: MarkdownBlock, index: number): void {
    if (readOnly || event.nativeEvent.isComposing) return
    const field = event.currentTarget
    if (formatting && event.altKey && event.key === 'F10') {
      event.preventDefault()
      scrollArea.current?.querySelector<HTMLElement>('.vault-inline-toolbar button')?.focus()
      return
    }
    if (formatting && event.key === 'Escape') {
      event.preventDefault()
      setFormatting(null)
      return
    }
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
    if (htmlMenu && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setHtmlMenu(null)
      return
    }
    if (
      htmlMenu &&
      activeHtmlTag &&
      (event.key === 'Enter' || event.key === 'Tab') &&
      !event.shiftKey
    ) {
      event.preventDefault()
      chooseHtmlTag(activeHtmlTag)
      return
    }
    if (
      htmlMenu &&
      htmlSuggestions.length &&
      (event.key === 'ArrowDown' || event.key === 'ArrowUp')
    ) {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setHtmlMenu({
        ...htmlMenu,
        selected: (htmlMenu.selected + direction + htmlSuggestions.length) % htmlSuggestions.length
      })
      return
    }
    if (emojiMenu && event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setEmojiMenu(null)
      return
    }
    if (
      emojiMenu &&
      activeEmoji &&
      (event.key === 'Enter' || event.key === 'Tab') &&
      !event.shiftKey
    ) {
      event.preventDefault()
      chooseEmoji(activeEmoji.icon)
      return
    }
    if (
      emojiMenu &&
      emojiSuggestions.length &&
      (event.key === 'ArrowDown' || event.key === 'ArrowUp')
    ) {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setEmojiMenu({
        ...emojiMenu,
        selected: (emojiMenu.selected + direction + emojiSuggestions.length) % emojiSuggestions.length
      })
      return
    }

    const raw = value.slice(block.contentStart, block.contentEnd)
    const selection = readEditorField(field)
    const start = block.contentStart + sourceOffset(raw, selection.start)
    const end = block.contentStart + sourceOffset(raw, selection.end)

    if (
      event.key === '>' &&
      !event.ctrlKey &&
      !event.metaKey &&
      start === end &&
      (block.kind === 'text' || block.kind === 'code')
    ) {
      const closing = findAutoCloseTag(value.slice(block.contentStart, start))
      if (closing) {
        event.preventDefault()
        setHtmlMenu(null)
        commit(value.slice(0, start) + '>' + closing + value.slice(end), start + 1)
        return
      }
    }

    if ((event.ctrlKey || event.metaKey) && !event.altKey && !isSourceField(field)) {
      const key = event.key.toLowerCase()
      const shortcutFormat: InlineFormat | undefined =
        key === 'b' ? 'bold' : key === 'i' ? 'italic' : key === 'e' ? 'code' : undefined
      if (shortcutFormat && selection.start !== selection.end) {
        event.preventDefault()
        const formatted = formatInline(raw, selection.start, selection.end, shortcutFormat)
        if (formatted) {
          setFormatting(null)
          commit(
            value.slice(0, block.contentStart) + formatted.value + value.slice(block.contentEnd),
            block.contentStart + formatted.caret
          )
        }
        return
      }
    }
    if (event.key === 'Enter') {
      setMenu(null)
      setFormatting(null)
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
      const isList =
        block.kind === 'bullet' ||
        block.kind === 'number' ||
        block.kind === 'quote' ||
        block.kind === 'checklist'
      if (isList && !raw.trim()) {
        commit(value.slice(0, block.start) + value.slice(block.end), block.start)
        return
      }
      const prefix =
        block.kind === 'bullet'
          ? '- '
          : block.kind === 'checklist'
            ? '- [ ] '
            : block.kind === 'quote'
              ? '> '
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
      block.kind === 'code' &&
      !raw
    ) {
      event.preventDefault()
      removeBlock(block)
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
        if (previous?.kind === 'divider') {
          event.preventDefault()
          commit(value.slice(0, previous.start) + value.slice(block.start), previous.start)
        } else if (previous && !['code', 'table', 'callout', 'image'].includes(previous.kind)) {
          event.preventDefault()
          commit(value.slice(0, previous.end) + value.slice(block.start), previous.end)
        }
      }
      return
    }

    if (start !== end) return
    const up = event.key === 'ArrowUp' && selection.start === 0
    const down = event.key === 'ArrowDown' && selection.end === selection.text.length
    if (!up && !down) return
    const neighbor = blocks[index + (up ? -1 : 1)]
    const target = neighbor && fields.current.get(neighbor.start)
    if (target) {
      event.preventDefault()
      if (neighbor.kind === 'table') target.focus()
      else
        focusEditorField(
          target as EditorField,
          up ? neighbor.contentEnd - neighbor.contentStart : 0
        )
    } else if (down && block.kind === 'code') {
      event.preventDefault()
      commit(value + lineEnding, value.length + lineEnding.length)
    }
  }

  function removeBlock(block: MarkdownBlock): void {
    if (readOnly) return
    setMenu(null)
    setFormatting(null)
    const before = value.slice(0, block.start)
    const after = value.slice(block.end)
    const next =
      before.endsWith(lineEnding) && after.startsWith(lineEnding)
        ? before + after.slice(lineEnding.length)
        : !before
          ? after.replace(/^(?:\r\n|\n|\r)+/, '')
          : before + after
    commit(next, Math.min(block.start, next.length))
  }

  function insertBlockBelow(block: MarkdownBlock): void {
    if (readOnly) return
    const raw = value.slice(block.contentStart, block.contentEnd)
    pendingSlash.current = true
    if (block.kind === 'text' && !raw.trim()) {
      commit(
        value.slice(0, block.contentStart) + '/' + value.slice(block.contentEnd),
        block.contentStart + 1
      )
      return
    }
    const inserted = lineEnding + '/'
    commit(
      value.slice(0, block.end) + inserted + value.slice(block.end),
      block.end + inserted.length
    )
  }

  return (
    <div
      className="vault-mdx-block-editor"
      ref={scrollArea}
      role="group"
      aria-label="Note body"
      onClick={(event) => {
        if (event.target !== event.currentTarget || readOnly) return
        const last = blocks[blocks.length - 1]
        if (last && last.kind === 'text') {
          const field = fields.current.get(last.start)
          if (field && !(field instanceof HTMLInputElement)) {
            focusEditorField(field, last.contentEnd - last.contentStart)
            return
          }
        }
        commit(value + lineEnding, value.length + lineEnding.length)
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFormatting(null)
      }}
    >
      {renderBlocks(blocks, (block, index) => {
        const active = !!menu && menu.query.start >= block.start && menu.query.end <= block.end
        const label =
          block.kind === 'heading'
            ? `Heading ${block.level}`
            : block.kind === 'code'
              ? 'Code block'
              : block.kind === 'text'
                ? 'Paragraph'
                : 'List item'
        const registerField: RefCallback<EditorField | HTMLInputElement> = (field) => {
          if (field) fields.current.set(block.start, field)
          else fields.current.delete(block.start)
        }
        const wrapBlock = (node: JSX.Element): JSX.Element => (
          <div
            key={index}
            className="vault-mdx-block"
            data-kind={block.kind}
            data-level={block.level}
            data-checked={block.checked || undefined}
          >
            {!readOnly && (
              <div className="vault-block-controls">
                <button
                  type="button"
                  className="vault-block-gutter-btn"
                  aria-label="Add block below"
                  title="Add block below"
                  onClick={() => insertBlockBelow(block)}
                >
                  <Plus size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="vault-block-gutter-btn vault-block-remove"
                  aria-label="Remove block"
                  title="Remove block"
                  onClick={() => removeBlock(block)}
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </div>
            )}
            {node}
          </div>
        )
        if (block.kind === 'divider') return wrapBlock(<hr className="vault-mdx-divider" />)
        if (block.image)
          return wrapBlock(
            <MdxImage
              image={block.image}
              centered={block.centeredImage}
              readOnly={readOnly}
              inputRef={registerField}
              onChange={(image) =>
                onChange(
                  value.slice(0, block.start) + writeMarkdownImage(image) + value.slice(block.end)
                )
              }
            />
          )
        if (block.callout)
          return wrapBlock(
            <MdxCallout
              callout={block.callout}
              readOnly={readOnly}
              inputRef={registerField}
              onChange={(callout) =>
                onChange(
                  value.slice(0, block.start) +
                    writeMarkdownCallout(callout, lineEnding) +
                    value.slice(block.end)
                )
              }
              onExit={() => {
                const next = blocks[index + 1]
                if (next) fields.current.get(next.start)?.focus()
                else commit(value + lineEnding, value.length + lineEnding.length)
              }}
            />
          )
        if (block.table)
          return wrapBlock(
            <MdxTable
              table={block.table}
              readOnly={readOnly}
              firstCell={registerField}
              onChange={(table) =>
                onChange(
                  value.slice(0, block.start) +
                    writeMarkdownTable(table, lineEnding) +
                    value.slice(block.end)
                )
              }
            />
          )
        const raw = normalizeLines(value.slice(block.contentStart, block.contentEnd))
        const language = block.language?.toLowerCase()
        if (language && widgetTitle(language)) {
          return wrapBlock(
            <>
              {language === 'nv-toc' && !readOnly && (
                <TocSettings source={value} blocks={blocks} block={block} onChange={onChange} />
              )}
              <MdxWidget
                key={language}
                language={language}
                value={raw}
                onChange={
                  readOnly ? undefined : (body) => onChange(replaceWidget(value, block, body))
                }
                headings={
                  language === 'nv-toc'
                    ? blocks
                        .filter((b) => b.kind === 'heading')
                        .map((b) => ({
                          level: b.level ?? 1,
                          title: value.slice(b.contentStart, b.contentEnd),
                          jump: () => {
                            const target = fields.current.get(b.start)
                            target?.focus()
                            target?.scrollIntoView({ block: 'start' })
                          }
                        }))
                    : undefined
                }
              />
            </>
          )
        }
        const placeholder =
          block.kind === 'heading'
            ? label
            : block.kind === 'code'
              ? codePlaceholder
              : index === 0
                ? "Write something or type '/' for commands…"
                : "Type '/' for commands…"
        const fieldProps = {
          'aria-label': label,
          'aria-autocomplete': block.kind === 'text' && !readOnly ? ('list' as const) : undefined,
          'aria-controls': active ? id : undefined,
          'aria-activedescendant':
            active && activeCommand ? `${id}-${activeCommand.id}` : undefined,
          onFocus: () => {
            activeBlock.current = block
          },
          onBlur: () => {
            activeBlock.current = null
            setMenu(null)
            setHtmlMenu(null)
            setEmojiMenu(null)
          },
          onSelect: (event: React.SyntheticEvent<EditorField>) => {
            if (menu && activeBlock.current) refreshMenu(event.currentTarget, block, value)
            if (htmlMenu && activeBlock.current) refreshHtmlMenu(event.currentTarget, block, value)
            if (emojiMenu && activeBlock.current) refreshEmojiMenu(event.currentTarget, block, value)
            showFormatting(event.currentTarget, block)
          },
          onKeyDown: (event: KeyboardEvent<EditorField>) => handleKey(event, block, index),
          onCompositionEnd: (event: React.CompositionEvent<EditorField>) => {
            refreshMenu(event.currentTarget, block, value)
            refreshHtmlMenu(event.currentTarget, block, value)
            refreshEmojiMenu(event.currentTarget, block, value)
          }
        }
        const content =
          block.kind === 'code' || raw.includes('\n') ? (
            <textarea
              {...fieldProps}
              ref={registerField}
              rows={1}
              readOnly={readOnly}
              placeholder={placeholder}
              wrap={block.kind === 'code' ? 'off' : undefined}
              spellCheck={block.kind !== 'code'}
              value={raw}
              onChange={(event) =>
                replaceBody(
                  event.currentTarget,
                  block,
                  (event.nativeEvent as InputEvent).isComposing
                )
              }
            />
          ) : (
            <div
              {...fieldProps}
              ref={registerField}
              className="vault-mdx-inline-field"
              role="textbox"
              aria-readonly={readOnly || undefined}
              contentEditable={!readOnly}
              suppressContentEditableWarning
              data-placeholder={placeholder}
              dangerouslySetInnerHTML={{ __html: inlineHtml(raw) }}
              onInput={(event) => {
                if (!(event.nativeEvent as InputEvent).isComposing)
                  replaceBody(event.currentTarget, block, false)
              }}
              onCompositionEnd={(event) => replaceBody(event.currentTarget, block, false)}
              onMouseUp={(event) => showFormatting(event.currentTarget, block)}
              onKeyUp={(event) => {
                if (event.shiftKey) showFormatting(event.currentTarget, block)
              }}
              onDrop={(event) => event.preventDefault()}
              onPaste={(event) => {
                if (readOnly) return
                event.preventDefault()
                const selection = readEditorField(event.currentTarget)
                const start = block.contentStart + selection.start
                const end = block.contentStart + selection.end
                const pasted = normalizeLines(event.clipboardData.getData('text/plain')).replace(
                  /\n/g,
                  lineEnding
                )
                setFormatting(null)
                setMenu(null)
                commit(value.slice(0, start) + pasted + value.slice(end), start + pasted.length)
              }}
            />
          )
        return wrapBlock(
          <>
            {block.kind === 'bullet' && <span aria-hidden="true">•</span>}
            {block.kind === 'number' && <span aria-hidden="true">{block.ordinal}.</span>}
            {block.checkOffset !== undefined && (
              <input
                type="checkbox"
                aria-label={raw ? `Complete task: ${raw}` : 'Complete task'}
                checked={block.checked}
                disabled={readOnly}
                onChange={(event) => {
                  const offset = block.checkOffset ?? block.start
                  onChange(
                    value.slice(0, offset) +
                      (event.target.checked ? 'x' : ' ') +
                      value.slice(offset + 1)
                  )
                }}
              />
            )}
            {block.kind === 'code' ? (
              <MdxCodeFrame
                value={raw}
                language={block.language}
                readOnly={readOnly}
                onLanguageChange={(language) => {
                  const offset = block.languageOffset ?? block.start + 3
                  onChange(
                    value.slice(0, offset) +
                      language +
                      value.slice(offset + (block.language?.length ?? 0))
                  )
                }}
              >
                {content}
              </MdxCodeFrame>
            ) : (
              content
            )}
          </>
        )
      })}
      {menu && (
        <SlashMenu
          id={id}
          groups={groups}
          activeId={activeCommand?.id}
          position={menu.position}
          onChoose={choose}
        />
      )}
      {htmlMenu && !menu && (
        <div className="vault-slash-menu" style={htmlMenu.position}>
          <div id={`${id}-html`} role="listbox" aria-label="HTML tag suggestions">
            {htmlSuggestions.map((tag, index) => (
              <button
                key={tag}
                id={`${id}-html-${tag}`}
                type="button"
                role="option"
                aria-selected={index === htmlMenu.selected}
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseHtmlTag(tag)}
              >
                <Code size={15} aria-hidden="true" />
                <span>{`<${tag}>`}</span>
                <kbd aria-hidden="true">{VOID_HTML_TAGS.has(tag) ? `<${tag} />` : `</${tag}>`}</kbd>
              </button>
            ))}
          </div>
        </div>
      )}
      {emojiMenu && !menu && !htmlMenu && (
        <div className="vault-emoji-menu" style={emojiMenu.position}>
          {emojiMenu.query ? (
            <div className="vault-emoji-search-bar">
              <span className="vault-emoji-search-label">Matching “{emojiMenu.query}”</span>
              <span className="vault-emoji-search-count">
                {emojiSuggestions.length} {emojiSuggestions.length === 1 ? 'result' : 'results'}
              </span>
            </div>
          ) : (
            <div className="vault-emoji-tabs" role="tablist" aria-label="Emoji categories">
              {emojiGroups.map(([name]) => (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  aria-selected={emojiTab === name}
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setEmojiTab(name)
                    setEmojiMenu((prev) => (prev ? { ...prev, selected: 0 } : null))
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          <div id={`${id}-emoji`} className="vault-emoji-grid" role="listbox" aria-label="Pick an emoji">
            {emojiSuggestions.map((entry, index) => (
              <button
                key={`${entry.group}-${entry.name}-${entry.icon}`}
                type="button"
                role="option"
                title={entry.name}
                aria-label={entry.name}
                aria-selected={index === emojiMenu.selected}
                tabIndex={-1}
                onMouseEnter={() =>
                  setEmojiMenu((prev) => (prev ? { ...prev, selected: index } : null))
                }
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => chooseEmoji(entry.icon)}
              >
                {entry.icon}
              </button>
            ))}
          </div>
          <div className="vault-emoji-footer">
            <span className="vault-emoji-preview">
              {activeEmoji ? `${activeEmoji.icon} ${activeEmoji.name}` : 'Pick an emoji'}
            </span>
            <span className="vault-emoji-hints">↵ insert · esc</span>
          </div>
        </div>
      )}
      {formatting && (
        <InlineToolbar
          position={formatting.position}
          onApply={applyFormat}
          onClose={() => {
            setFormatting(null)
            const field = fields.current.get(formatting.blockStart)
            if (field) focusEditorField(field as EditorField, formatting.end)
          }}
        />
      )}
    </div>
  )
}
