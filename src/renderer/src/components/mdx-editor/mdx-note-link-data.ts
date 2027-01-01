export const MAX_VISIBLE_NOTES = 8

export function noteFileExt(fileName?: string): string {
  if (!fileName || !fileName.includes('.')) return 'mdx'
  return fileName.split('.').pop()?.toLowerCase() ?? 'mdx'
}

export function noteKindLabel(fileName?: string): string {
  const ext = noteFileExt(fileName)
  if (ext === 'excalidraw') return 'Board'
  if (ext === 'archflow') return 'Diagram'
  return ext.toUpperCase()
}

export function selectVisibleNotes<
  T extends { id: string; title: string; fileName?: string; tags?: string[]; updatedAt?: number }
>(
  notes: T[],
  query: string,
  limit = MAX_VISIBLE_NOTES
): { visible: T[]; totalMatches: number } {
  const term = query.trim().toLowerCase()
  const matches = term
    ? notes.filter((note) =>
        `${note.title} ${note.fileName ?? ''} ${(note.tags ?? []).join(' ')}`
          .toLowerCase()
          .includes(term)
      )
    : notes
  return {
    visible: matches.slice(0, limit),
    totalMatches: matches.length
  }
}
