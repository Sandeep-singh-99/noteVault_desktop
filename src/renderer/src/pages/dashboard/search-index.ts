import type { Note } from './notes'

export interface SearchHit {
  note: Note
  score: number
  snippet?: string
}

export interface SearchOptions {
  limit?: number
  folderTitles?: ReadonlyMap<string, string>
}

interface IndexedEntry {
  note: Note
  nameLower: string
  tagsLower: string
  folderLower: string
  bodySearch: string
  tokens: Set<string>
}

const TOKEN_RE = /[\p{L}\p{N}_]+/gu
const DATA_URI_RE = /data:[\w.+/-]+;base64,[a-z0-9+/=]*/gi
const MAX_INDEXED_BODY_CHARS = 65_536
const MAX_PREFIX_EXPANSIONS = 64

function sanitizeForSearch(text: string): string {
  if (!text) return ''
  const bounded = text.length > MAX_INDEXED_BODY_CHARS ? text.slice(0, MAX_INDEXED_BODY_CHARS) : text
  if (!bounded.includes('data:')) return bounded.toLowerCase()
  return bounded.replace(DATA_URI_RE, ' ').toLowerCase()
}

function tokenize(text: string): Set<string> {
  const tokens = new Set<string>()
  if (!text) return tokens
  TOKEN_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = TOKEN_RE.exec(text)) !== null) {
    const token = match[0]
    if (token.length > 0 && token.length <= 64) {
      tokens.add(token)
    }
  }
  return tokens
}

function extractSnippet(bodyLower: string, rawBody: string, term: string): string | undefined {
  if (!term || !bodyLower) return undefined
  const idx = bodyLower.indexOf(term)
  if (idx < 0) return undefined
  const start = Math.max(0, idx - 36)
  const end = Math.min(rawBody.length, idx + term.length + 72)
  const raw = rawBody
    .slice(start, end)
    .replace(DATA_URI_RE, '[media]')
    .replace(/\s+/g, ' ')
    .trim()
  if (!raw) return undefined
  return `${start > 0 ? '…' : ''}${raw}${end < rawBody.length ? '…' : ''}`
}

/**
 * Incremental in-memory full-text search index for vault notes.
 * Only re-tokenizes notes whose object reference or folder title changed,
 * keeping search instant for vaults with thousands of notes.
 */
export class VaultSearchIndex {
  private entries = new Map<string, IndexedEntry>()
  private postings = new Map<string, Set<string>>()
  private sortedTokens: string[] | null = null

  get size(): number {
    return this.entries.size
  }

  private removeEntry(id: string, entry: IndexedEntry): void {
    for (const token of entry.tokens) {
      const ids = this.postings.get(token)
      if (!ids) continue
      ids.delete(id)
      if (ids.size === 0) {
        this.postings.delete(token)
        this.sortedTokens = null
      }
    }
    this.entries.delete(id)
  }

  private indexNote(note: Note, folderTitle: string): void {
    const nameLower = (note.fileName ?? note.title).toLowerCase()
    const tagsLower = note.tags.join(' ').toLowerCase()
    const folderLower = folderTitle.toLowerCase()
    const bodySearch = sanitizeForSearch(note.body)
    const tokens = new Set<string>()
    for (const t of tokenize(nameLower)) tokens.add(t)
    for (const t of tokenize(tagsLower)) tokens.add(t)
    for (const t of tokenize(folderLower)) tokens.add(t)
    for (const t of tokenize(bodySearch)) tokens.add(t)

    this.entries.set(note.id, {
      note,
      nameLower,
      tagsLower,
      folderLower,
      bodySearch,
      tokens
    })

    for (const token of tokens) {
      let ids = this.postings.get(token)
      if (!ids) {
        ids = new Set<string>()
        this.postings.set(token, ids)
        this.sortedTokens = null
      }
      ids.add(note.id)
    }
  }

  /** Incrementally syncs active (non-trashed) notes into the index. */
  sync(notes: readonly Note[], folderTitles?: ReadonlyMap<string, string>): void {
    const seen = new Set<string>()
    for (const note of notes) {
      if (note.trashed) continue
      seen.add(note.id)
      const folderTitle = note.folder ? (folderTitles?.get(note.folder) ?? '') : ''
      const existing = this.entries.get(note.id)
      if (
        existing &&
        existing.note === note &&
        existing.folderLower === folderTitle.toLowerCase()
      ) {
        continue
      }
      if (existing) {
        this.removeEntry(note.id, existing)
      }
      this.indexNote(note, folderTitle)
    }

    if (this.entries.size !== seen.size) {
      for (const [id, entry] of this.entries) {
        if (!seen.has(id)) {
          this.removeEntry(id, entry)
        }
      }
    }
  }

