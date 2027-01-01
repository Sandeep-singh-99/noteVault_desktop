import { useState, type ReactNode, type JSX } from 'react'
import { EmojiPicker, VideoPicker } from './mdx-media-blocks'
import { DatePicker } from './mdx-date'
import { ExcalidrawPicker } from './mdx-excalidraw'
import { NoteLinkPicker } from './mdx-note-link'
import { FileAttachmentPicker } from './mdx-attachment'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import {
  VaultContext,
  InsertContext,
  RecentContext,
  type Insert,
  type VaultLinks
} from './mdx-context'
import { recentCommands, type SlashCommand } from './slash-commands'

const recentKey = 'notevault.mdx.recentCommands'
function loadRecent(): SlashCommand['id'][] {
  try {
    return recentCommands(JSON.parse(localStorage.getItem(recentKey) ?? '[]'))
  } catch {
    return []
  }
}

export function MdxInsert({
  notes,
  openNote,
  children,
  value
}: VaultLinks & { children: ReactNode; value: string }): JSX.Element {
  const [request, setRequest] = useState<{
    command: SlashCommand
    insert: Insert
    source: string
  }>()
  const [text, setText] = useState('')
  const [recent, setRecent] = useState(loadRecent)
  function choose(command: SlashCommand, apply: Insert, initial = ''): void {
    const insert: Insert = (payload) => {
      apply(payload)
      const next = recentCommands([command.id, ...recent])
      setRecent(next)
      try {
        localStorage.setItem(recentKey, JSON.stringify(next))
      } catch {
        // Keep the in-memory list when storage is unavailable.
      }
    }
    if (command.id !== 'emoji' && (!('language' in command) || 'body' in command)) return insert()
    setText(initial)
    setRequest({ command, insert, source: value })
  }
  function finish(payload: string): void {
    request?.insert(payload)
    setText('')
    setRequest(undefined)
  }
  const id = request?.command.id
  return (
    <VaultContext.Provider value={{ notes, openNote }}>
      <InsertContext.Provider value={choose}>
        <RecentContext.Provider value={recent}>{children}</RecentContext.Provider>
        {request && request.source === value && (
          <Dialog
            open
            onOpenChange={(open) => {
              if (!open) setRequest(undefined)
            }}
          >
            <DialogContent
              className={
                id === 'excalidraw'
                  ? 'sm:max-w-xl'
                  : id === 'note' || id === 'file'
                    ? 'sm:max-w-lg'
                    : undefined
              }
            >
              <DialogHeader
                className={
                  id === 'excalidraw' || id === 'note' || id === 'file' ? 'gap-1 pr-6' : undefined
                }
              >
                <DialogTitle>
                  {id === 'excalidraw'
                    ? 'Embed Excalidraw drawing'
                    : id === 'note'
                      ? 'Link to note'
                      : id === 'file'
                        ? 'Attach file'
                        : request.command.title}
                </DialogTitle>
                {id === 'excalidraw' && (
                  <DialogDescription>
                    Choose a drawing from your vault to preview inline in this note.
                  </DialogDescription>
                )}
                {id === 'note' && (
                  <DialogDescription>
                    Choose a note or document from your vault to link inside this note.
                  </DialogDescription>
                )}
                {id === 'file' && (
                  <DialogDescription>
                    Embed a downloadable copy of a file directly inside this note.
                  </DialogDescription>
                )}
              </DialogHeader>
              {id === 'emoji' ? (
                <EmojiPicker finish={finish} />
              ) : id === 'youtube' ? (
                <VideoPicker initial={text} finish={finish} />
              ) : id === 'date' ? (
                <DatePicker initial={text} finish={finish} />
              ) : id === 'excalidraw' ? (
                <ExcalidrawPicker
                  notes={notes}
                  selectedId={text.trim() || undefined}
                  finish={finish}
                />
              ) : id === 'note' ? (
                <NoteLinkPicker
                  notes={notes}
                  selectedId={text.trim() || undefined}
                  finish={finish}
                />
              ) : (
                <FileAttachmentPicker finish={finish} />
              )}
            </DialogContent>
          </Dialog>
        )}
      </InsertContext.Provider>
    </VaultContext.Provider>
  )
}
