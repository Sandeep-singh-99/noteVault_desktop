export const MAX_VISIBLE_DRAWINGS = 6

export function drawingElementCount(body: string): number {
  if (!body) return 0
  try {
    const scene = JSON.parse(body)
    if (!Array.isArray(scene?.elements)) return 0
    return scene.elements.filter((el: { isDeleted?: boolean } | null) => el && !el.isDeleted)
      .length
  } catch {
    return 0
  }
}

export function selectVisibleDrawings<
  T extends { id: string; title: string; fileName?: string; tags?: string[]; updatedAt?: number }
>(
  drawings: T[],
  query: string,
  limit = MAX_VISIBLE_DRAWINGS
): { visible: T[]; totalMatches: number } {
  const term = query.trim().toLowerCase()
  const matches = term
    ? drawings.filter((note) =>
        `${note.title} ${note.fileName ?? ''} ${(note.tags ?? []).join(' ')}`
          .toLowerCase()
          .includes(term)
      )
    : drawings
  return {
    visible: matches.slice(0, limit),
    totalMatches: matches.length
  }
}
