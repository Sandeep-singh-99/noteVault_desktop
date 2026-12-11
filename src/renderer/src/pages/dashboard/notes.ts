export const folders = [
  { id: 'work', title: 'Work' },
  { id: 'personal', title: 'Personal' },
  { id: 'ideas', title: 'Ideas' }
] as const

export const tags = ['project', 'reading', 'journal'] as const

export const folderColors = {
  Lavender: '#d8b8e2',
  Blue: '#9ecbfa',
  Mint: '#a0d8bd',
  Gold: '#efd39b',
  Rose: '#f2adc0',
  Peach: '#f1b690'
} as const

export type FolderColor = keyof typeof folderColors

export function readFolderColor(value: unknown): FolderColor {
  return typeof value === 'string' && Object.hasOwn(folderColors, value)
    ? (value as FolderColor)
    : 'Lavender'
}

type FolderId = (typeof folders)[number]['id'] | `folder:${string}`
export interface Folder {
  id: FolderId
  title: string
  color: FolderColor
}
export type Tag = (typeof tags)[number]
export type View = (typeof library)[number]['id'] | FolderId | Tag

export interface Note {
  id: string
  title: string
  body: string
  folder: FolderId | null
  tags: Tag[]
  updatedAt: number
  favorite?: boolean
  trashed?: boolean
}

export const storageKey = 'notevault.notes'
export const foldersStorageKey = 'notevault.folders'

export function loadFolders(): Folder[] {
  try {
    const saved = JSON.parse(localStorage.getItem(foldersStorageKey) ?? '[]')
    if (Array.isArray(saved)) {
      return saved
        .filter(
          (folder): folder is Omit<Folder, 'color'> & { color?: unknown } =>
            typeof folder?.id === 'string' &&
            folder.id.startsWith('folder:') &&
            typeof folder.title === 'string' &&
            !!folder.title.trim()
        )
        .map(({ id, title, color }) => ({ id, title, color: readFolderColor(color) }))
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
    tags: ['journal'],
    favorite: true
  },
  {
    title: 'Studio notes',
    body: 'Bring two directions to the next review. Keep the first pass loose and leave room for questions.\n\nBefore Friday, gather references for color and type.',
    folder: 'work',
    tags: ['project']
  },
  {
    title: 'The reading shelf',
    body: 'A short list of books to come back to. Start with a collection of essays for the train.',
    folder: 'personal',
    tags: ['reading'],
    favorite: true
  },
  {
    title: 'Weekend field notes',
    body: 'Take the long way home through the park. Bring a notebook and try to name what is growing along the path.',
    folder: 'ideas',
    tags: ['journal']
  },
  {
    title: 'Small things to make',
    body: 'A folded map, a postcard series and a better place to keep the pencils.',
    folder: 'ideas',
    tags: ['project']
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
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // The workspace remains usable when browser storage is unavailable.
  }

  return examples.map((note, index) => ({
    ...note,
    id: `example-${index}`,
    updatedAt: Date.now() - index * 86_400_000
  }))
}

export function inView(note: Note, view: View): boolean {
  if (view === 'trash') return !!note.trashed
  if (note.trashed) return false
  if (view === 'all') return true
  if (view === 'recent') return note.updatedAt >= Date.now() - 7 * 86_400_000
  if (view === 'favorites') return !!note.favorite
  return note.folder === view || note.tags.some((tag) => tag === view)
}
export const library = [
  { id: 'all', title: 'All notes' },
  { id: 'favorites', title: 'Favorites' },
  { id: 'recent', title: 'Recent' },
  { id: 'trash', title: 'Trash' }
] as const
