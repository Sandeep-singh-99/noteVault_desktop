export interface ArchFlowViewport {
  x: number
  y: number
  zoom: number
}

export interface ArchFlowColumn {
  id?: string
  name: string
  type?: string
  dataType?: string
  isPrimaryKey?: boolean
  primaryKey?: boolean
  pk?: boolean
  isForeignKey?: boolean
  foreignKey?: boolean
  fk?: boolean
  isUnique?: boolean
  unique?: boolean
  isNullable?: boolean
  nullable?: boolean
  required?: boolean
  isRequired?: boolean
  isIndexed?: boolean
  indexed?: boolean
  index?: boolean
  defaultValue?: string
  default?: string
  comment?: string
  description?: string
  references?: string | { table?: string; column?: string }
  fields?: ArchFlowColumn[]
  children?: ArchFlowColumn[]
  [key: string]: unknown
}

export interface ArchFlowNode {
  id: string
  type?: string
  position: { x: number; y: number }
  data: Record<string, unknown>
  width?: number
  height?: number
  style?: Record<string, string | number>
  parentId?: string
  extent?: 'parent' | [[number, number], [number, number]]
  zIndex?: number
  hidden?: boolean
  [key: string]: unknown
}

export interface ArchFlowEdge {
  id: string
  source: string
  target: string
  sourceHandle?: string | null
  targetHandle?: string | null
  type?: string
  label?: string
  animated?: boolean
  data?: Record<string, unknown>
  style?: Record<string, string | number>
  markerStart?: unknown
  markerEnd?: unknown
  [key: string]: unknown
}

export interface ArchFlowDocument {
  type: 'archflow'
  version: 1
  projectName: string
  schemaType?: string
  shareUrl?: string
  studioUrl?: string
  syncedAt?: string | number
  exportedAt?: string | number
  viewport?: ArchFlowViewport
  nodes: ArchFlowNode[]
  edges: ArchFlowEdge[]
  [key: string]: unknown
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/**
 * Validate that a URL uses http: or https: and return its normalized string form.
 */
export function validateHttpUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) {
    throw new Error('Enter a valid http:// or https:// URL.')
  }
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    throw new Error('Enter a valid http:// or https:// URL.')
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http:// and https:// URLs are supported.')
  }
  return parsed.toString()
}

function validateOptionalUrl(value: unknown, fieldName: string): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string') {
    throw new Error(`Invalid ArchFlow document: "${fieldName}" must be a string URL.`)
  }
  if (!value.trim()) return undefined
  try {
    return validateHttpUrl(value)
  } catch {
    throw new Error(
      `Invalid ArchFlow document: "${fieldName}" must be a valid http:// or https:// URL.`
    )
  }
}

function validateOptionalTimestamp(value: unknown, fieldName: string): string | number | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value === 'string') return value
  if (isFiniteNumber(value)) return value
  throw new Error(
    `Invalid ArchFlow document: "${fieldName}" must be an ISO string or numeric timestamp.`
  )
}

function validateViewport(value: unknown): ArchFlowViewport | undefined {
  if (value === undefined || value === null) return undefined
  if (
    !isPlainObject(value) ||
    !isFiniteNumber(value.x) ||
    !isFiniteNumber(value.y) ||
    !isFiniteNumber(value.zoom) ||
    value.zoom <= 0
  ) {
    throw new Error(
      'Invalid ArchFlow document: "viewport" must include finite x, y, and positive zoom.'
    )
  }
  return { x: value.x, y: value.y, zoom: value.zoom }
}

function validateNode(raw: unknown, index: number): ArchFlowNode {
  if (!isPlainObject(raw)) {
    throw new Error(`Invalid ArchFlow node at index ${index}: expected an object.`)
  }
  if (typeof raw.id !== 'string' || !raw.id.trim()) {
    throw new Error(`Invalid ArchFlow node at index ${index}: "id" must be a non-empty string.`)
  }
  if (
    !isPlainObject(raw.position) ||
    !isFiniteNumber(raw.position.x) ||
    !isFiniteNumber(raw.position.y)
  ) {
    throw new Error(
      `Invalid ArchFlow node "${raw.id}": "position" must have finite numeric x and y.`
    )
  }
  if (raw.type !== undefined && typeof raw.type !== 'string') {
    throw new Error(`Invalid ArchFlow node "${raw.id}": "type" must be a string.`)
  }
  if (raw.data !== undefined && !isPlainObject(raw.data)) {
    throw new Error(`Invalid ArchFlow node "${raw.id}": "data" must be an object.`)
  }
  return {
    ...raw,
    id: raw.id,
    position: { x: raw.position.x, y: raw.position.y },
    data: isPlainObject(raw.data) ? raw.data : {}
  }
}

