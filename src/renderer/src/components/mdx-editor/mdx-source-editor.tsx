import { InsertContext, RecentContext } from './mdx-context'
import {
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type JSX,
  type KeyboardEvent
} from 'react'
import { MdxWidget } from './mdx-widget'
import { replaceWidget } from './widget-parts'
import { TocSettings } from './mdx-toc'
import { markdownBlocks } from './markdown-blocks'
import EditorMdx from '@/components/editor.mdx'
import {
  widgetTitle,
  slashGroups,
  getSlashQuery,
  insertSlashCommand,
  type SlashCommand,
  type SlashQuery
} from './slash-commands'
import { SlashMenu } from './slash-menu'

export interface MdxSourceProps {
  value: string
  readOnly?: boolean
  onChange: (value: string) => void
}

interface MenuState {
  query: SlashQuery
  activeIndex: number
  position: CSSProperties
}

function getMenuPosition(input: HTMLTextAreaElement, mirror: HTMLDivElement): CSSProperties | null {
  mirror.style.width = `${input.clientWidth}px`
  const marker = document.createElement('span')
  marker.textContent = '\u200b'
  mirror.replaceChildren(
    input.value.slice(0, input.selectionStart),
    marker,
    input.value.slice(input.selectionStart)
  )

  const origin = mirror.getBoundingClientRect()
  const caret = marker.getBoundingClientRect()
  const top = caret.top - origin.top - input.scrollTop
  const bottom = caret.bottom - origin.top - input.scrollTop
  if (bottom < 0 || top >= input.clientHeight) return null

  const gap = 6
  const width = Math.min(300, input.clientWidth - 2 * gap)
  const left = Math.max(
    gap,
    Math.min(caret.left - origin.left - input.scrollLeft, input.clientWidth - width - gap)
  )
  const spaceBelow = input.clientHeight - bottom - 2 * gap
  const spaceAbove = top - 2 * gap
  const placeBelow = spaceBelow >= Math.min(255, spaceAbove)

  return {
    left,
    width,
    maxHeight: Math.min(255, placeBelow ? spaceBelow : spaceAbove),
    ...(placeBelow ? { top: bottom + gap } : { bottom: input.clientHeight - top + gap })
  }
}

