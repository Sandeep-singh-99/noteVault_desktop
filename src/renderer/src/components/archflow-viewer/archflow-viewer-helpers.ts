import type { ArchFlowColumn, ArchFlowEdge, ArchFlowNode } from '../../../../shared/archflow'

export type ArchFlowNormalizedNodeType = 'table' | 'enum' | 'view' | 'index' | 'domain' | 'fallback'
export type ArchFlowNormalizedEdgeType = 'crowsfoot' | 'fallback'
export type ArchFlowEdgeKind = 'relationship' | 'type' | 'index' | 'view'
export type CardinalityEnd =
  | 'one'
  | 'many'
  | 'zero-or-one'
  | 'zero-or-many'
  | 'one-or-many'
  | 'none'

export interface NormalizedColumn {
  id?: string
  name: string
  type: string
  isPrimaryKey: boolean
  isForeignKey: boolean
  isUnique: boolean
  isNullable: boolean
  isIndexed: boolean
  defaultValue?: string
  comment?: string
  references?: string
  nestedFields: NormalizedColumn[]
}

export interface ParsedCardinality {
  sourceEnd: CardinalityEnd
  targetEnd: CardinalityEnd
  label?: string
}

export function normalizeNodeType(
  rawType?: string,
  data?: Record<string, unknown>
): ArchFlowNormalizedNodeType {
  const key = (rawType ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '')
  if (
    key === 'table' ||
    key === 'sqltable' ||
    key === 'tablenode' ||
    key === 'entity' ||
    key === 'collection' ||
    key === 'nosqlcollection' ||
    key === 'document' ||
    key === 'model'
  ) {
    return 'table'
  }
  if (key === 'enum' || key === 'enumnode') return 'enum'
  if (key === 'index' || key === 'indexnode' || key === 'dbindex') return 'index'
  if (key === 'view' || key === 'viewnode' || key === 'materializedview' || key === 'virtualview') {
    return 'view'
  }
  if (
    key === 'domain' ||
    key === 'domainnode' ||
    key === 'group' ||
    key === 'schema' ||
    key === 'container' ||
    key === 'boundedcontext'
  ) {
    return 'domain'
  }
  if (!key && data) {
    if (Array.isArray(data.columns) || Array.isArray(data.fields) || Array.isArray(data.attributes)) {
      return 'table'
    }
    if (Array.isArray(data.values) || Array.isArray(data.members)) {
      return 'enum'
    }
    if (typeof data.indexName === 'string' || typeof data.tableName === 'string' && Array.isArray(data.indexedColumns)) {
      return 'index'
    }
  }
  return 'fallback'
}

export function normalizeEdgeType(
  rawType?: string,
  data?: Record<string, unknown>
): ArchFlowNormalizedEdgeType {
  const key = (rawType ?? '').trim().toLowerCase().replace(/[\s_-]+/g, '')
  if (
    key === 'crowsfoot' ||
    key === 'relationship' ||
    key === 'relation' ||
    key === 'erd' ||
    key === 'reference' ||
    key === 'foreignkey' ||
    key === 'type' ||
    key === 'enum' ||
    key === 'index' ||
    key === 'view' ||
    key === 'smoothstep'
  ) {
    return 'crowsfoot'
  }
  if (
    !key &&
    data &&
    (typeof data.cardinality === 'string' ||
      typeof data.sourceCardinality === 'string' ||
      typeof data.targetCardinality === 'string' ||
      typeof data.relationship === 'string' ||
      typeof data.relationType === 'string')
  ) {
    return 'crowsfoot'
  }
  return 'fallback'
}

export function getNodeTitle(id: string, data: Record<string, unknown>): string {
  const keys = ['label', 'name', 'tableName', 'collectionName', 'viewName', 'enumName', 'title']
  for (const key of keys) {
    const val = data[key]
    if (typeof val === 'string' && val.trim()) return val.trim()
  }
  return id
}

