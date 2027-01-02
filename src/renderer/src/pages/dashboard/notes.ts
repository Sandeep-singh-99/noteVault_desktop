export const folders = [
  { id: 'work', title: 'Work' },
  { id: 'personal', title: 'Personal' },
  { id: 'ideas', title: 'Ideas' }
] as const

export const folderColors = {
  Lavender: '#c7d2fe',
  Blue: '#bfdbfe',
  Mint: '#bbf7d0',
  Gold: '#fde68a',
  Rose: '#fecdd3',
  Peach: '#fed7aa'
} as const

export type FolderColor = keyof typeof folderColors

export function readFolderColor(value: unknown): FolderColor {
  return typeof value === 'string' && Object.hasOwn(folderColors, value)
    ? (value as FolderColor)
    : 'Lavender'
}

export const TRASH_RETENTION_DAYS = 10
export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 86_400_000

export function trashSnippet(body: string): string {
  // Bound work before normalizing whitespace. A single line can contain a whole image.
  return body
    .slice(0, 240)
    .replace(/!\[([^\]]*)\]\(<?data:image\/[^)]*\)?/gi, '[$1]')
    .replace(/data:[\w.+/-]+;base64,[a-z0-9+/=]*/gi, '[embedded media]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160)
}

export function matchesTrashSearch(note: Note, term: string): boolean {
  return (
    !term ||
    (note.fileName ?? (note.title.trim() || 'Untitled note')).toLowerCase().includes(term) ||
    note.tags.join(' ').toLowerCase().includes(term) ||
    note.body.toLowerCase().includes(term)
  )
}

export const currentTimestamp = (): number => Date.now()

type FolderId = (typeof folders)[number]['id'] | `folder:${string}`
export interface Folder {
  id: FolderId
  title: string
  color: FolderColor
  parentId?: FolderId
  trashed?: boolean
  trashedAt?: number
}
export type Tag = string
export type View = (typeof library)[number]['id'] | FolderId | Tag

export interface Note {
  id: string
  title: string
  fileName?: string
  externalPath?: string
  /** Read-only origin path for unlinked opened-folder copies (e.g. .pptx). Never saved to vault.json. */
  sourcePath?: string
  externalRevision?: string
  externalEdited?: boolean
  body: string
  folder: FolderId | null
  tags: Tag[]
  createdAt?: number
  updatedAt: number
  favorite?: boolean
  trashed?: boolean
  trashedAt?: number
}

export function externalDocxReopen(
  note: Note,
  revision: string,
  body: string
): 'keep' | 'refresh' | 'preserve-edits' {
  if (note.externalRevision === revision) {
    return note.externalEdited === undefined && note.body !== body ? 'refresh' : 'keep'
  }
  if (note.body === body || (note.externalRevision && !note.externalEdited)) return 'refresh'
  return 'preserve-edits'
}

export const storageKey = 'notevault.notes'
export const foldersStorageKey = 'notevault.folders'
export const tagsStorageKey = 'notevault.tags'

export function loadTags(): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(tagsStorageKey) ?? '[]')
    if (Array.isArray(saved)) {
      return saved.filter((t): t is string => typeof t === 'string' && !!t.trim())
    }
  } catch {
    // Ignore storage errors
  }
  return []
}

export type NoteFileExt =
  | '.mdx'
  | '.pptx'
  | '.xlsx'
  | '.docx'
  | '.excalidraw'
  | '.archflow'
  | '.json'
  | '.yaml'
  | '.yml'
  | '.sql'
  | '.csv'
  | '.env'

export function noteExtension(fileName?: string): string {
  if (!fileName || !fileName.includes('.')) return 'mdx'
  return fileName.split('.').pop()?.toLowerCase() ?? 'mdx'
}

