export type LaunchAction =
  | { type: 'new-note' }
  | { type: 'open-note'; noteId: string }

export interface RecentNoteSummary {
  id: string
  title: string
  updatedAt: number
}

export interface SystemAppearanceInfo {
  accentColor: string | null
  highContrast: boolean
}

export interface JumpListTaskEntry {
  type: 'task'
  title: string
  description: string
  program: string
  args: string
  iconPath: string
  iconIndex: number
}

export interface JumpListCategoryEntry {
  type: 'tasks' | 'recent' | 'custom'
  name?: string
  items?: JumpListTaskEntry[]
}

const MAX_RECENT_NOTES = 8
const OPEN_NOTE_PREFIX = '--open-note='

export function extractLaunchActionFromArgv(argv: string[]): LaunchAction | null {
  for (let i = 1; i < argv.length; i++) {
    const arg = argv[i]
    if (!arg) continue
    if (arg === '--new-note') return { type: 'new-note' }
    if (arg.startsWith(OPEN_NOTE_PREFIX)) {
      const raw = arg.slice(OPEN_NOTE_PREFIX.length).trim()
      const noteId =
        raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"') ? raw.slice(1, -1).trim() : raw
      if (noteId) return { type: 'open-note', noteId }
    }
  }
  return null
}

export function normalizeAccentColor(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const hex = raw.trim().replace(/^#/, '')
  if (/^[\da-f]{8}$/i.test(hex) || /^[\da-f]{6}$/i.test(hex)) {
    return `#${hex.slice(0, 6).toLowerCase()}`
  }
  return null
}

export function sanitizeRecentNotes(input: unknown): RecentNoteSummary[] {
  if (!Array.isArray(input)) return []
  const seen = new Set<string>()
  const items: RecentNoteSummary[] = []
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue
    const record = raw as Record<string, unknown>
    const id = typeof record.id === 'string' ? record.id.trim() : ''
    if (!id || seen.has(id) || /["\r\n]/.test(id)) continue
    seen.add(id)
    const rawTitle = typeof record.title === 'string' ? record.title.trim() : ''
    const title = (rawTitle || 'Untitled note').slice(0, 64)
    const updatedAt =
      typeof record.updatedAt === 'number' && Number.isFinite(record.updatedAt)
        ? record.updatedAt
        : 0
    items.push({ id, title, updatedAt })
  }
  return items.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_RECENT_NOTES)
}

function buildArgsPrefix(appPath: string, isPackaged: boolean): string {
  return isPackaged ? '' : `"${appPath}" `
}

export function buildJumpListCategories(
  recentNotes: RecentNoteSummary[],
  execPath: string,
  appPath: string,
  isPackaged: boolean
): JumpListCategoryEntry[] {
  const prefix = buildArgsPrefix(appPath, isPackaged)
  const categories: JumpListCategoryEntry[] = [
    {
      type: 'tasks',
      items: [
        {
          type: 'task',
          title: 'New Note',
          description: 'Create a new note in NoteVault',
          program: execPath,
          args: `${prefix}--new-note`,
          iconPath: execPath,
          iconIndex: 0
        }
      ]
    }
  ]

  const cleaned = sanitizeRecentNotes(recentNotes)
  if (cleaned.length > 0) {
    categories.push({
      type: 'custom',
      name: 'Recent Notes',
      items: cleaned.map((note) => ({
        type: 'task',
        title: note.title,
        description: `Open "${note.title}" in NoteVault`,
        program: execPath,
        args: `${prefix}--open-note="${note.id}"`,
        iconPath: execPath,
        iconIndex: 0
      }))
    })
  }

  categories.push({ type: 'recent' })
  return categories
}