export function isNoSqlNode(
  rawType?: string,
  data?: Record<string, unknown>,
  docSchemaType?: string
): boolean {
  const combined = [
    rawType,
    typeof data?.kind === 'string' ? data.kind : '',
    typeof data?.schemaType === 'string' ? data.schemaType : '',
    typeof data?.dialect === 'string' ? data.dialect : '',
    docSchemaType
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return /\b(nosql|collection|document|mongo|mongodb|dynamodb|firestore|couchdb|redis)\b/.test(
    combined
  )
}

function normalizeColumnItem(raw: unknown, index: number): NormalizedColumn | null {
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return null
    return {
      name: trimmed,
      type: 'any',
      isPrimaryKey: false,
      isForeignKey: false,
      isUnique: false,
      isNullable: true,
      isIndexed: false,
      nestedFields: []
    }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const col = raw as ArchFlowColumn
  const name =
    typeof col.name === 'string' && col.name.trim()
      ? col.name.trim()
      : typeof col.id === 'string' && col.id.trim()
        ? col.id.trim()
        : `field_${index + 1}`
  const type =
    typeof col.type === 'string' && col.type.trim()
      ? col.type.trim()
      : typeof col.dataType === 'string' && col.dataType.trim()
        ? col.dataType.trim()
        : 'unknown'
  const isPrimaryKey = Boolean(col.isPrimaryKey ?? col.primaryKey ?? col.pk)
  const isForeignKey = Boolean(col.isForeignKey ?? col.foreignKey ?? col.fk ?? col.references)
  const isUnique = Boolean(col.isUnique ?? col.unique)
  const isIndexed = Boolean(col.isIndexed ?? col.indexed ?? col.index)
  const requiredFlag = col.required ?? col.isRequired
  const nullableFlag = col.isNullable ?? col.nullable
  const isNullable =
    typeof requiredFlag === 'boolean'
      ? !requiredFlag
      : typeof nullableFlag === 'boolean'
        ? nullableFlag
        : !isPrimaryKey

  const defaultRaw = col.defaultValue ?? col.default
  const defaultValue =
    defaultRaw === undefined || defaultRaw === null ? undefined : String(defaultRaw)
  const commentRaw = col.comment ?? col.description
  const comment = typeof commentRaw === 'string' && commentRaw.trim() ? commentRaw.trim() : undefined

  let references: string | undefined
  if (typeof col.references === 'string' && col.references.trim()) {
    references = col.references.trim()
  } else if (col.references && typeof col.references === 'object') {
    const refTable = typeof col.references.table === 'string' ? col.references.table : ''
    const refCol = typeof col.references.column === 'string' ? col.references.column : ''
    if (refTable || refCol) references = refCol ? `${refTable}.${refCol}` : refTable
  }

  const rawNested = Array.isArray(col.fields)
    ? col.fields
    : Array.isArray(col.children)
      ? col.children
      : []
  const nestedFields = rawNested
    .map((child, idx) => normalizeColumnItem(child, idx))
    .filter((child): child is NormalizedColumn => child !== null)

  return {
    id: typeof col.id === 'string' && col.id.trim() ? col.id.trim() : undefined,
    name,
    type,
    isPrimaryKey,
    isForeignKey,
    isUnique,
    isNullable,
    isIndexed,
    defaultValue,
    comment,
    references,
    nestedFields
  }
}

export function extractColumns(data: Record<string, unknown>): NormalizedColumn[] {
  const rawList = Array.isArray(data.columns)
    ? data.columns
    : Array.isArray(data.fields)
      ? data.fields
      : Array.isArray(data.attributes)
        ? data.attributes
        : []
  return rawList
    .map((item, idx) => normalizeColumnItem(item, idx))
    .filter((col): col is NormalizedColumn => col !== null)
}

export function extractEnumValues(data: Record<string, unknown>): string[] {
  const rawList = Array.isArray(data.values)
    ? data.values
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.members)
        ? data.members
        : []
  const out: string[] = []
  for (const item of rawList) {
    if (typeof item === 'string' && item.trim()) {
      out.push(item.trim())
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      const rec = item as Record<string, unknown>
      const val = rec.name ?? rec.label ?? rec.value
      if (typeof val === 'string' && val.trim()) out.push(val.trim())
    }
  }
  return out
}

