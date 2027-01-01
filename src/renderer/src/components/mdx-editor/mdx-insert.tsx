import { useState, type ReactNode, type JSX } from 'react'
import { EmojiPicker, VideoPicker } from './mdx-media-blocks'
import { DatePicker } from './mdx-date'
import { ExcalidrawPicker } from './mdx-excalidraw'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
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
  const [error, setError] = useState('')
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
    setError('')
    setRequest({ command, insert, source: value })
  }
  function finish(payload: string): void {
    request?.insert(payload)
    setText('')
    setRequest(undefined)
  }
  const id = request?.command.id
  const matches =
    id === 'note'
      ? notes.filter(
          (note) =>
            !note.trashed &&
            (note.title + ' ' + (note.fileName ?? '')).toLowerCase().includes(text.toLowerCase())
        )
      : []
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
            <DialogContent className={id === 'excalidraw' ? 'sm:max-w-xl' : undefined}>
              <DialogHeader className={id === 'excalidraw' ? 'gap-1 pr-6' : undefined}>
                <DialogTitle>
                  {id === 'excalidraw' ? 'Embed Excalidraw drawing' : request.command.title}
                </DialogTitle>
                {id === 'excalidraw' && (
                  <DialogDescription>
                    Choose a drawing from your vault to preview inline in this note.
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
                <ExcalidrawPicker notes={notes} selectedId={text.trim() || undefined} finish={finish} />
              ) : id === 'file' ? (
                <>
                  <label>
                    Embed a copy (up to 5 MB)
                    <input
                      className="block w-full py-2"
                      type="file"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (!file) return
                        if (file.size > 5 * 1024 * 1024) {
                          setError('Choose a file up to 5 MB.')
                          return
                        }
                        const reader = new FileReader()
                        reader.onload = () => {
                          if (!input.isConnected) return
                          setText(
                            JSON.stringify({
                              name: file.name,
                              data: String(reader.result).split(',')[1]
                            })
                          )
                        }
                        const input = event.currentTarget
                        reader.onerror = () => {
                          if (input.isConnected) {
                            input.disabled = false
                            setError('Could not read this file.')
                          }
                        }
                        setText('')
                        setError('')
                        input.disabled = true
                        reader.readAsDataURL(file)
                      }}
                    />
                  </label>
                  <Button disabled={!text || !!error} onClick={() => finish(text)}>
                    Attach file
                  </Button>
                </>
              ) : id === 'bookmark' ? (
                <form
                  className="grid gap-3"
                  onSubmit={(event) => {
                    event.preventDefault()
                    const url = URL.parse(text)
                    if (!url || !/^https?:$/.test(url.protocol)) {
                      setError('Enter an HTTP or HTTPS address.')
                      return
                    }
                    finish(url.href)
                  }}
                >
                  <input
                    className="rounded border p-2"
                    aria-label="Web address"
                    placeholder="https://example.com"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                  />
                  <Button type="submit">Insert bookmark</Button>
                </form>
              ) : (
                <>
                  <input
                    className="rounded border p-2"
                    aria-label="Search vault"
                    placeholder="Search vault…"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                  />
                  <div className="grid max-h-64 overflow-auto">
                    {matches.map((note) => (
                      <Button
                        key={note.id}
                        variant="ghost"
                        className="justify-start"
                        onClick={() => finish(note.id)}
                      >
                        <span className="truncate">
                          {note.title || note.fileName || 'Untitled note'}
                        </span>
                      </Button>
                    ))}
                    {!matches.length && <p>No matching notes in this vault.</p>}
                  </div>
                </>
              )}
              {error && <p role="alert">{error}</p>}
            </DialogContent>
          </Dialog>
        )}
      </InsertContext.Provider>
    </VaultContext.Provider>
  )
}
