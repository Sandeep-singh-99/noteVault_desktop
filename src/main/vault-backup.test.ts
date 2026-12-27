import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import JSZip from 'jszip'

const hook = registerHooks({
  resolve(specifier, context, nextResolve) {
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

const {
  buildBackupZipBuffer,
  mergeBackupIntoVault,
  readBackupZip,
  restoreMediaFromZip,
  selectBackupItems
} = (await import(new URL('./vault-backup.ts', import.meta.url).href)) as typeof import('./vault-backup')

test.after(() => hook.deregister())

const sampleFolders = [
  { id: 'folder:work', title: 'Work', color: 'Blue' },
  { id: 'folder:projects', title: 'Projects', color: 'Mint', parentId: 'folder:work' },
  { id: 'folder:personal', title: 'Personal', color: 'Lavender' },
  { id: 'folder:old', title: 'Old', color: 'Rose', trashed: true }
]

const sampleNotes = [
  {
    id: 'note-1',
    title: 'Roadmap',
    fileName: 'Roadmap.mdx',
    body: '# Roadmap',
    folder: 'folder:projects',
    tags: ['planning'],
    updatedAt: 100
  },
  {
    id: 'note-2',
    title: 'Journal',
    fileName: 'Journal.mdx',
    body: 'Daily log',
    folder: 'folder:personal',
    tags: ['life'],
    updatedAt: 200
  },
  {
    id: 'note-3',
    title: 'Root Note',
    fileName: 'Root.mdx',
    body: 'Top level',
    folder: null,
    tags: ['general'],
    updatedAt: 300
  },
  {
    id: 'note-4',
    title: 'Deleted',
    fileName: 'Deleted.mdx',
    body: 'In trash',
    folder: 'folder:old',
    tags: ['trash-tag'],
    updatedAt: 400,
    trashed: true
  }
]

test('selectBackupItems full mode excludes trash by default and includes it when requested', () => {
  const activeOnly = selectBackupItems({
    notes: sampleNotes,
    folders: sampleFolders,
    tags: ['planning', 'life', 'general', 'trash-tag'],
    mode: 'full',
    includeTrash: false
  })
  assert.deepEqual(
    activeOnly.notes.map((n) => n.id),
    ['note-1', 'note-2', 'note-3']
  )
  assert.deepEqual(
    activeOnly.folders.map((f) => f.id),
    ['folder:work', 'folder:projects', 'folder:personal']
  )
  assert.deepEqual(activeOnly.tags, ['planning', 'life', 'general'])

  const withTrash = selectBackupItems({
    notes: sampleNotes,
    folders: sampleFolders,
    tags: ['planning', 'life', 'general', 'trash-tag'],
    mode: 'full',
    includeTrash: true
  })
  assert.equal(withTrash.notes.length, 4)
  assert.equal(withTrash.folders.length, 4)
})

test('selectBackupItems selected mode includes folder subtrees and ancestor folders', () => {
  const folderPick = selectBackupItems({
    notes: sampleNotes,
    folders: sampleFolders,
    mode: 'selected',
    folderIds: ['folder:work']
  })
  assert.deepEqual(
    folderPick.notes.map((n) => n.id),
    ['note-1']
  )
  assert.deepEqual(
    folderPick.folders.map((f) => f.id),
    ['folder:work', 'folder:projects']
  )
  assert.deepEqual(folderPick.tags, ['planning'])

  const filePick = selectBackupItems({
    notes: sampleNotes,
    folders: sampleFolders,
    mode: 'selected',
    noteIds: ['note-1', 'note-3']
  })
  assert.deepEqual(
    filePick.notes.map((n) => n.id),
    ['note-1', 'note-3']
  )
  assert.deepEqual(
    filePick.folders.map((f) => f.id),
    ['folder:work', 'folder:projects']
  )
  assert.deepEqual(filePick.tags, ['planning', 'general'])
})

test('backup zip round-trips manifest and referenced managed media', async () => {
  const srcVault = await mkdtemp(join(tmpdir(), 'nv-backup-src-'))
  const dstVault = await mkdtemp(join(tmpdir(), 'nv-backup-dst-'))
  const mediaName = `${'a'.repeat(64)}.png`
  try {
    await mkdir(join(srcVault, '.notevault', 'media'), { recursive: true })
    await writeFile(join(srcVault, '.notevault', 'media', mediaName), Buffer.from('png-bytes'))

    const built = await buildBackupZipBuffer({
      vaultPath: srcVault,
      vaultName: 'My Vault',
      mode: 'selected',
      notes: [
        {
          ...sampleNotes[0],
          body: `Slide image nv-media://vault/${mediaName}`
        }
      ],
      folders: [sampleFolders[0], sampleFolders[1]],
      tags: ['planning'],
      createdAt: 123456
    })
    assert.equal(built.noteCount, 1)
    assert.equal(built.folderCount, 2)
    assert.equal(built.mediaCount, 1)

    const loaded = await readBackupZip(built.buffer)
    assert.equal(loaded.manifest.vaultName, 'My Vault')
    assert.equal(loaded.manifest.mode, 'selected')
    assert.deepEqual(loaded.mediaNames, [mediaName])

    const restoredCount = await restoreMediaFromZip(dstVault, loaded.zip, loaded.mediaNames)
    assert.equal(restoredCount, 1)
    const restoredBytes = await readFile(join(dstVault, '.notevault', 'media', mediaName))
    assert.equal(restoredBytes.toString(), 'png-bytes')

    // Restoring again must not overwrite existing media.
    const secondRestore = await restoreMediaFromZip(dstVault, loaded.zip, loaded.mediaNames)
    assert.equal(secondRestore, 0)
  } finally {
    await rm(srcVault, { recursive: true, force: true })
    await rm(dstVault, { recursive: true, force: true })
  }
})

test('readBackupZip rejects zips without NoteVault manifest', async () => {
  const zip = new JSZip()
  zip.file('hello.txt', 'world')
  const buf = await zip.generateAsync({ type: 'nodebuffer' })
  await assert.rejects(() => readBackupZip(buf), /not a NoteVault backup/i)
})

test('mergeBackupIntoVault preserves existing notes and deduplicates colliding names', () => {
  let seq = 0
  const merged = mergeBackupIntoVault({
    existingNotes: [sampleNotes[0]],
    existingFolders: [sampleFolders[0], sampleFolders[1]],
    existingTags: ['existing'],
    backup: {
      format: 'notevault-backup',
      version: 1,
      createdAt: 999,
      vaultName: 'Old Vault',
      mode: 'full',
      folders: [sampleFolders[0], sampleFolders[1], sampleFolders[2]],
      notes: [
        { ...sampleNotes[0], body: 'Backup copy' },
        sampleNotes[1]
      ],
      tags: ['planning', 'life']
    },
    makeId: () => `new-${++seq}`
  })

  assert.equal(merged.restoredNotes, 2)
  assert.equal(merged.restoredFolders, 1)
  assert.equal(merged.notes.length, 3)
  assert.equal(merged.notes[0].body, '# Roadmap')
  assert.equal(merged.notes[1].id, 'note-new-1')
  assert.equal(merged.notes[1].fileName, 'Roadmap (restored).mdx')
  assert.equal(merged.notes[1].body, 'Backup copy')
  assert.equal(merged.notes[2].id, 'note-2')
  assert.deepEqual(merged.tags, ['existing', 'planning', 'life'])
})
