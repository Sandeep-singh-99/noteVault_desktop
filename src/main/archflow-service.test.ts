import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { registerHooks } from 'node:module'
import { test } from 'node:test'

test('fetchArchFlowShare and openExternalUrl validate protocols and payloads', async (t) => {
  const mockElectron = `data:text/javascript,${encodeURIComponent(`
    export const handlers = new Map();
    export const ipcMain = { handle: (name, handler) => handlers.set(name, handler) };
    export const openedUrls = [];
    export const shell = { openExternal: async (url) => { openedUrls.push(url); } };
  `)}`
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === 'electron') return { url: mockElectron, shortCircuit: true }
      if (
        (specifier.startsWith('./') || specifier.startsWith('../')) &&
        !specifier.endsWith('.ts') &&
        context.parentURL?.includes('/src/')
      ) {
        return nextResolve(`${specifier}.ts`, context)
      }
      return nextResolve(specifier, context)
    }
  })
  t.after(() => hook.deregister())

  const { fetchArchFlowShare, openExternalUrl } = (await import(
    new URL('./archflow-service.ts', import.meta.url).href
  )) as typeof import('./archflow-service')

  const validDoc = {
    type: 'archflow',
    version: 1,
    projectName: 'Orders DB',
    schemaType: 'postgresql',
    studioUrl: 'https://archflow.app/studio/ord_1',
    nodes: [
      {
        id: 'orders',
        type: 'table',
        position: { x: 0, y: 0 },
        data: { label: 'orders', columns: [{ name: 'id', type: 'uuid', isPrimaryKey: true }] }
      }
    ],
    edges: []
  }

  const server = createServer((req, res) => {
    const reqUrl = new URL(req.url ?? '/', 'http://127.0.0.1')
    if (reqUrl.pathname === '/api/share/ord_1') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(validDoc))
      return
    }
    if (reqUrl.pathname === '/share/ord_html_fallback') {
      if (reqUrl.searchParams.get('format') === 'json') {
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify(validDoc))
        return
      }
      res.writeHead(200, { 'Content-Type': 'text/html' })
      res.end('<html><body>Share page</body></html>')
      return
    }
    if (reqUrl.pathname === '/api/share/bad') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ type: 'other', version: 1 }))
      return
    }
    res.writeHead(404)
    res.end('Not found')
  })

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const addr = server.address()
  assert.ok(addr && typeof addr === 'object')
  const baseUrl = `http://127.0.0.1:${addr.port}`

  await t.test('fetches direct /api/share/<id> URLs', async () => {
    const res = await fetchArchFlowShare(`${baseUrl}/api/share/ord_1`)
    assert.equal(res.ok, true)
    if (res.ok) {
      assert.equal(res.document.projectName, 'Orders DB')
      assert.equal(res.document.shareUrl, `${baseUrl}/api/share/ord_1`)
      assert.ok(typeof res.document.syncedAt === 'string')
    }
  })

  await t.test('fetches /share/<id> via ?format=json', async () => {
    const res = await fetchArchFlowShare(`${baseUrl}/share/ord_html_fallback`)
    assert.equal(res.ok, true)
    if (res.ok) {
      assert.equal(res.document.shareUrl, `${baseUrl}/share/ord_html_fallback`)
    }
  })

  await t.test('falls back to /api/share/<id> when share page returns HTML', async () => {
    const res = await fetchArchFlowShare(`${baseUrl}/share/ord_1`)
    assert.equal(res.ok, true)
    if (res.ok) {
      assert.equal(res.document.projectName, 'Orders DB')
    }
  })

  await t.test('rejects invalid payloads and unsafe protocols', async () => {
    const badSchema = await fetchArchFlowShare(`${baseUrl}/api/share/bad`)
    assert.equal(badSchema.ok, false)

    const badProtocol = await fetchArchFlowShare('file:///C:/Windows/System32/drivers/etc/hosts')
    assert.equal(badProtocol.ok, false)
    if (!badProtocol.ok) assert.match(badProtocol.error, /http:\/\/ and https:\/\//)
  })

  await t.test('openExternalUrl only allows http/https', async () => {
    const opened: string[] = []
    const okRes = await openExternalUrl('https://archflow.app/studio/123', async (u) => {
      opened.push(u)
    })
    assert.equal(okRes.ok, true)
    assert.deepEqual(opened, ['https://archflow.app/studio/123'])

    const badRes = await openExternalUrl('javascript:alert(1)', async (u) => {
      opened.push(u)
    })
    assert.equal(badRes.ok, false)
    assert.equal(opened.length, 1)
  })

  await t.test('rejects oversized share responses while streaming', async () => {
    const bigHeader = await fetchArchFlowShare(
      `${baseUrl}/api/share/ord_1`,
      async () =>
        new Response('x', {
          status: 200,
          headers: { 'content-length': String(21 * 1024 * 1024) }
        })
    )
    assert.equal(bigHeader.ok, false)
    if (!bigHeader.ok) assert.match(bigHeader.error, /20 MB limit/)

    const bigStream = await fetchArchFlowShare(`${baseUrl}/api/share/ord_1`, async () => {
      const chunk = new Uint8Array(6 * 1024 * 1024)
      let sent = 0
      const body = new ReadableStream<Uint8Array>({
        pull(controller) {
          if (sent >= 4) controller.close()
          else {
            sent++
            controller.enqueue(chunk)
          }
        }
      })
      return new Response(body, { status: 200 })
    })
    assert.equal(bigStream.ok, false)
    if (!bigStream.ok) assert.match(bigStream.error, /20 MB limit/)
  })
})
