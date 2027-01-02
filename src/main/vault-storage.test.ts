import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import PptxGenJS from 'pptxgenjs'
import JSZip from 'jszip'

test('vault and external file operations preserve existing data', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'notevault-test-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const original = join(root, 'original')
  const originalIndex = join(original, '.notevault', 'vault.json')
  const configFile = join(root, 'vault-config.json')
  const mockElectron = `data:text/javascript,${encodeURIComponent(`
    export const app = {
      getPath: () => ${JSON.stringify(root)},
      addRecentDocument: () => {},
      setJumpList: () => {}
    };
    export const handlers = new Map();
    export const ipcMain = { handle: (name, handler) => handlers.set(name, handler) };
    export const dialog = {
      showMessageBox: async () => ({ response: 0 })
    };
    export const shell = {};
    export const nativeTheme = {
      shouldUseHighContrastColors: false,
      on: () => {},
      removeListener: () => {}
    };
    export const systemPreferences = {
      getAccentColor: () => '2563ebff',
      on: () => {},
      removeListener: () => {}
    };
    export class BrowserWindow {}
  `)}`
  const hook = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === 'electron') return { url: mockElectron, shortCircuit: true }
      if (
        (specifier.startsWith('./') || specifier.startsWith('../shared/')) &&
        !specifier.endsWith('.ts') &&
        context.parentURL?.includes('/src/main/')
      ) {
        return nextResolve(`${specifier}.ts`, context)
      }
      return nextResolve(specifier, context)
    }
  })
  t.after(() => hook.deregister())
  const { handlers, dialog } = (await import(mockElectron)) as {
    handlers: Map<
      string,
      (event: object, payload?: object | string, name?: string) => Promise<Record<string, unknown>>
    >
    dialog: { showMessageBox: () => Promise<{ response: number }> }
  }
  const vault = (await import(
    new URL('./vault-storage.ts', import.meta.url).href
  )) as typeof import('./vault-storage')
  const external = (await import(
    new URL('./external-files.ts', import.meta.url).href
  )) as typeof import('./external-files')
  const window = { webContents: {}, isDestroyed: () => false } as import('electron').BrowserWindow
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

  await t.test('round-trips MDX components through a single-note save and vault reload', async () => {
    const { vaultPath } = await vault.getVaultConfig()
    const body = [
      '# Chapter',
      '```nv-toc',
      'title: Index',
      'entry: Contents only',
      '```',
      '',
      '```nv-tabs',
      'First',
      'A & B < C',
      '---',
      'Second',
      'Unicode ✓',
      '```',
      '',
      '```nv-file',
      '{"name":"sample.txt","data":"SGk="}',
      '```'
    ].join('\r\n')
    const note = { ...notes[0], body, updatedAt: 2 }
    const saved = await invoke('vault:save-note', { vaultPath, note, folders: [] })
    assert.equal(saved.ok, true, String(saved.error))
    const loaded = await invoke('vault:load')
    assert.equal((loaded.notes as typeof notes).find((n) => n.id === note.id)?.body, body)
    assert.equal(await readFile(join(vaultPath, 'Sample.mdx'), 'utf8'), body)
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
      const imported = await external.readExternalFilePayload(deckPath)
      assert.equal(imported.ok, true)
      const slides = JSON.parse(imported.body).slides
      assert.equal(slides.length, 2)
      assert.equal(slides[0].objects[0].text, 'First slide')
      assert.equal(slides[1].objects[0].text, 'Second slide')
      const copy = JSON.parse(imported.body)
      copy.slides[0].objects[0].text = 'Edited copy'
      copy.slides[0].motion = 'wipe'
      copy.slides[0].advance = 5
      copy.slides[0].gradient = '#4488ff'
      const output = await vault.buildPptxBuffer(JSON.stringify(copy), 'Edited')
      const reimport = JSON.parse((await invoke('pptx:import', output)) as unknown as string)
      assert.equal(reimport.slides[0].objects[0].text, 'Edited copy')
      assert.equal(reimport.slides[0].motion, 'wipe')
      assert.equal(reimport.slides[0].advance, 5)
      assert.equal(reimport.slides[0].gradient.toLowerCase(), '#4488ff')
      assert.equal(reimport.slides[1].objects[0].text, 'Second slide')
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

  await t.test(
    'protects the original DOCX and rejects replacement when Word changed it',
    async () => {
      const { buildDocxBuffer } = (await import(
        new URL('./docx-service.ts', import.meta.url).href
      )) as typeof import('./docx-service')
      const path = join(root, 'Source.docx')
      const first = await buildDocxBuffer('<p>Original Word document</p>')
      const revised = await buildDocxBuffer('<p>Updated in Word</p>')
      await writeFile(path, first)
      const opened = await external.readExternalFilePayload(path)
      assert.ok(opened.ok && opened.revision)
      const request = {
        filePath: path,
        body: '<p>Edited in the vault</p>',
        revision: opened.revision
      }
      assert.equal((await invoke('external-file:save', request)).ok, false)
      assert.equal((await invoke('external-file:replace-docx', request)).canceled, true)
      assert.deepEqual(await readFile(path), first)

      // The file can change even while the confirmation dialog is open.
      dialog.showMessageBox = async () => {
        await writeFile(path, revised)
        return { response: 1 }
      }
      assert.equal((await invoke('external-file:replace-docx', request)).ok, false)
      assert.deepEqual(await readFile(path), revised)
      const reopened = await external.readExternalFilePayload(path)
      assert.match(reopened.body, /Updated in Word/)
      assert.notEqual(reopened.revision, opened.revision)
      const { externalDocxReopen } = (await import(
        new URL('../renderer/src/pages/dashboard/notes.ts', import.meta.url).href
      )) as typeof import('../renderer/src/pages/dashboard/notes')
      const note = { ...notes[0], body: opened.body, externalRevision: opened.revision }
      assert.equal(externalDocxReopen(note, reopened.revision!, reopened.body), 'refresh')
      assert.equal(externalDocxReopen(note, opened.revision, 'Refreshed import styles'), 'refresh')
      assert.equal(
        externalDocxReopen(
          { ...note, externalEdited: true },
          opened.revision,
          'Refreshed import styles'
        ),
        'keep'
      )
      assert.equal(
        externalDocxReopen({ ...note, externalEdited: true }, reopened.revision!, reopened.body),
        'preserve-edits'
      )
      assert.equal(
        externalDocxReopen({ ...note, externalEdited: true }, opened.revision, opened.body),
        'keep'
      )
      assert.equal(
        externalDocxReopen(
          { ...note, externalRevision: undefined },
          reopened.revision!,
          reopened.body
        ),
        'preserve-edits'
      )

      dialog.showMessageBox = async () => ({ response: 1 })
      assert.equal(
        (await invoke('external-file:replace-docx', { ...request, revision: reopened.revision }))
          .ok,
        true
      )
      assert.match((await external.readExternalFilePayload(path)).body, /Edited in the vault/)
    }
  )
  await t.test(
    'PowerPoint uses small media references, supports seeking and embeds clips after a vault move',
    async () => {
      const media = (await import(
        new URL('./pptx-media.ts', import.meta.url).href
      )) as typeof import('./pptx-media')
      const { vaultPath } = await vault.getVaultConfig()
      const bytes = Buffer.alloc(512 * 1024, 7)
      bytes[123] = 42
      const input = join(root, 'demo.mp4')
      const audio = join(root, 'demo.mp3')
      await writeFile(input, bytes)
      await writeFile(audio, 'sound')
      Object.assign(dialog, {
        showOpenDialog: async () => ({ canceled: false, filePaths: [input] })
      })
      const clip = await invoke('pptx:pick-media')
      assert.equal(clip.type, 'video')
      assert.equal(JSON.stringify(clip).length < 200, true)
      const src = String(clip.src)
      assert.equal((await media.storeMedia(vaultPath, input)).src, src)
      const soundtrack = await media.storeMedia(vaultPath, audio)
      assert.equal(soundtrack.type, 'audio')
      await rm(input)
      const res = await media.mediaResponse(
        vaultPath,
        new Request(src, { headers: { Range: 'bytes=120-125' } })
      )
      assert.equal(res.status, 206)
      assert.equal(res.headers.get('content-range'), 'bytes 120-125/' + bytes.length)
      assert.deepEqual(Buffer.from(await res.arrayBuffer()), bytes.subarray(120, 126))
      assert.equal(
        (
          await media.mediaResponse(
            vaultPath,
            new Request(src, { headers: { Range: 'bytes=700000-' } })
          )
        ).status,
        416
      )
      await assert.rejects(media.mediaPath(vaultPath, 'nv-media://vault/../vault.json'))
      const body = JSON.stringify({
        slides: [
          { layout: 'media', media: clip },
          { layout: 'media', media: soundtrack },
          { layout: 'content', objects: [{ kind: 'media', media: clip, x: 1, y: 1, w: 50, h: 50 }] }
        ]
      })
      const records = [
        ...notes,
        { ...notes[0], id: 'deck', title: 'Demo', fileName: 'Demo.pptx', body }
      ]
      const result = await invoke('vault:save', { vaultPath, notes: records, folders: [] })
      assert.equal(result.ok, true, String(result.error))
      const dest = join(root, 'moved-media')
      const moved = await invoke('vault:change-location', {
        currentPath: vaultPath,
        nextPath: dest,
        vaultName: 'New',
        notes: records,
        folders: []
      })
      assert.equal(moved.ok, true, String(moved.error))
      assert.deepEqual(await readFile(await media.mediaPath(dest, src)), bytes)
      const archive = await JSZip.loadAsync(await readFile(join(dest, 'Demo.pptx')))
      const videos = archive.file(/\.mp4$/)
      assert.equal(videos.length, 2)
      for (const video of videos) assert.deepEqual(await video.async('nodebuffer'), bytes)
      assert.equal(await archive.file(/\.mp3$/)[0].async('string'), 'sound')
      const exported = join(root, 'copy.pptx')
      Object.assign(dialog, {
        showSaveDialog: async () => ({ canceled: false, filePath: exported })
      })
      await handlers.get('pptx:export')!({ sender: window.webContents }, body, 'Demo copy')
      const copy = await JSZip.loadAsync(await readFile(exported))
      assert.deepEqual(await copy.file(/\.mp4$/)[0].async('nodebuffer'), bytes)
    }
  )
  await t.test(
    'storage cleanup preserves shared, trashed, versioned and pending media',
    async () => {
      const media = (await import(
        new URL('./pptx-media.ts', import.meta.url).href
      )) as typeof import('./pptx-media')
      const vaultPath = join(root, 'custom-storage')
      const current = await vault.getVaultConfig()
      const moved = await invoke('vault:change-location', {
        currentPath: current.vaultPath,
        nextPath: vaultPath,
        vaultName: 'Storage',
        notes,
        folders: []
      })
      assert.equal(moved.ok, true, String(moved.error))
      const store = (text: string, ext: string) =>
        media.storeMediaBuffer(vaultPath, Buffer.from(text), ext)
      const shared = await store('video', 'mp4')
      const trash = await store('music', 'mp3')
      const version = await store('image', 'png')
      const unique = await store('unique', 'wav')
      const pendingFile = join(root, 'pending.mp4')
      await writeFile(pendingFile, 'pending')
      Object.assign(dialog, {
        showOpenDialog: async () => ({ canceled: false, filePaths: [pendingFile] })
      })
      const pending = (await handlers.get('pptx:pick-media')!({
        sender: window.webContents
      })) as { src: string }
      const record = (id: string, body: string, trashed = false) => ({
        ...notes[0],
        id,
        fileName: id + '.mdx',
        body,
        trashed
      })
      const remaining = [
        record('active', shared),
        record('trash', trash, true),
        record(
          'history',
          JSON.stringify({ versions: [{ body: JSON.stringify({ src: version }) }] })
        )
      ]
      const commit = async (records: typeof remaining) => {
        const result = await invoke('vault:save', { vaultPath, notes: records, folders: [] })
        assert.equal(result.ok, true, String(result.error))
      }
      const scan = async (clean = false) =>
        (await invoke('vault:storage', {
          vaultPath,
          clean
        })) as unknown as import('../preload/index.d').StorageReport
      const deleted = record('gone', [shared, trash, version, unique].join(' '))
      await commit([...remaining, deleted])
      await commit([...remaining, { ...deleted, trashed: true }])
      assert.equal((await scan()).unused.count, 0)
      const untracked = join(vaultPath, '.notevault', 'media', 'personal.mp4')
      await writeFile(untracked, 'video')
      const conflict = join(vaultPath, 'blocked.mdx')
      await writeFile(conflict, 'existing')
      assert.equal(
        (
          await invoke('vault:save', {
            vaultPath,
            notes: [...remaining, record('blocked', '')],
            folders: []
          })
        ).ok,
        false
      )
      assert.equal(await readFile(await media.mediaPath(vaultPath, unique), 'utf8'), 'unique')
      await commit(remaining)
      await assert.rejects(readFile(await media.mediaPath(vaultPath, unique)), { code: 'ENOENT' })
      for (const src of [shared, trash, version, String(pending.src)]) {
        assert.ok((await readFile(await media.mediaPath(vaultPath, src))).length)
      }
      const orphan = await store('orphan', 'webm')
      const duplicate = await store('image', 'jpg')
      const before = await scan()
      assert.deepEqual(before.unused, { count: 2, bytes: 11 })
      assert.deepEqual(before.duplicates, { count: 2, bytes: 10 })
      assert.equal(before.sizes.video, 23)
      assert.equal(before.sizes.audio, 5)
      assert.equal(before.sizes.images, 10)
      assert.ok(before.sizes.documents > 0 && before.sizes.other > 0)
      assert.equal(
        before.total,
        Object.values(before.sizes).reduce((a, b) => a + b)
      )
      await assert.rejects(
        invoke('vault:storage', { vaultPath: original, clean: true }),
        /active vault/
      )
      const update = {
        ...remaining[0],
        updatedAt: 2,
        body: shared + ' ' + duplicate + ' data:image/png;base64,aW1hZ2U='
      }
      assert.equal(
        (await invoke('vault:save-note', { vaultPath, note: update, folders: [] })).ok,
        true
      )
      const bodyFile = join(vaultPath, '.notevault', 'bodies', 'active.txt')
      await rm(bodyFile)
      await assert.rejects(scan(true), { code: 'ENOENT' })
      await writeFile(bodyFile, update.body)
      const newOrphan = await store('unreviewed', 'ogg')
      const cleaned = await scan(true)
      assert.deepEqual(cleaned.removed, { count: 1, bytes: 6 })
      assert.equal(cleaned.embedded.images, 5)
      assert.equal(cleaned.duplicates.count, 3)
      assert.deepEqual(cleaned.unused, { count: 1, bytes: 10 })
      assert.equal(await readFile(await media.mediaPath(vaultPath, newOrphan), 'utf8'), 'unreviewed')
      await assert.rejects(readFile(await media.mediaPath(vaultPath, orphan)), { code: 'ENOENT' })
      assert.equal(await readFile(await media.mediaPath(vaultPath, duplicate), 'utf8'), 'image')
      assert.equal(await readFile(untracked, 'utf8'), 'video')
      await commit([])
      await assert.rejects(readFile(bodyFile), { code: 'ENOENT' })
      assert.equal(await readFile(untracked, 'utf8'), 'video')
      assert.equal((await scan()).unused.count, 0)
    }
  )

  await t.test('reads and saves external CSV files as plain CSV text', async () => {
    const csvPath = join(root, 'people.csv')
    const initial = 'Name,Role\nAlice,Engineer\nBob,Designer\n'
    await writeFile(csvPath, initial, 'utf-8')
    const opened = await external.readExternalFilePayload(csvPath)
    assert.equal(opened.ok, true)
    assert.equal(opened.body, initial)

    const updated = 'Name,Role\nAlice,Lead\nBob,Designer\n'
    const saved = await invoke('external-file:save', { filePath: csvPath, body: updated })
    assert.equal(saved.ok, true, String(saved.error))
    assert.equal(await readFile(csvPath, 'utf-8'), updated)
  })

  await t.test(
    'opens an external folder in the sidebar without changing the active vault location',
    async () => {
      const before = await vault.getVaultConfig()
      const extDir = join(root, 'linked-folder')
      const subDir = join(extDir, 'sub')
      const ignoredDir = join(extDir, 'node_modules')
      await mkdir(subDir, { recursive: true })
      await mkdir(ignoredDir, { recursive: true })
      const csvFile = join(extDir, 'data.csv')
      const mdFile = join(subDir, 'notes.md')
      const outsideFile = join(root, 'outside.md')
      await writeFile(csvFile, 'a,b\n1,2\n', 'utf-8')
      await writeFile(mdFile, '# Nested note', 'utf-8')
      await writeFile(join(extDir, 'ignore.exe'), 'bin')
      await writeFile(join(ignoredDir, 'pkg.md'), 'skip')
      await writeFile(outsideFile, 'secret', 'utf-8')

      Object.assign(dialog, {
        showOpenDialog: async () => ({ canceled: false, filePaths: [extDir] })
      })
      const picked = await invoke('external-folder:pick')
      assert.equal(picked.ok, true, String(picked.error))
      // Default vault path and name must remain unchanged.
      const after = await vault.getVaultConfig()
      assert.equal(after.vaultPath, before.vaultPath)
      assert.equal(after.vaultName, before.vaultName)
      assert.deepEqual(after.openedFolders, [extDir])

      const folder = picked.folder as {
        path: string
        name: string
        tree: Array<{ name: string; kind: string; path: string; children?: Array<{ name: string }> }>
      }
      assert.equal(folder.name, 'linked-folder')
      assert.deepEqual(
        folder.tree.map((n) => n.name),
        ['sub', 'data.csv']
      )
      assert.deepEqual(
        folder.tree[0].children?.map((n) => n.name),
        ['notes.md']
      )

      const inside = await handlers.get('external-folder:open-file')!(
        { sender: window.webContents },
        mdFile
      )
      assert.equal(inside.ok, true)
      assert.equal(inside.body, '# Nested note')

      const blocked = await handlers.get('external-folder:open-file')!(
        { sender: window.webContents },
        outsideFile
      )
      assert.equal(blocked.ok, false)

      const missingFile = await handlers.get('external-folder:open-file')!(
        { sender: window.webContents },
        join(extDir, 'gone.csv')
      )
      assert.equal(missingFile.ok, false)
      assert.doesNotMatch(String(missingFile.error), /ENOENT|realpath/)
      assert.match(String(missingFile.error), /gone\.csv/)

      // Rejects non-main senders for dialog and reveal IPC handlers.
      const badOpen = await handlers.get('external-file:open-dialog')!({ sender: {} })
      assert.equal(badOpen.ok, false)
      const badReveal = await handlers.get('external-folder:reveal')!({ sender: {} }, extDir)
      assert.equal(typeof badReveal, 'string')
      assert.match(String(badReveal), /Invalid/)

      // Single-folder refresh returns only the requested folder.
      const refreshedOne = (await handlers.get('external-folder:list')!(
        { sender: window.webContents },
        extDir
      )) as unknown as Array<{ path: string }>
      assert.equal(refreshedOne.length, 1)
      assert.equal(refreshedOne[0]?.path, extDir)

      // Truncated flag turns on when maxEntries is exceeded.
      const trunc = await external.readExternalFolderTree(extDir, 4, 1)
      assert.equal(trunc.truncated, true)

      // Linked non-DOCX external notes are NOT duplicated on disk inside the active vault folder.
      const linkedCsvNote = {
        ...notes[0],
        id: 'linked-csv',
        title: 'data.csv',
        fileName: 'data.csv',
        externalPath: csvFile,
        body: 'a,b\n1,2\n'
      }
      const savedLinked = await invoke('vault:save', {
        vaultPath: before.vaultPath,
        notes: [linkedCsvNote],
        folders: []
      })
      assert.equal(savedLinked.ok, true, String(savedLinked.error))
      await assert.rejects(readFile(join(before.vaultPath, 'data.csv')), { code: 'ENOENT' })

      // Removing an existing folder returns missing: false and cancels pending external writes.
      const pendingSave = invoke('external-file:save', {
        filePath: mdFile,
        body: 'should-not-write'
      })
      const removed = await handlers.get('external-folder:remove')!(
        { sender: window.webContents },
        extDir
      )
      assert.equal(removed.ok, true)
      assert.equal(removed.missing, false)
      const pendingResult = await pendingSave
      assert.equal(pendingResult.ok, true)
      assert.deepEqual((await vault.getVaultConfig()).openedFolders, [])
      assert.equal(await readFile(csvFile, 'utf-8'), 'a,b\n1,2\n')
      assert.equal(await readFile(mdFile, 'utf-8'), '# Nested note')
      // Removing the folder revokes approval for files inside it.
      const revokedSave = await invoke('external-file:save', { filePath: mdFile, body: 'blocked' })
      assert.equal(revokedSave.ok, false)

      // Removing a folder that was already deleted on disk returns missing: true.
      const goneDir = join(root, 'gone-folder')
      await mkdir(goneDir, { recursive: true })
      Object.assign(dialog, {
        showOpenDialog: async () => ({ canceled: false, filePaths: [goneDir] })
      })
      assert.equal((await invoke('external-folder:pick')).ok, true)
      await rm(goneDir, { recursive: true, force: true })
      const removedGone = await handlers.get('external-folder:remove')!(
        { sender: window.webContents },
        goneDir
      )
      assert.equal(removedGone.ok, true)
      assert.equal(removedGone.missing, true)

      // .md filenames stay .md, vault:save offloads bodies, and vault:save-note preserves other offloaded notes.
      const mdNote = {
        id: 'md-one',
        title: 'Notes',
        fileName: 'notes.md',
        body: 'Important body text',
        folder: null,
        tags: [],
        updatedAt: 1
      }
      const secondNote = {
        id: 'md-two',
        title: 'Second',
        fileName: 'second.md',
        body: 'Second note body',
        folder: null,
        tags: [],
        updatedAt: 1
      }
      const savedTwo = await invoke('vault:save', {
        vaultPath: before.vaultPath,
        notes: [mdNote, secondNote],
        folders: []
      })
      assert.equal(savedTwo.ok, true, String(savedTwo.error))
      assert.equal(await readFile(join(before.vaultPath, 'notes.md'), 'utf8'), 'Important body text')
      const idxAfterFullSave = JSON.parse(
        await readFile(join(before.vaultPath, '.notevault', 'vault.json'), 'utf8')
      ) as { notes: Array<{ id: string; body: string; bodyLength: number }> }
      assert.equal(idxAfterFullSave.notes.find((n) => n.id === 'md-one')?.body, '')
      assert.equal(idxAfterFullSave.notes.find((n) => n.id === 'md-one')?.bodyLength, mdNote.body.length)

      // Delete notes.md from disk, then save secondNote via vault:save-note.
      await rm(join(before.vaultPath, 'notes.md'))
      const singleSaveRes = await invoke('vault:save-note', {
        vaultPath: before.vaultPath,
        note: { ...secondNote, body: 'Updated second', updatedAt: 2 },
        folders: []
      })
      assert.equal(singleSaveRes.ok, true, String(singleSaveRes.error))
      assert.equal(await readFile(join(before.vaultPath, 'notes.md'), 'utf8'), 'Important body text')

      // Invalid sender and unapproved paths are rejected.
      assert.deepEqual(await handlers.get('external-folder:list')!({ sender: {} }), [])
      assert.match(
        String(await handlers.get('external-folder:reveal')!({ sender: window.webContents }, root)),
        /outside/
      )
      assert.match(
        String(await handlers.get('vault:open-folder')!({ sender: window.webContents }, root)),
        /active vault/
      )
      await assert.rejects(
        handlers.get('pptx:export')!({ sender: window.webContents }, '{bad', 'Demo'),
        /invalid deck data/
      )
    }
  )
})