export function mdxFileName(
  value: string,
  defaultExt: NoteFileExt = '.mdx'
): string | undefined {
  const trimmed = value.trim()
  const match = /\.(mdx|pptx|xlsx|docx|excalidraw|archflow|json|yaml|yml|sql|csv|env)$/i.exec(trimmed)
  const ext = match ? (`.${match[1].toLowerCase()}` as NoteFileExt) : defaultExt
  const name = trimmed.replace(/(?:\.(?:mdx|pptx|xlsx|docx|excalidraw|archflow|json|yaml|yml|sql|csv|env))+$/i, '').trim()
  if (!name || /[\\/:*?"<>|]/.test(name)) return undefined
  return `${name}${ext}`
}

export function isTrashExpired(trashedAt?: number, now = Date.now()): boolean {
  return typeof trashedAt === 'number' && now - trashedAt >= TRASH_RETENTION_MS
}

export function trashDaysLeft(trashedAt?: number, now = Date.now()): number {
  if (typeof trashedAt !== 'number') return TRASH_RETENTION_DAYS
  return Math.max(0, Math.ceil((TRASH_RETENTION_MS - (now - trashedAt)) / 86_400_000))
}

export function purgeExpiredTrash(
  notes: Note[],
  customFolders: Folder[],
  now = Date.now()
): { notes: Note[]; folders: Folder[]; changed: boolean } {
  const nextFolders = customFolders.filter(
    (folder) => !(folder.trashed && isTrashExpired(folder.trashedAt, now))
  )
  const survivingFolderIds = new Set(nextFolders.map((f) => f.id))
  const normalizedFolders = nextFolders.map((folder) =>
    folder.parentId &&
    folder.parentId.startsWith('folder:') &&
    !survivingFolderIds.has(folder.parentId)
      ? { ...folder, parentId: undefined }
      : folder
  )
  const nextNotes = notes.filter((note) => !(note.trashed && isTrashExpired(note.trashedAt, now)))
  const changed =
    normalizedFolders.length !== customFolders.length || nextNotes.length !== notes.length
  return { notes: nextNotes, folders: normalizedFolders, changed }
}

export function loadFolders(): Folder[] {
  try {
    const saved = JSON.parse(localStorage.getItem(foldersStorageKey) ?? '[]')
    if (Array.isArray(saved)) {
      const folders = saved.filter(
        (
          folder
        ): folder is Omit<Folder, 'color' | 'parentId'> & {
          color?: unknown
          parentId?: unknown
          trashed?: unknown
          trashedAt?: unknown
        } =>
          typeof folder?.id === 'string' &&
          folder.id.startsWith('folder:') &&
          typeof folder.title === 'string' &&
          !!folder.title.trim()
      )
      const byId = new Map<string, (typeof folders)[number]>(
        folders.map((folder) => [folder.id, folder])
      )
      const now = Date.now()
      return Array.from(byId.values(), ({ id, title, color, parentId, trashed, trashedAt }) => ({
        id,
        title,
        color: readFolderColor(color),
        parentId:
          typeof parentId === 'string' && parentId !== id ? byId.get(parentId)?.id : undefined,
        ...(trashed ? { trashed: true } : {}),
        ...(typeof trashedAt === 'number' ? { trashedAt } : {})
      })).filter((folder) => !(folder.trashed && isTrashExpired(folder.trashedAt, now)))
    }
  } catch {
    // The workspace remains usable when browser storage is unavailable.
  }
  return []
}

const examples: Omit<Note, 'id' | 'updatedAt'>[] = [
  {
    title: 'A slower kind of morning',
    body: 'Open the window before opening the laptop. Put the kettle on, leave the phone where it is, and give the morning a little room.\n\nI want to read a few pages before the day gets loud. A chapter would be nice, but a paragraph counts.\n\nWhile the tea is still warm, write down one thing worth doing today. The rest of the list can wait.',
    folder: 'personal',
    tags: [],
    favorite: true
  },
  {
    title: 'Studio notes',
    body: 'Bring two directions to the next review. Keep the first pass loose and leave room for questions.\n\nBefore Friday, gather references for color and type.',
    folder: 'work',
    tags: []
  },
  {
    title: 'The reading shelf',
    body: 'A short list of books to come back to. Start with a collection of essays for the train.',
    folder: 'personal',
    tags: [],
    favorite: true
  },
  {
    title: 'Weekend field notes',
    body: 'Take the long way home through the park. Bring a notebook and try to name what is growing along the path.',
    folder: 'ideas',
    tags: []
  },
  {
    title: 'Small things to make',
    body: 'A folded map, a postcard series and a better place to keep the pencils.',
    folder: 'ideas',
    tags: []
  },
  {
    title: 'Monday planning',
    body: 'Review open tasks, send the draft and keep the afternoon free for focused work.',
    folder: 'work',
    tags: []
  }
]

export function loadNotes(): Note[] {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) {
        const now = Date.now()
        return parsed.filter(
          (note: Note) => !(note?.trashed && isTrashExpired(note.trashedAt, now))
        )
      }
    }
  } catch {
    // The workspace remains usable when browser storage is unavailable.
  }

  return examples.map((note, index) => {
    const timestamp = Date.now() - index * 86_400_000
    return {
      ...note,
      id: `example-${index}`,
      createdAt: timestamp,
      updatedAt: timestamp
    }
  })
}

export const library = [
  { id: 'all', title: 'All notes' },
  { id: 'favorites', title: 'Favorites' },
  { id: 'recent', title: 'Recent' },
  { id: 'trash', title: 'Trash' }
] as const

export const TAG_VIEW_PREFIX = 'tag:'

export function normalizeTag(tag: string): string {
  return tag.trim().replace(/^#/, '').toLowerCase()
}

export function tagView(tag: string): View {
  return `${TAG_VIEW_PREFIX}${normalizeTag(tag)}`
}

export function isTagViewId(view: View): boolean {
  return view.startsWith(TAG_VIEW_PREFIX)
}

export function tagFromView(view: View): string {
  return isTagViewId(view) ? view.slice(TAG_VIEW_PREFIX.length) : view
}

export function hasTag(tags: string[], target: string): boolean {
  const key = normalizeTag(target)
  return key.length > 0 && tags.some((tag) => normalizeTag(tag) === key)
}

export function inView(note: Note, view: View): boolean {
  if (view === 'trash') return !!note.trashed
  if (note.trashed) return false
  if (view === 'all') return true
  if (view === 'recent') return note.updatedAt >= Date.now() - 7 * 86_400_000
  if (view === 'favorites') return !!note.favorite
  if (isTagViewId(view)) return hasTag(note.tags, tagFromView(view))
  return note.folder === view
}
