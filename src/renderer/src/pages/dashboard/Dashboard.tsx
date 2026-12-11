import { useCallback, useEffect, useRef, useState, type ChangeEvent, type JSX } from 'react'
import {
  ArrowDownWideNarrow,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  FileText,
  Folder,
  FolderPlus,
  Hash,
  LibraryBig,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X
} from 'lucide-react'
import { AppSidebar } from '@/components/app-sidebar'
import EditorMdx from '@/components/editor.mdx'
import PreviewMdx from '@/components/preview.mdx'
import { SettingsDialog } from '@/components/settings-dialog'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SidebarGroupAction, SidebarTrigger, useSidebar } from '@/components/ui/sidebar'
import {
  folderColors,
  folders,
  foldersStorageKey,
  inView,
  library,
  loadFolders,
  loadNotes,
  mdxFileName,
  storageKey,
  tags,
  type FolderColor,
  type Folder as NoteFolder,
  type Note,
  type View
} from './notes'

const dateShort = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const dateLong = new Intl.DateTimeFormat(undefined, {
  month: 'long',
  day: 'numeric',
  year: 'numeric'
})
const shortcut = /Mac/.test(navigator.platform) ? '⌘' : 'Ctrl+'
const noteName = (note: Note): string => note.title.trim() || 'Untitled note'
const folderColorNames = Object.keys(folderColors) as FolderColor[]

type FolderDialog =
  | { mode: 'create'; parent?: NoteFolder }
  | { mode: 'rename' | 'delete' | 'file'; folder: NoteFolder }

function MdxNoteBody({
  value,
  readOnly,
  onChange
}: {
  value: string
  readOnly?: boolean
  onChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
}): JSX.Element {
  const [preview, setPreview] = useState(false)

  return (
    <>
      <div className="vault-mdx-modes" role="group" aria-label="MDX view">
        <Button variant="ghost" size="sm" aria-pressed={!preview} onClick={() => setPreview(false)}>
          Edit
        </Button>
        <Button variant="ghost" size="sm" aria-pressed={preview} onClick={() => setPreview(true)}>
          Preview
        </Button>
      </div>
      {preview ? (
        <PreviewMdx value={value} />
      ) : (
        <EditorMdx value={value} readOnly={readOnly} onChange={onChange} />
      )}
    </>
  )
}

