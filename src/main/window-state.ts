import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

export interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export interface DisplayInfo {
  id: number
  workArea: Rect
}

export interface WindowBoundsState {
  x?: number
  y?: number
  width: number
  height: number
  isMaximized: boolean
  displayId?: number
}

export interface DetachedWindowState extends WindowBoundsState {
  noteId: string
}

export interface PersistedWindowState {
  main: WindowBoundsState
  detached: DetachedWindowState[]
}

export interface ClampedWindowState {
  x: number
  y: number
  width: number
  height: number
  isMaximized: boolean
  displayId: number
}

const DEFAULT_MAIN_SIZE = { width: 1280, height: 820 }
const DEFAULT_DETACHED_SIZE = { width: 1000, height: 760 }

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min
  return Math.min(Math.max(value, min), max)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function intersectionArea(a: Rect, b: Rect): number {
  const xOverlap = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
  const yOverlap = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))
  return xOverlap * yOverlap
}

function centerDistanceSq(a: Rect, b: Rect): number {
  const dx = a.x + a.width / 2 - (b.x + b.width / 2)
  const dy = a.y + a.height / 2 - (b.y + b.height / 2)
  return dx * dx + dy * dy
}

function pickDisplay(
  saved: WindowBoundsState,
  displays: DisplayInfo[],
  primaryDisplay: DisplayInfo
): DisplayInfo {
  if (displays.length === 0) return primaryDisplay

  if (isFiniteNumber(saved.displayId)) {
    const byId = displays.find((d) => d.id === saved.displayId)
    if (byId) return byId
  }

  if (isFiniteNumber(saved.x) && isFiniteNumber(saved.y)) {
    const rect: Rect = {
      x: saved.x,
      y: saved.y,
      width: saved.width,
      height: saved.height
    }
    let bestOverlap = 0
    let bestDisplay: DisplayInfo | null = null
    for (const display of displays) {
      const overlap = intersectionArea(rect, display.workArea)
      if (overlap > bestOverlap) {
        bestOverlap = overlap
        bestDisplay = display
      }
    }
    if (bestDisplay) return bestDisplay

    let nearest = primaryDisplay
    let nearestDist = centerDistanceSq(rect, primaryDisplay.workArea)
    for (const display of displays) {
      const dist = centerDistanceSq(rect, display.workArea)
      if (dist < nearestDist) {
        nearestDist = dist
        nearest = display
      }
    }
    return nearest
  }

  return primaryDisplay
}

export function clampWindowBounds(
  saved: Partial<WindowBoundsState> | null | undefined,
  displays: DisplayInfo[],
  primaryDisplay: DisplayInfo,
  minSize: { width: number; height: number } = { width: 860, height: 560 },
  defaults: { width: number; height: number } = DEFAULT_MAIN_SIZE
): ClampedWindowState {
  const normalized: WindowBoundsState = {
    x: isFiniteNumber(saved?.x) ? saved.x : undefined,
    y: isFiniteNumber(saved?.y) ? saved.y : undefined,
    width: isFiniteNumber(saved?.width) && saved.width > 0 ? Math.round(saved.width) : defaults.width,
    height: isFiniteNumber(saved?.height) && saved.height > 0 ? Math.round(saved.height) : defaults.height,
    isMaximized: Boolean(saved?.isMaximized),
    displayId: isFiniteNumber(saved?.displayId) ? saved.displayId : undefined
  }

  const target = pickDisplay(normalized, displays, primaryDisplay)
  const area = target.workArea

  const maxW = Math.max(1, Math.round(area.width))
  const maxH = Math.max(1, Math.round(area.height))
  const minW = Math.min(Math.round(minSize.width), maxW)
  const minH = Math.min(Math.round(minSize.height), maxH)

  const width = clamp(normalized.width, minW, maxW)
  const height = clamp(normalized.height, minH, maxH)

  const hasPosition = isFiniteNumber(normalized.x) && isFiniteNumber(normalized.y)
  const x = hasPosition
    ? clamp(Math.round(normalized.x!), Math.round(area.x), Math.round(area.x + area.width - width))
    : Math.round(area.x + (area.width - width) / 2)
  const y = hasPosition
    ? clamp(Math.round(normalized.y!), Math.round(area.y), Math.round(area.y + area.height - height))
    : Math.round(area.y + (area.height - height) / 2)

  return {
    x,
    y,
    width,
    height,
    isMaximized: normalized.isMaximized,
    displayId: target.id
  }
}

export function isWindowOffScreen(rect: Rect, displays: DisplayInfo[]): boolean {
  if (displays.length === 0) return false
  // Consider visible if at least a reasonable 80x40 grab area intersects some display workArea.
  for (const display of displays) {
    const area = display.workArea
    const xOverlap = Math.min(rect.x + rect.width, area.x + area.width) - Math.max(rect.x, area.x)
    const yOverlap = Math.min(rect.y + rect.height, area.y + area.height) - Math.max(rect.y, area.y)
    if (xOverlap >= Math.min(80, rect.width) && yOverlap >= Math.min(40, rect.height)) {
      return false
    }
  }
  return true
}

function sanitizeBounds(
  value: unknown,
  defaults: { width: number; height: number }
): WindowBoundsState {
  const input = (value && typeof value === 'object' ? value : {}) as Partial<WindowBoundsState>
  const state: WindowBoundsState = {
    width: isFiniteNumber(input.width) && input.width > 0 ? Math.round(input.width) : defaults.width,
    height: isFiniteNumber(input.height) && input.height > 0 ? Math.round(input.height) : defaults.height,
    isMaximized: Boolean(input.isMaximized)
  }
  if (isFiniteNumber(input.x)) state.x = Math.round(input.x)
  if (isFiniteNumber(input.y)) state.y = Math.round(input.y)
  if (isFiniteNumber(input.displayId)) state.displayId = input.displayId
  return state
}

export function parseWindowState(raw: string | null | undefined): PersistedWindowState {
  let parsed: Record<string, unknown> = {}
  try {
    const next = JSON.parse(raw || '{}')
    if (next && typeof next === 'object' && !Array.isArray(next)) {
      parsed = next as Record<string, unknown>
    }
  } catch {
    // Corrupted window state must never prevent launching.
  }

  const main = sanitizeBounds(parsed.main, DEFAULT_MAIN_SIZE)
  const detached: DetachedWindowState[] = []
  const seen = new Set<string>()
  if (Array.isArray(parsed.detached)) {
    for (const item of parsed.detached) {
      if (!item || typeof item !== 'object') continue
      const candidate = item as Record<string, unknown>
      if (typeof candidate.noteId !== 'string' || !candidate.noteId || seen.has(candidate.noteId)) {
        continue
      }
      seen.add(candidate.noteId)
      detached.push({
        noteId: candidate.noteId,
        ...sanitizeBounds(candidate, DEFAULT_DETACHED_SIZE)
      })
    }
  }

  return { main, detached }
}

export async function loadWindowState(filePath: string): Promise<PersistedWindowState> {
  try {
    const raw = await readFile(filePath, 'utf8')
    return parseWindowState(raw)
  } catch {
    return parseWindowState(null)
  }
}

export async function saveWindowState(
  filePath: string,
  state: PersistedWindowState
): Promise<void> {
  const { replaceFile } = await import('./atomic-file')
  await mkdir(dirname(filePath), { recursive: true })
  const payload = JSON.stringify(state, null, 2)
  await replaceFile(filePath, async (temporary) => {
    await writeFile(temporary, payload, 'utf8')
  })
}
