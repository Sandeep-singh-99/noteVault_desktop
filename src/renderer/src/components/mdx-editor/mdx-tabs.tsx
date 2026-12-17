import { useId, useLayoutEffect, useRef, useState, type JSX, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Ellipsis, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { writePanels } from './widget-parts'

export function MdxTabs({
  parts,
  current,
  select,
  onChange,
  label = 'Content tabs',
  addControl,
  children
}: {
  parts: string[]
  current: number
  select: (index: number) => void
  onChange?: (value: string) => void
  label?: string
  addControl?: ReactNode
  children: ReactNode
}): JSX.Element {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const [original, setOriginal] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const names = parts.map((part) => part.split('\n', 1)[0])
  const title = names[current] || 'Tab ' + (current + 1)
  const renaming = onChange && original !== null
  useLayoutEffect(() => {
    const active = list.current?.children[current]
    if (active instanceof HTMLInputElement) {
      active.focus()
      active.select()
    }
    if (active && list.current) {
      const bounds = list.current.getBoundingClientRect()
      const tab = active.getBoundingClientRect()
      if (tab.right > bounds.right) list.current.scrollLeft += tab.right - bounds.right
      else if (tab.left < bounds.left) list.current.scrollLeft -= bounds.left - tab.left
    }
  }, [current, renaming])
  function rename(next: string): void {
    const copy = [...parts]
    copy[current] = next + parts[current].slice(names[current].length)
    onChange?.(writePanels(copy))
  }
  function move(offset: number): void {
    const next = current + offset
    if (next < 0 || next >= parts.length) return
    const copy = [...parts]
    copy.splice(next, 0, ...copy.splice(current, 1))
    onChange?.(writePanels(copy))
    select(next)
  }
  function remove(): void {
    if (parts.length < 2) return
    onChange?.(writePanels(parts.filter((_, i) => i !== current)))
    select(Math.min(current, parts.length - 2))
    setDeleting(false)
  }
  return (
    <div className="nv-tabset">
      <div className="nv-tab-bar">
        <div role="tablist" aria-label={label} ref={list}>
          {names.map((name, i) => {
            const label = name || 'Tab ' + (i + 1)
            return renaming && current === i ? (
              <input
                key={i}
                aria-label="Tab title"
                value={name}
                placeholder={label}
                onChange={(e) => rename(e.target.value)}
                onBlur={() => setOriginal(null)}
                onKeyDown={(e) => {
                  if ((e.key !== 'Enter' && e.key !== 'Escape') || e.nativeEvent.isComposing) return
                  e.preventDefault()
                  e.stopPropagation()
                  if (e.key === 'Escape') rename(original)
                  setOriginal(null)
                  requestAnimationFrame(() =>
                    list.current?.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus()
                  )
                }}
              />
            ) : (
              <button
                type="button"
                role="tab"
                id={id + '-' + i}
                aria-selected={i === current}
                aria-controls={id + '-body'}
                tabIndex={i === current ? 0 : -1}
                key={i}
                title={onChange ? label + ' · Double-click to rename' : label}
                onClick={() => select(i)}
                onDoubleClick={() => {
                  if (onChange) setOriginal(name)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'F2' && onChange) {
                    e.preventDefault()
                    setOriginal(name)
                    return
                  }
                  const next =
                    e.key === 'ArrowLeft'
                      ? (i + parts.length - 1) % parts.length
                      : e.key === 'ArrowRight'
                        ? (i + 1) % parts.length
                        : e.key === 'Home'
                          ? 0
                          : e.key === 'End'
                            ? parts.length - 1
                            : null
                  if (next === null) return
                  e.preventDefault()
                  select(next)
                  const target = list.current?.children[next]
                  if (target instanceof HTMLElement) target.focus()
                }}
              >
                {label}
              </button>
            )
          })}
        </div>
        {onChange && (
          <div className="nv-tab-actions">
            {addControl ?? (
              <button
                type="button"
                title="Add tab"
                aria-label="Add tab"
                onClick={() => {
                  let number = parts.length + 1
                  while (names.includes('Tab ' + number)) number++
                  const name = 'Tab ' + number
                  onChange(writePanels([...parts, name + '\n']))
                  select(parts.length)
                  setOriginal(name)
                }}
              >
                <Plus size={16} />
              </button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger type="button" aria-label="Tab options" title="Tab options">
                <Ellipsis size={16} />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-44"
                finalFocus={() => list.current?.querySelector('input') ?? undefined}
              >
                <DropdownMenuItem onClick={() => setOriginal(names[current])}>
                  <Pencil />
                  Rename tab
                </DropdownMenuItem>
                <DropdownMenuItem disabled={current === 0} onClick={() => move(-1)}>
                  <ArrowLeft />
                  Move left
                </DropdownMenuItem>
                <DropdownMenuItem disabled={current === parts.length - 1} onClick={() => move(1)}>
                  <ArrowRight />
                  Move right
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  disabled={parts.length === 1}
                  onClick={() => setDeleting(true)}
                >
                  <Trash2 />
                  Delete tab
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>
      <div
        role="tabpanel"
        id={id + '-body'}
        aria-labelledby={renaming ? undefined : id + '-' + current}
        aria-label={renaming ? title : undefined}
      >
        {children}
      </div>
      {deleting && onChange && (
        <Dialog open onOpenChange={setDeleting}>
          <DialogContent>
            <DialogTitle>Delete tab?</DialogTitle>
            <DialogDescription>
              “{title}” and its contents will be removed from this note.
            </DialogDescription>
            <div className="flex justify-end gap-2">
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button variant="destructive" onClick={remove}>
                Delete tab
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
