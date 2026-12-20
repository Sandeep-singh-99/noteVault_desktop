import assert from 'node:assert/strict'
import { test } from 'node:test'

const {
  collectNodeHandleMap,
  extractColumns,
  extractEnumValues,
  extractIndexColumns,
  getNodeTitle,
  isNoSqlNode,
  normalizeEdgeType,
  normalizeNodeType,
  parseCardinality,
  resolveEdgeHandles,
  resolveEdgeKind
} = (await import(
  new URL('./archflow-viewer-helpers.ts', import.meta.url).href
)) as typeof import('./archflow-viewer-helpers')

test('normalizeNodeType and normalizeEdgeType map known and unknown types safely', () => {
  assert.equal(normalizeNodeType('sql_table'), 'table')
  assert.equal(normalizeNodeType('nosqlCollection'), 'table')
  assert.equal(normalizeNodeType('enumNode'), 'enum')
  assert.equal(normalizeNodeType('indexNode'), 'index')
  assert.equal(normalizeNodeType('virtualView'), 'view')
  assert.equal(normalizeNodeType('bounded_context'), 'domain')
  assert.equal(normalizeNodeType('sticky-note'), 'fallback')
  assert.equal(normalizeNodeType(undefined, { columns: [] }), 'table')

  assert.equal(normalizeEdgeType('crowsFoot'), 'crowsfoot')
  assert.equal(normalizeEdgeType(undefined, { cardinality: '1:N' }), 'crowsfoot')
  assert.equal(normalizeEdgeType('custom-arrow'), 'fallback')
})

test('extractColumns handles SQL columns and nested NoSQL fields', () => {
  const cols = extractColumns({
    fields: [
      { id: 'c1', name: '_id', type: 'ObjectId', pk: true },
      {
        name: 'profile',
        type: 'object',
        required: true,
        fields: [{ name: 'email', type: 'string', unique: true }]
      }
    ]
  })
  assert.equal(cols.length, 2)
  assert.equal(cols[0].isPrimaryKey, true)
  assert.equal(cols[1].isNullable, false)
  assert.equal(cols[1].nestedFields[0].name, 'email')
  assert.equal(cols[1].nestedFields[0].isUnique, true)
})

test('extractEnumValues, getNodeTitle, isNoSqlNode, and parseCardinality work', () => {
  assert.deepEqual(
    extractEnumValues({ values: ['PENDING', { name: 'PAID' }, { label: 'FAILED' }] }),
    ['PENDING', 'PAID', 'FAILED']
  )
  assert.equal(getNodeTitle('n1', { tableName: 'invoices' }), 'invoices')
  assert.equal(isNoSqlNode('collection', {}, 'sql'), true)
  assert.equal(isNoSqlNode('table', {}, 'postgresql'), false)

  assert.deepEqual(parseCardinality({ label: '1:N' }), {
    sourceEnd: 'one',
    targetEnd: 'many',
    label: '1:N'
  })
  assert.deepEqual(
    parseCardinality({ data: { sourceCardinality: 'zero-or-one', targetCardinality: 'one-or-many' } }),
    { sourceEnd: 'zero-or-one', targetEnd: 'one-or-many', label: undefined }
  )
  assert.deepEqual(
    extractIndexColumns({ indexedColumns: ['email', { name: 'owner_id', order: 'asc' }] }),
    ['email', 'owner_id ASC']
  )
  assert.equal(resolveEdgeKind('index', 'INDEX'), 'index')
  assert.equal(resolveEdgeKind(undefined, 'TYPE'), 'type')
  assert.equal(resolveEdgeKind('crowsfoot', '1:N'), 'relationship')
})

test('collectNodeHandleMap collects distinct source and target handles per node', () => {
  const map = collectNodeHandleMap([
    { id: 'e1', source: 'a', target: 'b', sourceHandle: 'col1', targetHandle: 'col2' },
    { id: 'e2', source: 'a', target: 'b', sourceHandle: 'col1', targetHandle: 'col3' }
  ])
  assert.deepEqual(map.get('a')?.sources, ['col1'])
  assert.deepEqual(map.get('b')?.targets, ['col2', 'col3'])
})

test('resolveEdgeHandles chooses nearest left/right or top/bottom side from node positions', () => {
  const nodes = new Map([
    [
      'users',
      {
        id: 'users',
        type: 'table',
        position: { x: 200, y: 200 },
        data: { columns: [{ id: 'id', name: 'id', type: 'uuid' }] }
      }
    ],
    [
      'orders',
      {
        id: 'orders',
        type: 'table',
        position: { x: 600, y: 200 },
        data: { columns: [{ id: 'user_id', name: 'user_id', type: 'uuid' }] }
      }
    ],
    [
      'idx_users_email',
      {
        id: 'idx_users_email',
        type: 'index',
        position: { x: 210, y: 0 },
        data: { label: 'idx_users_email' }
      }
    ]
  ])

  const fk = resolveEdgeHandles(
    { id: 'e1', source: 'orders', target: 'users', sourceHandle: 'user_id', targetHandle: 'id' },
    nodes
  )
  assert.equal(fk.sourceSide, 'left')
  assert.equal(fk.targetSide, 'right')
  assert.equal(fk.sourceHandle, 'user_id::source-left')
  assert.equal(fk.targetHandle, 'id::target-right')

  const idx = resolveEdgeHandles(
    { id: 'e2', source: 'idx_users_email', target: 'users', type: 'index' },
    nodes
  )
  assert.equal(idx.sourceSide, 'bottom')
  assert.equal(idx.targetSide, 'top')
})