  private getSortedTokens(): string[] {
    if (!this.sortedTokens) {
      this.sortedTokens = Array.from(this.postings.keys()).sort()
    }
    return this.sortedTokens
  }

  private idsMatchingPrefix(prefix: string): Set<string> {
    const result = new Set<string>()
    const exact = this.postings.get(prefix)
    if (exact) {
      for (const id of exact) result.add(id)
    }
    if (prefix.length < 2) return result

    const sorted = this.getSortedTokens()
    let lo = 0
    let hi = sorted.length
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (sorted[mid] < prefix) lo = mid + 1
      else hi = mid
    }
    let expansions = 0
    for (let i = lo; i < sorted.length && expansions < MAX_PREFIX_EXPANSIONS; i++) {
      const tok = sorted[i]
      if (!tok.startsWith(prefix)) break
      if (tok === prefix) continue
      expansions++
      const ids = this.postings.get(tok)
      if (ids) {
        for (const id of ids) result.add(id)
      }
    }
    return result
  }

  /** Returns matching note IDs for a query string. Fast path for filtering lists. */
  matchIds(query: string): Set<string> {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return new Set(this.entries.keys())
    const terms = Array.from(tokenize(trimmed))
    if (terms.length === 0) {
      const matches = new Set<string>()
      for (const [id, entry] of this.entries) {
        if (
          entry.nameLower.includes(trimmed) ||
          entry.tagsLower.includes(trimmed) ||
          entry.folderLower.includes(trimmed) ||
          entry.bodySearch.includes(trimmed)
        ) {
          matches.add(id)
        }
      }
      return matches
    }

    // Intersect posting sets smallest-first.
    let candidates: Set<string> | null = null
    for (const term of terms) {
      const matched = this.idsMatchingPrefix(term)
      if (matched.size === 0) return new Set()
      if (candidates === null) {
        candidates = matched
      } else {
        const next = new Set<string>()
        const [small, large] = candidates.size <= matched.size ? [candidates, matched] : [matched, candidates]
        for (const id of small) {
          if (large.has(id)) next.add(id)
        }
        if (next.size === 0) return next
        candidates = next
      }
    }

    // If the query contains punctuation (e.g. ".env" or "foo-bar"), verify substring on candidates.
    const needsSubstringCheck = /[^\p{L}\p{N}_\s]/u.test(trimmed)
    if (needsSubstringCheck && candidates) {
      for (const id of candidates) {
        const entry = this.entries.get(id)
        if (!entry) {
          candidates.delete(id)
          continue
        }
        if (
          !entry.nameLower.includes(trimmed) &&
          !entry.tagsLower.includes(trimmed) &&
          !entry.folderLower.includes(trimmed) &&
          !entry.bodySearch.includes(trimmed)
        ) {
          candidates.delete(id)
        }
      }
    }

    return candidates ?? new Set()
  }

  /** Searches the index and returns ranked results with optional body snippets. */
  search(query: string, limit = 40): SearchHit[] {
    const trimmed = query.trim().toLowerCase()
    if (!trimmed) return []

    const terms = Array.from(tokenize(trimmed))
    const ids = this.matchIds(trimmed)
    if (ids.size === 0) return []

    const primaryTerm = terms[0] ?? trimmed
    const hits: SearchHit[] = []

    for (const id of ids) {
      const entry = this.entries.get(id)
      if (!entry) continue

      let score = 0
      if (entry.nameLower === trimmed) score += 100
      else if (entry.nameLower.startsWith(trimmed)) score += 60
      else if (entry.nameLower.includes(trimmed)) score += 40

      for (const term of terms) {
        if (entry.nameLower.includes(term)) score += 15
        if (entry.tagsLower.includes(term)) score += 10
        if (entry.folderLower.includes(term)) score += 6
        if (entry.bodySearch.includes(term)) score += 3
      }

      if (entry.bodySearch.includes(trimmed)) score += 12

      const nameMatches = entry.nameLower.includes(primaryTerm)
      const snippet = !nameMatches
        ? extractSnippet(entry.bodySearch, entry.note.body.slice(0, MAX_INDEXED_BODY_CHARS), primaryTerm)
        : undefined

      hits.push({ note: entry.note, score, snippet })
    }

    hits.sort((a, b) => b.score - a.score || b.note.updatedAt - a.note.updatedAt)
    return hits.length > limit ? hits.slice(0, limit) : hits
  }

  clear(): void {
    this.entries.clear()
    this.postings.clear()
    this.sortedTokens = null
  }
}
