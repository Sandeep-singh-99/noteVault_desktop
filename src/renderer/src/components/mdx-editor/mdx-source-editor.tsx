import {
  EditorState,
  EditorView,
  minimalSetup,
  placeholder,
  Transaction
} from '@uiw/react-codemirror'
import { InsertContext, RecentContext } from './mdx-context'
import {
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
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

function getMenuPosition(view: EditorView): CSSProperties | null {
  const input = view.dom
  const origin = input.getBoundingClientRect()
  const caret = view.coordsAtPos(view.state.selection.main.head)
  if (!caret) return null
  const top = caret.top - origin.top
  const bottom = caret.bottom - origin.top
  if (bottom < 0 || top >= input.clientHeight) return null

  const gap = 6
  const width = Math.min(300, input.clientWidth - 2 * gap)
  const left = Math.max(gap, Math.min(caret.left - origin.left, input.clientWidth - width - gap))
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
  const blocks = useMemo(
    () =>
      !readOnly && /^ {0,3}(?:`{3,}|~{3,})[ \t]*(?:nv-|mermaid|math)/im.test(value)
        ? markdownBlocks(value)
        : [],
    [value, readOnly]
  )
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
  const input = useRef<HTMLDivElement>(null)
  const editor = useRef<EditorView | null>(null)
  const source = useRef(value)
  const change = useRef(onChange)
  const dismissedSlash = useRef<number | null>(null)
  const [menu, setMenu] = useState<MenuState | null>(null)
  const chooseInsert = useContext(InsertContext)
  const recent = useContext(RecentContext)
  const groups = menu ? slashGroups(menu.query.text, recent) : []
  const commands = groups.flatMap((group) => group.commands)
  const activeCommand = menu && commands[menu.activeIndex]

  function refreshMenu(view: EditorView): void {
    const { doc, selection } = view.state
    const { from, to } = selection.main
    const line = doc.lineAt(from)
    const query =
      from === to && from - line.from <= 68 && doc.sliceString(line.from, from).includes('/')
        ? getSlashQuery(doc.toString(), from, to)
        : null
    if (query?.start !== dismissedSlash.current) dismissedSlash.current = null
    if (!query || query.start === dismissedSlash.current || view.state.readOnly) {
      setMenu(null)
      return
    }
    view.requestMeasure({
      key: view,
      read: getMenuPosition,
      write(position) {
        if (
          editor.current !== view ||
          !view.hasFocus ||
          view.state.doc !== doc ||
          view.state.selection !== selection
        )
          return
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
    })
  }

  useLayoutEffect(() => {
    change.current = onChange
  })

  useLayoutEffect(() => {
    const view = new EditorView({
      parent: input.current!,
      doc: source.current,
      extensions: [
        minimalSetup({ drawSelection: false, highlightSpecialChars: false }),
        EditorState.tabSize.of(2),
        EditorState.readOnly.of(!!readOnly),
        EditorView.editable.of(!readOnly),
        EditorView.contentAttributes.of({
          'aria-label': 'Note body',
          'aria-autocomplete': readOnly ? 'none' : 'list',
          spellcheck: 'false'
        }),
        EditorView.lineWrapping,
        placeholder('Write in Markdown or type / to insert a block…'),
        EditorView.domEventHandlers({
          blur: () => setMenu(null),
          scroll: () => setMenu(null),
          compositionend: (_, view) => refreshMenu(view)
        }),
        EditorView.updateListener.of((update) => {
          if (readOnly || update.transactions.some((tr) => tr.annotation(Transaction.remote)))
            return
          if (update.docChanged) {
            setSelection(null)
            source.current = update.state.doc.toString()
            change.current(source.current)
          }
          if (!update.view.composing && (update.docChanged || update.selectionSet)) {
            refreshMenu(update.view)
          }
        })
      ]
    })
    editor.current = view
    if (!readOnly && !view.state.doc.length) view.focus()
    return () => {
      editor.current = null
      view.destroy()
    }
  }, [readOnly])

  useLayoutEffect(() => {
    const view = editor.current
    if (!view) return
    // Widget and TOC controls can update the source outside CodeMirror.
    const doc = view.state.doc
    if (source.current !== value) {
      source.current = value
      view.dispatch({
        changes: { from: 0, to: doc.length, insert: value },
        annotations: Transaction.remote.of(true)
      })
      setMenu(null)
    }
  }, [value])

  useLayoutEffect(() => {
    const content = editor.current?.contentDOM
    if (!content) return
    if (menu) content.setAttribute('aria-controls', menuId)
    else content.removeAttribute('aria-controls')
    if (activeCommand)
      content.setAttribute('aria-activedescendant', menuId + '-' + activeCommand.id)
    else content.removeAttribute('aria-activedescendant')
  }, [menu, menuId, activeCommand])

  function chooseCommand(command: SlashCommand): void {
    const view = editor.current
    if (!view || readOnly || !menu) return
    const { doc, selection } = view.state
    const { from, to } = selection.main
    const text = doc.toString()
    const query = getSlashQuery(text, from, to)
    setMenu(null)
    if (!query) return
    chooseInsert(command, (payload) => {
      if (editor.current !== view || view.state.doc !== doc) return
      const next = insertSlashCommand(text, query, command, payload)
      view.dispatch({
        changes: { from: 0, to: doc.length, insert: next.value },
        selection: { anchor: next.caret },
        scrollIntoView: true
      })
      view.focus()
    })
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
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
      event.stopPropagation()
      chooseCommand(activeCommand)
      return
    }
    if (commands.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      event.stopPropagation()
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
      <div className="vault-mdx-source-editor" key="editor" onKeyDownCapture={handleKeyDown}>
        <EditorMdx inputRef={input} />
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
