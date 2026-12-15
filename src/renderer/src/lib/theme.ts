export type ThemeMode = 'light' | 'dark' | 'system'
export type DocumentWidth = 'narrow' | 'standard' | 'wide'

const THEME_KEY = 'notevault.theme'
const DOC_WIDTH_KEY = 'notevault.docWidth'

export function getStoredTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_KEY)
    if (val === 'light' || val === 'dark' || val === 'system') return val
  } catch {
    // Ignore storage errors
  }
  return 'light'
}

export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode !== 'system') return mode
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(mode: ThemeMode): void {
  const resolved = resolveTheme(mode)
  const root = document.documentElement
  root.setAttribute('data-theme', resolved)
  root.classList.toggle('dark', resolved === 'dark')
  try {
    localStorage.setItem(THEME_KEY, mode)
  } catch {
    // Ignore storage errors
  }
}

export function getStoredDocWidth(): DocumentWidth {
  try {
    const val = localStorage.getItem(DOC_WIDTH_KEY)
    if (val === 'narrow' || val === 'standard' || val === 'wide') return val
  } catch {
    // Ignore storage errors
  }
  return 'standard'
}

export function applyDocWidth(width: DocumentWidth): void {
  document.documentElement.setAttribute('data-doc-width', width)
  try {
    localStorage.setItem(DOC_WIDTH_KEY, width)
  } catch {
    // Ignore storage errors
  }
}