function parseSingleCardinalityToken(raw: unknown): CardinalityEnd | null {
  if (typeof raw !== 'string') return null
  const token = raw.trim().toLowerCase()
  if (!token) return null
  if (token === '1' || token === 'one' || token === '1..1' || token === 'only-one') return 'one'
  if (token === 'n' || token === 'm' || token === '*' || token === 'many') return 'many'
  if (token === '0..1' || token === '0-1' || token === 'zero-or-one' || token === 'optional-one') {
    return 'zero-or-one'
  }
  if (token === '0..*' || token === '0..n' || token === '0-n' || token === 'zero-or-many') {
    return 'zero-or-many'
  }
  if (token === '1..*' || token === '1..n' || token === '1-n' || token === 'one-or-many') {
    return 'one-or-many'
  }
  if (token === 'none') return 'none'
  return null
}

export function extractIndexColumns(data: Record<string, unknown>): string[] {
  const rawList = Array.isArray(data.indexedColumns)
    ? data.indexedColumns
    : Array.isArray(data.columns)
      ? data.columns
      : Array.isArray(data.fields)
        ? data.fields
        : []
  const out: string[] = []
  for (const item of rawList) {
    if (typeof item === 'string' && item.trim()) {
      out.push(item.trim())
    } else if (item && typeof item === 'object' && !Array.isArray(item)) {
      const rec = item as Record<string, unknown>
      const name = typeof rec.name === 'string' ? rec.name.trim() : typeof rec.column === 'string' ? rec.column.trim() : ''
      const order = typeof rec.order === 'string' ? rec.order.trim().toUpperCase() : typeof rec.direction === 'string' ? rec.direction.trim().toUpperCase() : ''
      if (name) out.push(order ? `${name} ${order}` : name)
    }
  }
  return out
}

