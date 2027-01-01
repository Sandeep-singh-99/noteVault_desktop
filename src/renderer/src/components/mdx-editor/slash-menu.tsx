import { useEffect, useRef, type CSSProperties, type JSX } from 'react'
import {
  Smile,
  ListChecks,
  PanelTop,
  Tag,
  ChartNoAxesColumn,
  Milestone,
  SquareTerminal,
  FolderTree,
  GitCompare,
  CirclePlay,
  Images,
  ChevronRight,
  ListTree,
  Workflow,
  Sigma,
  PanelsTopLeft,
  FileText,
  PencilRuler,
  Paperclip,
  CalendarClock,
  Bookmark,
  Braces,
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
import type { SlashCommand, SlashGroup } from './slash-commands'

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
  callout: Info,
  toggle: ChevronRight,
  toc: ListTree,
  mermaid: Workflow,
  math: Sigma,
  tabs: PanelsTopLeft,
  note: FileText,
  excalidraw: PencilRuler,
  file: Paperclip,
  date: CalendarClock,
  bookmark: Bookmark,
  codegroup: Braces,
  emoji: Smile,
  steps: ListChecks,
  card: PanelTop,
  badge: Tag,
  progress: ChartNoAxesColumn,
  timeline: Milestone,
  terminal: SquareTerminal,
  filetree: FolderTree,
  diff: GitCompare,
  youtube: CirclePlay,
  gallery: Images
}

export function SlashMenu({
  id,
  groups,
  activeId,
  position,
  onChoose
}: {
  id: string
  groups: SlashGroup[]
  activeId?: string
  position: CSSProperties
  onChoose: (command: SlashCommand) => void
}): JSX.Element {
  const list = useRef<HTMLDivElement>(null)

  const firstGroup = groups[0]?.label
  useEffect(() => {
    const item = list.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (!item) return
    if (item.previousElementSibling?.classList.contains('vault-slash-label'))
      item.previousElementSibling?.scrollIntoView({ block: 'nearest' })
    item.scrollIntoView({ block: 'nearest' })
  }, [activeId, firstGroup])

  return (
    <div className="vault-slash-menu" style={position}>
      <div id={id} role="listbox" aria-label="Insert Markdown block" ref={list}>
        {groups.map(({ label, commands }) => (
          <div role="group" key={label} aria-label={label}>
            <div className="vault-slash-label" aria-hidden="true">
              {label}
            </div>
            {commands.map((command) => {
              const Icon = icons[command.id]
              return (
                <button
                  key={command.id}
                  id={`${id}-${command.id}`}
                  type="button"
                  role="option"
                  aria-selected={command.id === activeId}
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onChoose(command)}
                >
                  <Icon size={17} aria-hidden="true" />
                  <span>{command.title}</span>
                  <kbd aria-hidden="true">
                    {command.id === 'emoji' ? '/emoji or :' : command.prefix.trim()}
                  </kbd>
                </button>
              )
            })}
          </div>
        ))}
      </div>
      {groups.length === 0 && <p role="status">No matching commands</p>}
    </div>
  )
}