export function MdxSourceEditor({ value, readOnly, onChange }: MdxSourceProps): JSX.Element {
  const blocks = !readOnly && /nv-|mermaid|math/i.test(value) ? markdownBlocks(value) : []
  const [selection, setSelection] = useState<number | null>(null)
  const widgets = blocks.flatMap((block, index) => {
    const language = block.language?.toLowerCase()
    if (!language || language === 'nv-toc') return []
    const title = widgetTitle(language)
    return title ? [{ block, index, language, title }] : []
  })
  const selected = widgets.find((item) => item.index === selection)
  const tocs = blocks.filter((block) => block.language?.toLowerCase() === 'nv-toc')
  const menuId = useId()
  const input = useRef<HTMLTextAreaElement>(null)
  const mirror = useRef<HTMLDivElement>(null)
  const restoreCaret = useRef<number | null>(!readOnly && !value ? 0 : null)
  const dismissedSlash = useRef<number | null>(null)
  const [menu, setMenu] = useState<MenuState | null>(null)
  const chooseInsert = useContext(InsertContext)
  const recent = useContext(RecentContext)
  const groups = menu ? slashGroups(menu.query.text, recent) : []
  const commands = groups.flatMap((group) => group.commands)
  const activeCommand = menu && commands[menu.activeIndex]

  useLayoutEffect(() => {
    if (restoreCaret.current === null) return
    const caret = restoreCaret.current
    restoreCaret.current = null
    input.current?.focus({ preventScroll: true })
    input.current?.setSelectionRange(caret, caret)
  }, [value])

  function refreshMenu(editor: HTMLTextAreaElement): void {
    const query = getSlashQuery(editor.value, editor.selectionStart, editor.selectionEnd)
    if (query?.start !== dismissedSlash.current) dismissedSlash.current = null
    if (readOnly || !query || query.start === dismissedSlash.current || !mirror.current) {
      setMenu(null)
      return
    }

    const position = getMenuPosition(editor, mirror.current)
    setMenu((previous) =>
      position
        ? {
            query,
            position,
            activeIndex:
              previous?.query.start === query.start && previous.query.text === query.text
                ? previous.activeIndex
                : 0
          }
        : null
    )
  }

  function chooseCommand(command: SlashCommand): void {
    const editor = input.current
    if (!editor || readOnly) return
    const query = getSlashQuery(editor.value, editor.selectionStart, editor.selectionEnd)
    if (!query) return

    const source = editor.value
    setMenu(null)
    chooseInsert(command, (payload) => {
      const next = insertSlashCommand(source, query, command, payload)
      restoreCaret.current = next.caret
      onChange(next.value)
    })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (!menu || event.nativeEvent.isComposing) return

    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      dismissedSlash.current = menu.query.start
      setMenu(null)
      return
    }
    if (activeCommand && event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      chooseCommand(activeCommand)
      return
    }
    if (commands.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      setMenu({
        ...menu,
        activeIndex: (menu.activeIndex + direction + commands.length) % commands.length
      })
    }
  }

  return (
    <div className="vault-mdx-source-pane">
      {(tocs.length > 0 || widgets.length > 0) && (
        <div className="nv-source-settings">
          {widgets.length > 0 && (
            <div className="nv-source-controls">
              <select
                aria-label="Edit component"
                value={selected?.index ?? ''}
                onChange={(e) =>
                  setSelection(e.target.value === '' ? null : Number(e.target.value))
                }
              >
                <option value="">Edit component…</option>
                {widgets.map((item, i) => (
                  <option key={item.index} value={item.index}>
                    {i + 1}. {item.title}
                  </option>
                ))}
              </select>
              {selected && (
                <button type="button" onClick={() => setSelection(null)}>
                  Done
                </button>
              )}
            </div>
          )}
          {selected && (
            <MdxWidget
              key={selected.index}
              language={selected.language}
              value={value
                .slice(selected.block.contentStart, selected.block.contentEnd)
                .replace(/\r\n?/g, '\n')}
              onChange={(text) => onChange(replaceWidget(value, selected.block, text))}
            />
          )}
          {tocs.map((block, i) => (
            <TocSettings
              key={i}
              source={value}
              block={block}
              blocks={blocks}
              index={tocs.length > 1 ? i : undefined}
              onChange={onChange}
            />
          ))}
        </div>
      )}
      <div className="vault-mdx-source-editor" key="editor">
        <EditorMdx
          inputRef={input}
          value={value}
          readOnly={readOnly}
          menuId={menu ? menuId : undefined}
          activeOptionId={activeCommand ? `${menuId}-${activeCommand.id}` : undefined}
          onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) => {
            setSelection(null)
            onChange(event.currentTarget.value)
            if (!(event.nativeEvent as InputEvent).isComposing) refreshMenu(event.currentTarget)
          }}
          onCompositionEnd={(event: React.CompositionEvent<HTMLTextAreaElement>) =>
            refreshMenu(event.currentTarget)
          }
          onKeyDown={handleKeyDown}
          onBlur={() => setMenu(null)}
          onSelect={() => {
            if (menu && input.current) refreshMenu(input.current)
          }}
          onScroll={() => {
            if (menu && input.current) refreshMenu(input.current)
          }}
        />
        <div className="vault-mdx-caret-mirror" ref={mirror} aria-hidden="true" />
        {menu && (
          <SlashMenu
            id={menuId}
            groups={groups}
            activeId={activeCommand?.id}
            position={menu.position}
            onChoose={chooseCommand}
          />
        )}
      </div>
    </div>
  )
}
