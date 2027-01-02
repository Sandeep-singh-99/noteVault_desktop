export const SIDEBAR_OPEN_KEY = 'notevault.sidebar.open'
export const SIDEBAR_WIDTH_KEY = 'notevault.sidebar.width'
export const SIDEBAR_MIN_WIDTH = 180
export const SIDEBAR_MAX_WIDTH = 440

export function clampSidebarWidth(width: number): number {
  return Math.round(Math.min(Math.max(width, SIDEBAR_MIN_WIDTH), SIDEBAR_MAX_WIDTH))
}

export function getStoredSidebarOpen(): boolean {
  try {
    const raw = localStorage.getItem(SIDEBAR_OPEN_KEY)
    if (raw === 'false') return false
    if (raw === 'true') return true
  } catch {
    // Ignore storage errors.
  }
  return true
}

export function setStoredSidebarOpen(open: boolean): void {
  try {
    localStorage.setItem(SIDEBAR_OPEN_KEY, String(open))
  } catch {
    // Ignore storage errors.
  }
}

export function getStoredSidebarWidth(): number | null {
  try {
    const raw = localStorage.getItem(SIDEBAR_WIDTH_KEY)
    if (!raw) return null
    const parsed = Number(raw)
    if (!Number.isFinite(parsed)) return null
    return clampSidebarWidth(parsed)
  } catch {
    return null
  }
}

export function setStoredSidebarWidth(width: number | null): void {
  try {
    if (width === null) {
      localStorage.removeItem(SIDEBAR_WIDTH_KEY)
    } else {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(clampSidebarWidth(width)))
    }
  } catch {
    // Ignore storage errors.
  }
}

export function applySidebarWidth(width: number | null): void {
  const shell = document.querySelector<HTMLElement>('.vault-shell')
  if (!shell) return
  if (width === null) {
    shell.style.removeProperty('--vault-sidebar-width')
  } else {
    shell.style.setProperty('--vault-sidebar-width', `${clampSidebarWidth(width)}px`)
  }
}
