export const folderIcons = ['📚', '💼', '💡', '💻', '🎨', '📝', '⭐', '🏠', '📊', '🔒']

export interface DesktopSession {
  tabs: string[]
  active: string
  closed: string[]
  pins: string[]
  folders: string[]
  icons: Record<string, string>
}

export function restoreSession(
  raw: string | null,
  notes: { id: string; trashed?: boolean }[],
  folders: { id: string }[]
): DesktopSession {
  let saved: Partial<DesktopSession> = {}
  try {
    saved = JSON.parse(raw || '{}') ?? {}
  } catch {
    // A damaged session must never prevent opening the vault.
  }
  const files = new Set(notes.filter((n) => !n.trashed).map((n) => n.id))
  const dirs = new Set(folders.map((f) => f.id))
  const ids = (value: unknown, allowed: Set<string>): string[] =>
    Array.isArray(value) ? [...new Set(value.filter((id) => allowed.has(id)))] : []
  const tabs = ids(saved.tabs, files)
  const pins = ids(saved.pins, new Set(tabs))
  return {
    tabs: [...pins, ...tabs.filter((id) => !pins.includes(id))],
    active: saved.active && tabs.includes(saved.active) ? saved.active : 'home',
    closed: ids(saved.closed, files)
      .filter((id) => !tabs.includes(id))
      .slice(0, 15),
    pins,
    folders: ids(saved.folders, dirs),
    icons: Object.fromEntries(
      Object.entries(saved.icons ?? {}).filter(
        ([id, icon]) => dirs.has(id) && folderIcons.includes(icon)
      )
    )
  }
}