function validateEdge(raw: unknown, index: number): ArchFlowEdge {
  if (!isPlainObject(raw)) {
    throw new Error(`Invalid ArchFlow edge at index ${index}: expected an object.`)
  }
  if (typeof raw.id !== 'string' || !raw.id.trim()) {
    throw new Error(`Invalid ArchFlow edge at index ${index}: "id" must be a non-empty string.`)
  }
  if (typeof raw.source !== 'string' || !raw.source.trim()) {
    throw new Error(`Invalid ArchFlow edge "${raw.id}": "source" must be a non-empty string.`)
  }
  if (typeof raw.target !== 'string' || !raw.target.trim()) {
    throw new Error(`Invalid ArchFlow edge "${raw.id}": "target" must be a non-empty string.`)
  }
  if (
    raw.sourceHandle !== undefined &&
    raw.sourceHandle !== null &&
    typeof raw.sourceHandle !== 'string'
  ) {
    throw new Error(`Invalid ArchFlow edge "${raw.id}": "sourceHandle" must be a string or null.`)
  }
  if (
    raw.targetHandle !== undefined &&
    raw.targetHandle !== null &&
    typeof raw.targetHandle !== 'string'
  ) {
    throw new Error(`Invalid ArchFlow edge "${raw.id}": "targetHandle" must be a string or null.`)
  }
  if (raw.type !== undefined && typeof raw.type !== 'string') {
    throw new Error(`Invalid ArchFlow edge "${raw.id}": "type" must be a string.`)
  }
  if (raw.data !== undefined && !isPlainObject(raw.data)) {
    throw new Error(`Invalid ArchFlow edge "${raw.id}": "data" must be an object.`)
  }
  const label =
    raw.label === undefined || raw.label === null
      ? undefined
      : typeof raw.label === 'string'
        ? raw.label
        : isFiniteNumber(raw.label)
          ? String(raw.label)
          : (() => {
              throw new Error(`Invalid ArchFlow edge "${raw.id}": "label" must be a string.`)
            })()

  return {
    ...raw,
    id: raw.id,
    source: raw.source,
    target: raw.target,
    ...(label !== undefined ? { label } : {})
  }
}

/**
 * Parse and validate an `.archflow` document from JSON text or an already-parsed object.
 */
export function parseArchFlowDocument(input: string | unknown): ArchFlowDocument {
  let parsed: unknown = input
  if (typeof input === 'string') {
    if (!input.trim()) {
      throw new Error('ArchFlow file is empty.')
    }
    try {
      parsed = JSON.parse(input) as unknown
    } catch {
      throw new Error('Invalid ArchFlow JSON: file is not valid JSON.')
    }
  }

  if (!isPlainObject(parsed)) {
    throw new Error('Invalid ArchFlow document: expected a JSON object.')
  }
  if (parsed.type !== 'archflow') {
    throw new Error('Invalid ArchFlow document: expected "type" to be "archflow".')
  }
  if (parsed.version !== 1) {
    throw new Error('Unsupported ArchFlow version: expected "version" to be 1.')
  }
  if (typeof parsed.projectName !== 'string' || !parsed.projectName.trim()) {
    throw new Error('Invalid ArchFlow document: "projectName" must be a non-empty string.')
  }
  if (parsed.schemaType !== undefined && typeof parsed.schemaType !== 'string') {
    throw new Error('Invalid ArchFlow document: "schemaType" must be a string.')
  }
  if (!Array.isArray(parsed.nodes)) {
    throw new Error('Invalid ArchFlow document: "nodes" must be an array.')
  }
  if (!Array.isArray(parsed.edges)) {
    throw new Error('Invalid ArchFlow document: "edges" must be an array.')
  }

  const shareUrl = validateOptionalUrl(parsed.shareUrl, 'shareUrl')
  const studioUrl = validateOptionalUrl(parsed.studioUrl, 'studioUrl')
  const syncedAt = validateOptionalTimestamp(parsed.syncedAt, 'syncedAt')
  const exportedAt = validateOptionalTimestamp(parsed.exportedAt, 'exportedAt')
  const viewport = validateViewport(parsed.viewport)
  const nodes = parsed.nodes.map((node, index) => validateNode(node, index))
  const edges = parsed.edges.map((edge, index) => validateEdge(edge, index))

  const normalized: ArchFlowDocument = {
    ...parsed,
    type: 'archflow',
    version: 1,
    projectName: parsed.projectName.trim(),
    nodes,
    edges
  }
  if (shareUrl !== undefined) normalized.shareUrl = shareUrl
  else delete normalized.shareUrl
  if (studioUrl !== undefined) normalized.studioUrl = studioUrl
  else delete normalized.studioUrl
  if (syncedAt !== undefined) normalized.syncedAt = syncedAt
  if (exportedAt !== undefined) normalized.exportedAt = exportedAt
  if (viewport !== undefined) normalized.viewport = viewport

  return normalized
}

export function safeParseArchFlowDocument(
  input: string | unknown
): { ok: true; document: ArchFlowDocument } | { ok: false; error: string } {
  try {
    return { ok: true, document: parseArchFlowDocument(input) }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Invalid ArchFlow document.'
    }
  }
}

export function createDefaultArchFlowDocument(fileName?: string): ArchFlowDocument {
  const baseName = (fileName ?? '').replace(/\.archflow$/i, '').trim()
  return {
    type: 'archflow',
    version: 1,
    projectName: baseName || 'Untitled Schema',
    schemaType: 'sql',
    nodes: [],
    edges: []
  }
}

export function serializeArchFlowDocument(doc: ArchFlowDocument): string {
  return JSON.stringify(doc, null, 2)
}

/**
 * Build candidate JSON fetch URLs for an ArchFlow share link.
 * Supports direct `/api/share/<id>` endpoints as well as share page URLs via `?format=json`.
 */
export function buildArchFlowShareFetchUrls(rawUrl: string): string[] {
  const normalized = validateHttpUrl(rawUrl)
  const parsed = new URL(normalized)
  const candidates: string[] = []
  const add = (candidate: string): void => {
    if (!candidates.includes(candidate)) candidates.push(candidate)
  }

  if (parsed.pathname.includes('/api/share/') || parsed.searchParams.get('format') === 'json') {
    add(normalized)
    return candidates
  }

  const withFormat = new URL(normalized)
  withFormat.searchParams.set('format', 'json')
  add(withFormat.toString())

  const shareMatch = /^\/(?:share|s)\/([^/]+)\/?$/.exec(parsed.pathname)
  if (shareMatch) {
    add(`${parsed.origin}/api/share/${encodeURIComponent(decodeURIComponent(shareMatch[1]))}`)
  }

  add(normalized)
  return candidates
}
