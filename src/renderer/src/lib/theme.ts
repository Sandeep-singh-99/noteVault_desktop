export type ThemeMode = 'light' | 'dark' | 'system' | 'scheduled'
export type DocumentWidth = 'narrow' | 'standard' | 'wide'

export interface ThemeSchedule {
  lightStart: string
  darkStart: string
}

export const DEFAULT_THEME_SCHEDULE: ThemeSchedule = {
  lightStart: '07:00',
  darkStart: '19:00'
}

const THEME_KEY = 'notevault.theme'
const THEME_SCHEDULE_KEY = 'notevault.themeSchedule'
const DOC_WIDTH_KEY = 'notevault.docWidth'
const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/

export function isValidScheduleTime(value: unknown): value is string {
  return typeof value === 'string' && TIME_PATTERN.test(value)
}

function parseScheduleMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function getStoredThemeSchedule(): ThemeSchedule {
  try {
    const raw = JSON.parse(localStorage.getItem(THEME_SCHEDULE_KEY) || '{}') as Partial<ThemeSchedule>
    return {
      lightStart: isValidScheduleTime(raw?.lightStart)
        ? raw.lightStart
        : DEFAULT_THEME_SCHEDULE.lightStart,
      darkStart: isValidScheduleTime(raw?.darkStart)
        ? raw.darkStart
        : DEFAULT_THEME_SCHEDULE.darkStart
    }
  } catch {
    return { ...DEFAULT_THEME_SCHEDULE }
  }
}

export function saveThemeSchedule(schedule: ThemeSchedule): void {
  if (!isValidScheduleTime(schedule.lightStart) || !isValidScheduleTime(schedule.darkStart)) return
  try {
    localStorage.setItem(THEME_SCHEDULE_KEY, JSON.stringify(schedule))
  } catch {
    // Ignore storage errors
  }
}

export function resolveScheduledTheme(
  schedule: ThemeSchedule,
  now: Date = new Date()
): 'light' | 'dark' {
  const light = parseScheduleMinutes(
    isValidScheduleTime(schedule.lightStart) ? schedule.lightStart : DEFAULT_THEME_SCHEDULE.lightStart
  )
  const dark = parseScheduleMinutes(
    isValidScheduleTime(schedule.darkStart) ? schedule.darkStart : DEFAULT_THEME_SCHEDULE.darkStart
  )
  if (light === dark) return 'light'
  const current = now.getHours() * 60 + now.getMinutes()
  if (light < dark) {
    return current >= light && current < dark ? 'light' : 'dark'
  }
  return current >= light || current < dark ? 'light' : 'dark'
}

export function msUntilNextScheduleChange(
  schedule: ThemeSchedule,
  now: Date = new Date()
): number {
  const msUntil = (time: string, fallback: string): number => {
    const valid = isValidScheduleTime(time) ? time : fallback
    const [hours, minutes] = valid.split(':').map(Number)
    const target = new Date(now)
    target.setHours(hours, minutes, 0, 0)
    if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1)
    return target.getTime() - now.getTime()
  }
  return (
    Math.min(
      msUntil(schedule.lightStart, DEFAULT_THEME_SCHEDULE.lightStart),
      msUntil(schedule.darkStart, DEFAULT_THEME_SCHEDULE.darkStart)
    ) + 250
  )
}

export function getStoredTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_KEY)
    if (val === 'light' || val === 'dark' || val === 'system' || val === 'scheduled') return val
  } catch {
    // Ignore storage errors
  }
  return 'light'
}

export function resolveTheme(
  mode: ThemeMode,
  schedule?: ThemeSchedule,
  now: Date = new Date()
): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode
  if (mode === 'scheduled') return resolveScheduledTheme(schedule ?? getStoredThemeSchedule(), now)
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(mode: ThemeMode, schedule?: ThemeSchedule): void {
  const resolved = resolveTheme(mode, schedule)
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
