/**
 * Cross-platform path normalization used for comparing user-selected files and folders.
 * Lowercases paths on Windows (or when a Windows drive prefix is present so tests behave consistently).
 */
export function normalizePath(value: string): string {
  const cleaned = value.trim().replace(/[\\/]+$/, '').replace(/\\/g, '/')
  return /^[a-z]:/i.test(cleaned) ? cleaned.toLowerCase() : cleaned
}

export function isSamePath(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return false
  return normalizePath(a) === normalizePath(b)
}

export function isInsideFolder(
  filePath: string | undefined,
  folderPath: string | undefined
): boolean {
  if (!filePath || !folderPath) return false
  const root = normalizePath(folderPath)
  const target = normalizePath(filePath)
  if (!root || !target) return false
  return target.startsWith(`${root}/`)
}

export function isInsideAnyFolder(
  filePath: string | undefined,
  folderPaths: readonly string[]
): boolean {
  if (!filePath || folderPaths.length === 0) return false
  return folderPaths.some((folder) => isInsideFolder(filePath, folder))
}

export interface RemovableNoteCandidate {
  id: string
  externalPath?: string
  sourcePath?: string
  externalEdited?: boolean
}

export interface FolderRemovePartition<T extends RemovableNoteCandidate> {
  kept: T[]
  removedIds: Set<string>
  removedPaths: string[]
  preservedEditedDocx: number
  preservedUnsaved: number
  preservedDetached: number
}

/**
 * Splits notes when an opened folder is removed from the sidebar:
 * - Removes clean linked notes inside the folder so they do not spill into Files root.
 * - Preserves edited Word copies, detached windows, and (when the folder still exists)
 *   files with pending/failed external writes.
 */
export function partitionNotesOnFolderRemove<T extends RemovableNoteCandidate>(
  notes: readonly T[],
  folderPath: string,
  options: {
    detachedIds?: ReadonlySet<string>
    saveStatus?: Readonly<Record<string, 'pending' | 'saved' | 'failed'>>
    folderMissing?: boolean
  } = {}
): FolderRemovePartition<T> {
  const kept: T[] = []
  const removedIds = new Set<string>()
  const removedPaths: string[] = []
  let preservedEditedDocx = 0
  let preservedUnsaved = 0
  let preservedDetached = 0

  const normalizedStatus = new Map<string, 'pending' | 'saved' | 'failed'>()
  if (options.saveStatus) {
    for (const [path, state] of Object.entries(options.saveStatus)) {
      normalizedStatus.set(normalizePath(path), state)
    }
  }

  for (const note of notes) {
    const originPath = note.externalPath ?? note.sourcePath
    if (!isInsideFolder(originPath, folderPath)) {
      kept.push(note)
      continue
    }
    if (options.detachedIds?.has(note.id)) {
      preservedDetached++
      kept.push(note)
      continue
    }
    const status = note.externalPath
      ? normalizedStatus.get(normalizePath(note.externalPath))
      : undefined
    if (!options.folderMissing && (status === 'pending' || status === 'failed')) {
      preservedUnsaved++
      kept.push(note)
      continue
    }
    if (note.externalEdited && note.externalPath?.toLowerCase().endsWith('.docx')) {
      preservedEditedDocx++
      kept.push(note)
      continue
    }
    removedIds.add(note.id)
    if (note.externalPath) removedPaths.push(note.externalPath)
  }

  return {
    kept,
    removedIds,
    removedPaths,
    preservedEditedDocx,
    preservedUnsaved,
    preservedDetached
  }
}
