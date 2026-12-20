import assert from 'node:assert/strict'
import { test } from 'node:test'

const {
  buildArchFlowShareFetchUrls,
  createDefaultArchFlowDocument,
  parseArchFlowDocument,
  safeParseArchFlowDocument,
  serializeArchFlowDocument,
  validateHttpUrl
} = (await import(new URL('./archflow.ts', import.meta.url).href)) as typeof import('./archflow')

test('parseArchFlowDocument parses a valid document with optional metadata', () => {
  const doc = parseArchFlowDocument(
    JSON.stringify({
      type: 'archflow',
      version: 1,
      projectName: '  Commerce Core  ',
      schemaType: 'postgresql',
      shareUrl: 'https://archflow.app/share/abc123',
      studioUrl: 'https://archflow.app/studio/abc123',
      syncedAt: '2026-12-20T05:00:00.000Z',
      exportedAt: '2026-12-20T04:55:00.000Z',
      viewport: { x: 10, y: -20, zoom: 0.85 },
      nodes: [
        {
          id: 'users',
          type: 'table',
          position: { x: 100, y: 120 },
          data: { label: 'users', columns: [{ name: 'id', type: 'uuid', isPrimaryKey: true }] }
        }
      ],
      edges: [
        {
          id: 'e1',
          source: 'orders',
          target: 'users',
          type: 'crowsfoot',
          label: 'N:1'
        }
      ]
    })
  )

  assert.equal(doc.type, 'archflow')
  assert.equal(doc.version, 1)
  assert.equal(doc.projectName, 'Commerce Core')
  assert.equal(doc.schemaType, 'postgresql')
  assert.equal(doc.nodes.length, 1)
  assert.equal(doc.edges.length, 1)
  assert.deepEqual(doc.viewport, { x: 10, y: -20, zoom: 0.85 })
})

test('parseArchFlowDocument rejects malformed JSON and invalid schemas cleanly', () => {
  assert.throws(() => parseArchFlowDocument(''), /empty/i)
  assert.throws(() => parseArchFlowDocument('{bad json'), /not valid JSON/i)
  assert.throws(() => parseArchFlowDocument('[]'), /expected a JSON object/i)

  assert.throws(
    () =>
      parseArchFlowDocument({
        type: 'excalidraw',
        version: 1,
        projectName: 'X',
        nodes: [],
        edges: []
      }),
    /"type" to be "archflow"/
  )

  assert.throws(
    () =>
      parseArchFlowDocument({
        type: 'archflow',
        version: 2,
        projectName: 'X',
        nodes: [],
        edges: []
      }),
    /version/i
  )

  assert.throws(
    () =>
      parseArchFlowDocument({
        type: 'archflow',
        version: 1,
        projectName: '   ',
        nodes: [],
        edges: []
      }),
    /projectName/
  )

  assert.throws(
    () =>
      parseArchFlowDocument({
        type: 'archflow',
        version: 1,
        projectName: 'X',
        nodes: 'not-array',
        edges: []
      }),
    /"nodes" must be an array/
  )

  assert.throws(
    () =>
      parseArchFlowDocument({
        type: 'archflow',
        version: 1,
        projectName: 'X',
        nodes: [{ id: 'n1', position: { x: Number.NaN, y: 0 }, data: {} }],
        edges: []
      }),
    /finite numeric x and y/
  )

  assert.throws(
    () =>
      parseArchFlowDocument({
        type: 'archflow',
        version: 1,
        projectName: 'X',
        nodes: [],
        edges: [{ id: 'e1', source: '', target: 't2' }]
      }),
    /"source" must be a non-empty string/
  )

  assert.throws(
    () =>
      parseArchFlowDocument({
        type: 'archflow',
        version: 1,
        projectName: 'X',
        shareUrl: 'javascript:alert(1)',
        nodes: [],
        edges: []
      }),
    /shareUrl/
  )

  const res = safeParseArchFlowDocument('not-json')
  assert.equal(res.ok, false)
  if (!res.ok) assert.match(res.error, /valid JSON/i)
})

test('createDefaultArchFlowDocument and serializeArchFlowDocument round-trip cleanly', () => {
  const doc = createDefaultArchFlowDocument('Billing.archflow')
  assert.equal(doc.projectName, 'Billing')
  const parsed = parseArchFlowDocument(serializeArchFlowDocument(doc))
  assert.deepEqual(parsed, doc)
})

test('validateHttpUrl and buildArchFlowShareFetchUrls enforce http/https and handle share variants', () => {
  assert.throws(() => validateHttpUrl('file:///C:/secret.json'), /http:\/\/ and https:\/\//)
  assert.throws(() => validateHttpUrl('not a url'), /valid http/i)

  assert.deepEqual(buildArchFlowShareFetchUrls('https://archflow.dev/api/share/s_123'), [
    'https://archflow.dev/api/share/s_123'
  ])

  assert.deepEqual(buildArchFlowShareFetchUrls('https://archflow.dev/share/s_123'), [
    'https://archflow.dev/share/s_123?format=json',
    'https://archflow.dev/api/share/s_123',
    'https://archflow.dev/share/s_123'
  ])
})