export function resolveEdgeKind(
  rawType?: string,
  label?: string,
  data?: Record<string, unknown>
): ArchFlowEdgeKind {
  const combined = [
    rawType,
    label,
    typeof data?.kind === 'string' ? data.kind : '',
    typeof data?.edgeType === 'string' ? data.edgeType : '',
    typeof data?.relationKind === 'string' ? data.relationKind : ''
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  if (/\b(index|idx)\b/.test(combined)) return 'index'
  if (/\b(type|enum)\b/.test(combined)) return 'type'
  if (/\b(view|virtual)\b/.test(combined)) return 'view'
  return 'relationship'
}

export function parseCardinality(edge: Pick<ArchFlowEdge, 'label' | 'data'>): ParsedCardinality {
  const data = edge.data ?? {}
  const explicitSource = parseSingleCardinalityToken(data.sourceCardinality)
  const explicitTarget = parseSingleCardinalityToken(data.targetCardinality)
  const rawLabel =
    typeof edge.label === 'string' && edge.label.trim()
      ? edge.label.trim()
      : typeof data.label === 'string' && data.label.trim()
        ? data.label.trim()
        : typeof data.cardinality === 'string' && data.cardinality.trim()
          ? data.cardinality.trim()
          : undefined

  if (explicitSource || explicitTarget) {
    return {
      sourceEnd: explicitSource ?? 'one',
      targetEnd: explicitTarget ?? 'many',
      label: rawLabel
    }
  }

  const combined = String(
    data.cardinality ?? data.relationship ?? data.relationType ?? edge.label ?? ''
  )
    .trim()
    .toLowerCase()

  if (combined === 'one-to-one' || combined === '1:1' || combined === '1-1') {
    return { sourceEnd: 'one', targetEnd: 'one', label: rawLabel ?? '1:1' }
  }
  if (combined === 'one-to-many' || combined === '1:n' || combined === '1:m' || combined === '1-n') {
    return { sourceEnd: 'one', targetEnd: 'many', label: rawLabel ?? '1:N' }
  }
  if (combined === 'many-to-one' || combined === 'n:1' || combined === 'm:1' || combined === 'n-1') {
    return { sourceEnd: 'many', targetEnd: 'one', label: rawLabel ?? 'N:1' }
  }
  if (
    combined === 'many-to-many' ||
    combined === 'm:n' ||
    combined === 'n:m' ||
    combined === 'm:m' ||
    combined === 'n:n'
  ) {
    return { sourceEnd: 'many', targetEnd: 'many', label: rawLabel ?? 'M:N' }
  }

  if (combined.includes(':')) {
    const [left, right] = combined.split(':').map((s) => parseSingleCardinalityToken(s))
    if (left && right) {
      return { sourceEnd: left, targetEnd: right, label: rawLabel }
    }
  }

  return { sourceEnd: 'one', targetEnd: 'many', label: rawLabel }
}

export type HandleSide = 'left' | 'right' | 'top' | 'bottom'

export interface ResolvedEdgeHandles {
  sourceHandle: string
  targetHandle: string
  sourceSide: HandleSide
  targetSide: HandleSide
}

function detectExplicitHandleSide(handleId?: string | null): HandleSide | null {
  if (!handleId) return null
  const lower = handleId.trim().toLowerCase()
  if (lower === 'left' || /(?:^|[-_:])left$/.test(lower)) return 'left'
  if (lower === 'right' || /(?:^|[-_:])right$/.test(lower)) return 'right'
  if (lower === 'top' || /(?:^|[-_:])top$/.test(lower)) return 'top'
  if (lower === 'bottom' || /(?:^|[-_:])bottom$/.test(lower)) return 'bottom'
  return null
}

function matchColumnHandleKey(node: ArchFlowNode | undefined, rawHandle?: string | null): string | null {
  if (!node || !rawHandle) return null
  const cols = extractColumns(node.data)
  for (const col of cols) {
    const canonical = col.id ?? col.name
    if (rawHandle === col.id || rawHandle === col.name) return canonical
  }
  return null
}

export function resolveEdgeHandles(
  edge: ArchFlowEdge,
  nodeById: ReadonlyMap<string, ArchFlowNode>
): ResolvedEdgeHandles {
  const sourceNode = nodeById.get(edge.source)
  const targetNode = nodeById.get(edge.target)

  const sw = typeof sourceNode?.width === 'number' ? sourceNode.width : 260
  const sh = typeof sourceNode?.height === 'number' ? sourceNode.height : 180
  const tw = typeof targetNode?.width === 'number' ? targetNode.width : 260
  const th = typeof targetNode?.height === 'number' ? targetNode.height : 180

  const scx = (sourceNode?.position.x ?? 0) + sw / 2
  const scy = (sourceNode?.position.y ?? 0) + sh / 2
  const tcx = (targetNode?.position.x ?? 0) + tw / 2
  const tcy = (targetNode?.position.y ?? 0) + th / 2

  const dx = tcx - scx
  const dy = tcy - scy

  const explicitSourceSide = detectExplicitHandleSide(edge.sourceHandle)
  const explicitTargetSide = detectExplicitHandleSide(edge.targetHandle)

  const matchedSourceCol = matchColumnHandleKey(sourceNode, edge.sourceHandle)
  const matchedTargetCol = matchColumnHandleKey(targetNode, edge.targetHandle)

  const preferVertical =
    !matchedSourceCol &&
    !matchedTargetCol &&
    Math.abs(dy) > Math.abs(dx) * 1.15 &&
    Math.abs(dx) < 200

  const autoSourceSide: HandleSide = preferVertical
    ? dy >= 0
      ? 'bottom'
      : 'top'
    : dx >= 0
      ? 'right'
      : 'left'

  const autoTargetSide: HandleSide = preferVertical
    ? dy >= 0
      ? 'top'
      : 'bottom'
    : dx >= 0
      ? 'left'
      : 'right'

  const sourceSide = explicitSourceSide ?? autoSourceSide
  const targetSide = explicitTargetSide ?? autoTargetSide

  const sourceHandle = explicitSourceSide && edge.sourceHandle
    ? edge.sourceHandle
    : matchedSourceCol
      ? `${matchedSourceCol}::source-${sourceSide === 'top' || sourceSide === 'bottom' ? (dx >= 0 ? 'right' : 'left') : sourceSide}`
      : edge.sourceHandle
        ? `${edge.sourceHandle}::source-${sourceSide}`
        : `__node-source-${sourceSide}`

  const targetHandle = explicitTargetSide && edge.targetHandle
    ? edge.targetHandle
    : matchedTargetCol
      ? `${matchedTargetCol}::target-${targetSide === 'top' || targetSide === 'bottom' ? (dx >= 0 ? 'left' : 'right') : targetSide}`
      : edge.targetHandle
        ? `${edge.targetHandle}::target-${targetSide}`
        : `__node-target-${targetSide}`

  return { sourceHandle, targetHandle, sourceSide, targetSide }
}

export function inferHandleSideFromId(handleId: string, fallback: HandleSide): HandleSide {
  const explicit = detectExplicitHandleSide(handleId)
  if (explicit) return explicit
  if (handleId.includes('::')) {
    const tail = handleId.split('::').pop() ?? ''
    if (tail.endsWith('-left')) return 'left'
    if (tail.endsWith('-right')) return 'right'
    if (tail.endsWith('-top')) return 'top'
    if (tail.endsWith('-bottom')) return 'bottom'
  }
  return fallback
}

export function collectNodeHandleMap(
  edges: readonly ArchFlowEdge[],
  nodeById?: ReadonlyMap<string, ArchFlowNode>
): Map<string, { sources: string[]; targets: string[] }> {
  const map = new Map<string, { sources: Set<string>; targets: Set<string> }>()
  const ensure = (id: string) => {
    let entry = map.get(id)
    if (!entry) {
      entry = { sources: new Set<string>(), targets: new Set<string>() }
      map.set(id, entry)
    }
    return entry
  }

  for (const edge of edges) {
    const resolved = nodeById ? resolveEdgeHandles(edge, nodeById) : null
    const src = resolved?.sourceHandle ?? edge.sourceHandle
    const tgt = resolved?.targetHandle ?? edge.targetHandle
    if (src) ensure(edge.source).sources.add(src)
    if (tgt) ensure(edge.target).targets.add(tgt)
  }

  const out = new Map<string, { sources: string[]; targets: string[] }>()
  for (const [id, entry] of map) {
    out.set(id, {
      sources: Array.from(entry.sources),
      targets: Array.from(entry.targets)
    })
  }
  return out
}

export function getConnectedRelationshipSummary(
  nodeId: string,
  nodes: readonly ArchFlowNode[],
  edges: readonly ArchFlowEdge[]
): Array<{ edgeId: string; direction: 'outgoing' | 'incoming'; peerTitle: string; label?: string }> {
  const nodeTitles = new Map(nodes.map((n) => [n.id, getNodeTitle(n.id, n.data)]))
  const items: Array<{
    edgeId: string
    direction: 'outgoing' | 'incoming'
    peerTitle: string
    label?: string
  }> = []

  for (const edge of edges) {
    if (edge.source === nodeId) {
      items.push({
        edgeId: edge.id,
        direction: 'outgoing',
        peerTitle: nodeTitles.get(edge.target) ?? edge.target,
        label: parseCardinality(edge).label
      })
    } else if (edge.target === nodeId) {
      items.push({
        edgeId: edge.id,
        direction: 'incoming',
        peerTitle: nodeTitles.get(edge.source) ?? edge.source,
        label: parseCardinality(edge).label
      })
    }
  }
  return items
}
