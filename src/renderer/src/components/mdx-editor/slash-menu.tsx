import { useEffect, useRef, type CSSProperties, type JSX } from 'react'
import {
  Code,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Info,
  List,
  ListOrdered,
  Minus,
  Quote,
  SquareCheck,
  Table2
} from 'lucide-react'
import type { SlashCommand } from './slash-commands'

const icons = {
  'heading-1': Heading1,
  'heading-2': Heading2,
  'heading-3': Heading3,
  'bullet-list': List,
  'number-list': ListOrdered,
  'code-block': Code,
  table: Table2,
  quote: Quote,
  divider: Minus,
  image: ImageIcon,
  checklist: SquareCheck,
  callout: Info
}

export function SlashMenu({
  id,
  commands,
  activeIndex,
  position,
  onChoose
}: {
  id: string
  commands: readonly SlashCommand[]
  activeIndex: number
  position: CSSProperties
  onChoose: (command: SlashCommand) => void
}): JSX.Element {
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    list.current?.children.item(activeIndex)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, commands])

  return (
    <div className="vault-slash-menu" style={position}>
      <div id={id} role="listbox" aria-label="Insert Markdown block" ref={list}>
        {commands.map((command, index) => {
          const Icon = icons[command.id]
          return (
            <button
              key={command.id}
              id={`${id}-${command.id}`}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onChoose(command)}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{command.title}</span>
              <kbd aria-hidden="true">{command.prefix.trim()}</kbd>
            </button>
          )
        })}
      </div>
      {commands.length === 0 && <p role="status">No matching commands</p>}
    </div>
  )
}