export default function Dashboard(): JSX.Element {
  const [notes, setNotes] = useState(loadNotes)
  const [customFolders, setCustomFolders] = useState(loadFolders)
  const [folderDialog, setFolderDialog] = useState<FolderDialog | null>(null)
  const [folderColor, setFolderColor] = useState<FolderColor>('Lavender')
  const [folderError, setFolderError] = useState('')
  const [view, setView] = useState<View>('all')
  const [selectedId, setSelectedId] = useState<string>()
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'updated' | 'title'>('updated')
  const [editorOpen, setEditorOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const titleInput = useRef<HTMLTextAreaElement>(null)
  const focusNewNote = useRef(false)
  const { setOpenMobile } = useSidebar()

  const folderDialogOpen = folderDialog !== null
  const folderOptions = [...folders, ...customFolders]
  const isFolderView = folderOptions.some(({ id }) => id === view)
  const sectionName =
    [...library, ...folderOptions].find(({ id }) => id === view)?.title ?? `#${view}`
  const term = query.trim().toLowerCase()
  const visibleNotes = notes
    .filter((note) => inView(note, view))
    .filter((note) =>
      `${noteName(note)} ${note.body} ${note.tags.join(' ')}`.toLowerCase().includes(term)
    )
    .sort((a, b) =>
      sort === 'title' && view !== 'recent'
        ? noteName(a).localeCompare(noteName(b))
        : b.updatedAt - a.updatedAt
    )
  const selected = visibleNotes.find(({ id }) => id === selectedId) ?? visibleNotes[0]
  const selectedFolder = folderOptions.find(({ id }) => id === selected?.folder)

  const saveNotes = useCallback((nextNotes: Note[]): void => {
    setNotes(nextNotes)
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextNotes))
      setSaveError(false)
    } catch {
      setSaveError(true)
    }
  }, [])

  useEffect(() => {
    if (focusNewNote.current && titleInput.current) {
      titleInput.current.focus()
      focusNewNote.current = false
    }
  }, [selected?.id])

  function navigate(nextView: View): void {
    setView(nextView)
    setSelectedId(undefined)
    setQuery('')
    setEditorOpen(false)
    setOpenMobile(false)
  }

  function openFolderDialog(dialog: FolderDialog | null): void {
    if (dialog?.mode === 'create') {
      setFolderColor(folderColorNames[customFolders.length % folderColorNames.length])
    } else if (dialog?.mode === 'rename') {
      setFolderColor(dialog.folder.color)
    }
    setFolderError('')
    setFolderDialog(dialog)
  }

  function saveFolders(nextFolders: NoteFolder[]): boolean {
    try {
      localStorage.setItem(foldersStorageKey, JSON.stringify(nextFolders))
    } catch {
      setFolderError('Could not save the change. Try again.')
      return false
    }
    setCustomFolders(nextFolders)
    setFolderDialog(null)
    return true
  }

  function saveFolder(title: string, color: FolderColor, dialog: FolderDialog | null): void {
    const existingFolder = dialog?.mode === 'rename' ? dialog.folder : undefined
    const name = title.trim()
    if (!name) {
      setFolderError('Enter a folder name.')
      return
    }
    if (
      folderOptions.some(
        (folder) =>
          folder.id !== existingFolder?.id && folder.title.toLowerCase() === name.toLowerCase()
      )
    ) {
      setFolderError('A folder with this name already exists.')
      return
    }

    if (existingFolder) {
      saveFolders(
        customFolders.map((folder) =>
          folder.id === existingFolder.id ? { ...folder, title: name, color } : folder
        )
      )
      return
    }

    const parentId = dialog?.mode === 'create' ? dialog.parent?.id : undefined
    saveFolders([
      ...customFolders,
      { id: `folder:${crypto.randomUUID()}`, title: name, color, parentId }
    ])
  }

  function deleteFolder(folder: NoteFolder): void {
    // Notes refer to folders by ID. A missing folder is displayed as Unfiled.
    const remaining = customFolders
      .filter(({ id }) => id !== folder.id)
      .map((child) =>
        child.parentId === folder.id ? { ...child, parentId: folder.parentId } : child
      )
    if (saveFolders(remaining) && view === folder.id) {
      navigate('all')
    }
  }

  function openFolderNote(note: Note): void {
    setView(note.folder ?? 'all')
    setQuery('')
    setSelectedId(note.id)
    setEditorOpen(true)
    setOpenMobile(false)
  }

  function createFile(value: string, folder: NoteFolder): void {
    const fileName = mdxFileName(value)
    if (!fileName) {
      setFolderError('Enter a file name without path separators or reserved filename characters.')
      return
    }
    if (
      notes.some(
        (note) =>
          note.folder === folder.id && note.fileName?.toLowerCase() === fileName.toLowerCase()
      )
    ) {
      setFolderError('A file with this name already exists in this folder.')
      return
    }
    const note: Note = {
      id: crypto.randomUUID(),
      title: fileName,
      fileName,
      body: '',
      folder: folder.id,
      tags: [],
      updatedAt: Date.now()
    }
    saveNotes([note, ...notes])
    openFolderNote(note)
    setFolderDialog(null)
  }

  const createNote = useCallback((): void => {
    const folder = [...folders, ...customFolders].find(({ id }) => id === view)
    const tag = tags.find((tag) => tag === view)
    const note: Note = {
      id: crypto.randomUUID(),
      title: '',
      body: '',
      updatedAt: Date.now(),
      folder: folder?.id ?? null,
      tags: tag ? [tag] : [],
      favorite: view === 'favorites'
    }
    if (view === 'trash') setView('all')
    saveNotes([note, ...notes])
    setQuery('')
    focusNewNote.current = true
    setSelectedId(note.id)
    setEditorOpen(true)
    setOpenMobile(false)
  }, [view, notes, customFolders, saveNotes, setOpenMobile])

  const openSettings = useCallback((): void => {
    setOpenMobile(false)
    setSettingsOpen(true)
  }, [setOpenMobile])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (
        folderDialogOpen ||
        settingsOpen ||
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.shiftKey
      )
        return
      switch (event.key.toLowerCase()) {
        case 'n':
          event.preventDefault()
          if (!event.repeat) createNote()
          break
        case 'k':
          event.preventDefault()
          setEditorOpen(false)
          setOpenMobile(false)
          searchInput.current?.focus()
          break
        case ',':
          event.preventDefault()
          openSettings()
          break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [createNote, folderDialogOpen, openSettings, setOpenMobile, settingsOpen])

  function updateNote(id: string, changes: Partial<Note>): void {
    setSelectedId(id)
    saveNotes(notes.map((note) => (note.id === id ? { ...note, ...changes } : note)))
  }

  const folderBeingRenamed = folderDialog?.mode === 'rename' ? folderDialog.folder : undefined
  const makingFile = folderDialog?.mode === 'file'
  const folderAction = (
    <Dialog
      open={folderDialogOpen}
      onOpenChange={(open) => openFolderDialog(open ? { mode: 'create' } : null)}
    >
      <DialogTrigger
        render={<SidebarGroupAction className="vault-folder-create" />}
        aria-label="Create folder"
        title="Create folder"
      >
        <FolderPlus aria-hidden="true" />
      </DialogTrigger>
      {folderDialog?.mode === 'delete' ? (
        <DialogContent>
          <DialogTitle>Delete folder?</DialogTitle>
          <DialogDescription>
            “{folderDialog.folder.title}” will be removed. Its notes will become unfiled.
            {customFolders.some(({ parentId }) => parentId === folderDialog.folder.id) &&
              ' Its subfolders will move up one level.'}
          </DialogDescription>
          {folderError && (
            <p role="alert" className="text-destructive">
              {folderError}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={() => deleteFolder(folderDialog.folder)}>
              Delete folder
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : (
        <DialogContent>
          <DialogTitle className="flex items-center gap-2">
            {makingFile ? (
              <FileText size={19} aria-hidden="true" />
            ) : (
              <Folder
                size={19}
                color="#302438"
                fill={folderColors[folderColor]}
                aria-hidden="true"
              />
            )}
            {makingFile ? 'New MDX file' : folderBeingRenamed ? 'Rename folder' : 'Create folder'}
          </DialogTitle>
          <form
            key={
              folderDialog?.mode === 'rename' || folderDialog?.mode === 'file'
                ? `${folderDialog.mode}:${folderDialog.folder.id}`
                : 'create'
            }
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              const fields = new FormData(event.currentTarget)
              const name = String(fields.get('name') ?? '')
              if (folderDialog?.mode === 'file') createFile(name, folderDialog.folder)
              else saveFolder(name, folderColor, folderDialog)
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="folder-name">{makingFile ? 'File name' : 'Folder name'}</Label>
              <Input
                id="folder-name"
                name="name"
                placeholder={makingFile ? 'example.mdx' : undefined}
                defaultValue={folderBeingRenamed?.title}
                required
                aria-invalid={!!folderError}
                aria-describedby={folderError ? 'folder-error' : undefined}
                onChange={() => setFolderError('')}
              />
              {folderError && (
                <p id="folder-error" role="alert" className="text-destructive">
                  {folderError}
                </p>
              )}
            </div>
            {!makingFile && (
              <fieldset>
                <legend className="mb-2 text-sm font-medium">Folder color</legend>
                <div className="flex flex-wrap gap-2">
                  {folderColorNames.map((name) => (
                    <label key={name} className="cursor-pointer" title={name}>
                      <input
                        type="radio"
                        name="color"
                        value={name}
                        aria-label={name}
                        checked={name === folderColor}
                        onChange={() => setFolderColor(name)}
                        className="sr-only"
                      />
                      <span
                        className="vault-folder-swatch"
                        style={{ backgroundColor: folderColors[name] }}
                      >
                        <Check size={15} aria-hidden="true" />
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <DialogFooter>
              <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
              <Button type="submit">{folderBeingRenamed ? 'Save' : 'Create'}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      )}
    </Dialog>
  )

  return (
    <>
      <AppSidebar
        view={view}
        notes={notes}
        selectedNoteId={selected?.id}
        folders={customFolders}
        folderAction={folderAction}
        onFolderAction={(mode, folder) =>
          openFolderDialog(mode === 'create' ? { mode, parent: folder } : { mode, folder })
        }
        onOpenNote={openFolderNote}
        shortcut={shortcut}
        onNavigate={navigate}
        onSettings={openSettings}
      />
      <main className="vault-main" data-editor-open={editorOpen && !!selected}>
        <header className="vault-topbar">
          <SidebarTrigger className="vault-tool" />
          <div className="vault-breadcrumb">
            <span>Personal Vault</span>
            <ChevronRight size={13} />
            <strong>{sectionName}</strong>
          </div>
          <div className="vault-search" role="search">
            <Search size={16} />
            <input
              ref={searchInput}
              aria-label="Search notes"
              placeholder="Search notes…"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setEditorOpen(false)
              }}
            />
            {query ? (
              <button
                type="button"
                className="vault-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('')
                  searchInput.current?.focus()
                }}
              >
                <X size={15} />
              </button>
            ) : (
              <kbd>{shortcut}K</kbd>
            )}
          </div>
        </header>

        <div className="vault-panes" data-folder-view={isFolderView || undefined}>
          <section className="vault-list" aria-label="Notes list" hidden={isFolderView}>
            <div className="vault-list-header">
              <div>
                <h1>{sectionName}</h1>
                {!isFolderView && (
                  <p aria-live="polite">
                    {visibleNotes.length} {visibleNotes.length === 1 ? 'note' : 'notes'}
                  </p>
                )}
              </div>
              {view !== 'recent' && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="vault-tool vault-sort"
                        aria-label="Sort notes"
                        title="Sort notes"
                      />
                    }
                  >
                    <ArrowDownWideNarrow size={17} />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36">
                    <DropdownMenuItem onClick={() => setSort('updated')}>
                      Last edited {sort === 'updated' && <Check className="ml-auto" />}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSort('title')}>
                      Title {sort === 'title' && <Check className="ml-auto" />}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            <ul className="vault-note-list">
              {visibleNotes.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    className="vault-note-row"
                    aria-current={selected?.id === note.id ? 'true' : undefined}
                    onClick={() => {
                      setSelectedId(note.id)
                      setEditorOpen(true)
                    }}
                  >
                    <span className="vault-note-icon" data-folder={note.folder ?? undefined}>
                      <FileText size={15} />
                    </span>
                    <span className="vault-note-summary">
                      <span className="vault-note-title">{noteName(note)}</span>
                      <span className="vault-note-preview">{note.body.trim() || 'Empty note'}</span>
                      <time dateTime={new Date(note.updatedAt).toISOString()}>
                        {dateShort.format(note.updatedAt)}
                      </time>
                    </span>
                    {note.favorite && (
                      <Star className="vault-favorite" size={12} aria-label="Favorite" />
                    )}
                  </button>
                </li>
              ))}
              {!isFolderView && !visibleNotes.length && (
                <li className="vault-list-empty">
                  {term ? 'No matching notes' : 'No notes in this view'}
                </li>
              )}
            </ul>
          </section>

          <section className="vault-editor" aria-label="Note editor">
            {selected ? (
              <>
                <div className="vault-editor-toolbar">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="vault-tool vault-back"
                    aria-label={isFolderView ? 'Back to folders' : 'Back to notes'}
                    onClick={() => {
                      if (isFolderView) setOpenMobile(true)
                      else setEditorOpen(false)
                    }}
                  >
                    <ArrowLeft />
                  </Button>
                  {selected.trashed ? (
                    <span className="vault-editor-location">
                      <Trash2 size={16} /> Trash
                    </span>
                  ) : (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            className="vault-tool vault-editor-location"
                            aria-label={`Move note from ${selectedFolder?.title ?? 'Unfiled'}`}
                          />
                        }
                      >
                        <Folder size={16} /> {selectedFolder?.title ?? 'Unfiled'}{' '}
                        <ChevronDown size={13} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-36">
                        <DropdownMenuItem onClick={() => updateNote(selected.id, { folder: null })}>
                          Unfiled
                        </DropdownMenuItem>
                        {folderOptions.map(({ id, title }) => (
                          <DropdownMenuItem
                            key={id}
                            onClick={() => updateNote(selected.id, { folder: id })}
                          >
                            {title}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                  <div className="vault-editor-actions">
                    {selected.trashed ? (
                      <Button
                        variant="ghost"
                        className="vault-tool"
                        onClick={() => updateNote(selected.id, { trashed: false })}
                      >
                        <RotateCcw /> Restore
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="vault-tool"
                          aria-label="Favorite note"
                          aria-pressed={!!selected.favorite}
                          title={selected.favorite ? 'Remove favorite' : 'Add to favorites'}
                          onClick={() => updateNote(selected.id, { favorite: !selected.favorite })}
                        >
                          <Star className={selected.favorite ? 'vault-favorite' : undefined} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="vault-tool"
                          aria-label="Move to trash"
                          title="Move to trash"
                          onClick={() => updateNote(selected.id, { trashed: true })}
                        >
                          <Trash2 />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
                <div className="vault-paper-scroll" key={selected.id}>
                  <article className="vault-paper">
                    <time dateTime={new Date(selected.updatedAt).toISOString()}>
                      {dateLong.format(selected.updatedAt)}
                    </time>
                    <textarea
                      className="vault-document-title"
                      rows={1}
                      ref={titleInput}
                      aria-label="Note title"
                      placeholder="Untitled note"
                      value={selected.title}
                      readOnly={selected.trashed}
                      onChange={(event) =>
                        updateNote(selected.id, {
                          title: event.target.value.replace(/\n/g, ' '),
                          updatedAt: Date.now()
                        })
                      }
                    />
                    {selected.tags.length > 0 && (
                      <div className="vault-tags">
                        {selected.tags.map((tag) => (
                          <button type="button" key={tag} onClick={() => navigate(tag)}>
                            <Hash size={12} />
                            {tag}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="vault-document-divider" />
                    {selected.fileName ? (
                      <MdxNoteBody
                        value={selected.body}
                        readOnly={selected.trashed}
                        onChange={(event) =>
                          updateNote(selected.id, {
                            body: event.target.value,
                            updatedAt: Date.now()
                          })
                        }
                      />
                    ) : (
                      <textarea
                        className="vault-document-body"
                        aria-label="Note body"
                        placeholder="Start writing…"
                        value={selected.body}
                        readOnly={selected.trashed}
                        onChange={(event) =>
                          updateNote(selected.id, {
                            body: event.target.value,
                            updatedAt: Date.now()
                          })
                        }
                      />
                    )}
                  </article>
                </div>
              </>
            ) : (
              <div className="vault-editor-empty">
                <span>
                  <LibraryBig size={23} />
                </span>
                <h2>{term ? 'No matching notes' : 'The page is yours'}</h2>
                {!term && view !== 'trash' && (
                  <Button className="vault-empty-create" onClick={createNote}>
                    New note
                  </Button>
                )}
              </div>
            )}
            <footer className="vault-status">
              <span role="status" data-error={saveError}>
                {saveError ? <CircleAlert size={13} /> : <Check size={13} />}
                {saveError ? 'Changes could not be saved' : 'Saved on this device'}
              </span>
              {selected && <span>{(selected.body.match(/\S+/g) ?? []).length} words</span>}
            </footer>
          </section>
        </div>
      </main>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </>
  )
}
