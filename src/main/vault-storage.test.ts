import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import PptxGenJS from 'pptxgenjs'

test('vault and external file operations preserve existing data', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'notevault-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const original = join(root, 'original')
  const originalIndex = join(original, '.notevault', 'vault.json')
  const configFile = join(root, 'vault-config.json')
  const mockElectron = `data:text/javascript,${encodeURIComponent(`
    export const app = { getPath: () => ${JSON.stringify(root)} };
    export const handlers = new Map();
    export const ipcMain = { handle: (name, handler) => handlers.set(name, handler) };
    export const dialog = {};
    export const shell = {};
    export class BrowserWindow {}
  `)}`
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === 'electron') return { url: mockElectron, shortCircuit: true }
      if (
        specifier.startsWith('./') &&
        !specifier.endsWith('.ts') &&
        context.parentURL?.includes('/src/main/')
      ) {
        return nextResolve(`${specifier}.ts`, context)
      }
      return nextResolve(specifier, context)
    }
  })
  t.after(() => hook.deregister())
  const { handlers } = (await import(mockElectron)) as {
    handlers: Map<string, (event: object, payload?: object) => Promise<Record<string, unknown>>>
  }
  const vault = (await import(
    new URL('./vault-storage.ts', import.meta.url).href
  )) as typeof import('./vault-storage')
  const external = (await import(
    new URL('./external-files.ts', import.meta.url).href
  )) as typeof import('./external-files')
  const window = { webContents: {} } as import('electron').BrowserWindow
  vault.registerVaultIpc(() => window)
  external.registerExternalFileIpc(
    () => window,
    () => null
  )
  const invoke = (method: string, payload?: object): Promise<Record<string, unknown>> => {
    const handler = handlers.get(method)
    assert.ok(handler)
    return handler({ sender: window.webContents }, payload)
  }
  await mkdir(dirname(originalIndex), { recursive: true })
  await writeFile(configFile, JSON.stringify({ vaultPath: original, vaultName: 'Original' }))
  const notes = [
    {
      id: 'note',
      title: 'Sample',
      fileName: 'Sample.mdx',
      body: 'Note body',
      folder: null,
      tags: [],
      updatedAt: 1
    }
  ]
  const save = (vaultPath = original): Promise<Record<string, unknown>> =>
    invoke('vault:save', { vaultPath, notes, folders: [] })
  const change = (nextPath: string): Promise<Record<string, unknown>> =>
    invoke('vault:change-location', {
      currentPath: original,
      nextPath,
      vaultName: 'Copy',
      notes,
      folders: []
    })

  await t.test('rejects a damaged index without replacing it', async () => {
    await writeFile(originalIndex, '{')
    await assert.rejects(invoke('vault:load'), /Could not read/)
    assert.equal((await save()).ok, false)
    assert.equal(await readFile(originalIndex, 'utf8'), '{')
    await rm(originalIndex)
    assert.equal((await save()).ok, true)
  })

  await t.test('rejects file paths outside the vault before cleanup', async () => {
    const index = await readFile(originalIndex, 'utf8')
    const otherFile = join(root, 'keep.mdx')
    await writeFile(otherFile, 'Keep')
    await writeFile(
      originalIndex,
      JSON.stringify({ ...JSON.parse(index), exportedFiles: ['../keep.mdx'] })
    )
    assert.equal((await save()).ok, false)
    assert.equal(await readFile(otherFile, 'utf8'), 'Keep')
    await writeFile(originalIndex, index)
  })

  await t.test('preserves the active vault and unrelated files on failed copy', async () => {
    const destination = join(root, 'occupied')
    const unrelated = join(destination, 'Sample.mdx')
    await mkdir(destination)
    await writeFile(unrelated, 'Unrelated')
    assert.equal((await change(destination)).ok, false)
    assert.equal((await invoke('vault:get-config')).vaultPath, original)
    assert.equal(await readFile(unrelated, 'utf8'), 'Unrelated')
    await writeFile(join(destination, '.notevault'), 'File blocks index folder')
    assert.equal((await change(destination)).ok, false)
    assert.equal((await invoke('vault:get-config')).vaultPath, original)

    const partial = join(root, 'partial-copy')
    const result = await invoke('vault:change-location', {
      currentPath: original,
      nextPath: partial,
      vaultName: 'Copy',
      notes: [...notes, { ...notes[0], id: 'blocked', folder: 'reserved' }],
      folders: [{ id: 'reserved', title: '.notevault', color: 'Lavender' }]
    })
    assert.equal(result.ok, false)
    assert.deepEqual(await readdir(partial), [])
    assert.equal((await invoke('vault:get-config')).vaultPath, original)
  })

  await t.test('rejects a queued save for the previous vault', async () => {
    const destination = join(root, 'new-vault')
    const copying = change(destination)
    const saving = save()
    assert.equal((await copying).ok, true)
    assert.equal((await saving).ok, false)
    assert.equal((await invoke('vault:get-config')).vaultPath, destination)
    assert.equal(await readFile(join(destination, 'Sample.mdx'), 'utf8'), 'Note body')
  })

  await t.test(
    'refuses external PowerPoint edits and finishes independent file saves',
    async () => {
      const deckPath = join(root, 'Original.pptx')
      const deck = new PptxGenJS()
      deck.addSlide().addText('First slide', { x: 1, y: 1 })
      deck.addSlide().addText('Second slide', { x: 1, y: 1 })
      await deck.writeFile({ fileName: deckPath })
      const originalBytes = await readFile(deckPath)
      assert.equal((await external.readExternalFilePayload(deckPath)).ok, false)
      assert.equal((await invoke('external-file:save', { filePath: deckPath, body: '' })).ok, false)
      assert.deepEqual(await readFile(deckPath), originalBytes)

      const first = join(root, 'first.md')
      const second = join(root, 'second.md')
      await Promise.all([writeFile(first, 'old'), writeFile(second, 'old')])
      assert.equal(
        (await invoke('external-file:save', { filePath: first, body: 'unapproved' })).ok,
        false
      )
      await Promise.all([
        external.readExternalFilePayload(first),
        external.readExternalFilePayload(second)
      ])
      const writes = [
        invoke('external-file:save', { filePath: first, body: 'first' }),
        invoke('external-file:save', { filePath: second, body: 'second' }),
        invoke('external-file:save', { filePath: first, body: 'latest' })
      ]
      assert.equal(external.pendingExternalWrites().length, 2)
      assert.ok((await Promise.all(writes)).every(({ ok }) => ok))
      assert.equal(await readFile(first, 'utf8'), 'latest')
      assert.equal(await readFile(second, 'utf8'), 'second')
    }
  )
})
