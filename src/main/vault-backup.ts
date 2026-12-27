import { randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import JSZip from 'jszip'
import { managedMediaName, mediaPath } from './pptx-media'
import { mediaReferences } from './vault-media'
import { vaultFilePath } from './vault-path'
import type { VaultFolderRecord, VaultNoteRecord } from './vault-storage'

export const BACKUP_MANIFEST_FILE = 'notevault-backup.json'
export const BACKUP_MEDIA_DIR = 'media'

export interface VaultBackupManifest {
  format: 'notevault-backup'
  version: 1
  createdAt: number
  vaultName: string
  mode: 'full' | 'selected'
  notes: VaultNoteRecord[]
  folders: VaultFolderRecord[]
  tags: string[]
}

export interface VaultBackupPreview {
  filePath: string
  vaultName: string
  createdAt: number
  mode: 'full' | 'selected'
  noteCount: number
  folderCount: number
  tagCount: number
  mediaCount: number
}

export interface VaultBackupMergeResult {
  notes: VaultNoteRecord[]
  folders: VaultFolderRecord[]
  tags: string[]
  restoredNotes: number
  restoredFolders: number
  restoredMedia: number
}

function collectAncestorFolderIds(
  folderIds: Iterable<string>,
  allFolders: VaultFolderRecord[]
): Set<string> {
  const byId = new Map(allFolders.map((f) => [f.id, f]))
  const result = new Set<string>()
  for (const startId of folderIds) {
    let curr: string | undefined = startId
    while (curr && !result.has(curr)) {
      const folder = byId.get(curr)
      if (!folder) break
      result.add(curr)
      curr = folder.parentId
    }
  }
  return result
}

function collectSubtreeFolderIds(
  rootIds: Iterable<string>,
  allFolders: VaultFolderRecord[]
): Set<string> {
  const ids = new Set<string>()
  for (const id of rootIds) ids.add(id)
  let added = true
  while (added) {
    added = false
    for (const folder of allFolders) {
      if (folder.parentId && ids.has(folder.parentId) && !ids.has(folder.id)) {
        ids.add(folder.id)
        added = true
      }
    }
  }
  return ids
}

export function selectBackupItems(params: {
  notes: VaultNoteRecord[]
  folders: VaultFolderRecord[]
  tags?: string[]
  mode: 'full' | 'selected'
  includeTrash?: boolean
  folderIds?: string[]
  noteIds?: string[]
}): { notes: VaultNoteRecord[]; folders: VaultFolderRecord[]; tags: string[] } {
  const { notes, folders, tags = [], mode, includeTrash = false } = params
  if (mode === 'full') {
    const pickedFolders = includeTrash
      ? folders
      : folders.filter((f) => !(f as { trashed?: boolean }).trashed)
    const pickedNotes = includeTrash ? notes : notes.filter((n) => !n.trashed)
    const pickedTags = includeTrash
      ? [...new Set(tags)]
      : [...new Set([...tags.filter((t) => pickedNotes.some((n) => n.tags.includes(t)))])]
    return { notes: pickedNotes, folders: pickedFolders, tags: pickedTags }
  }

  const chosenFolderRoots = new Set(params.folderIds ?? [])
  const folderSubtree = collectSubtreeFolderIds(chosenFolderRoots, folders)
  const chosenNoteIds = new Set(params.noteIds ?? [])

  const pickedNotes = notes.filter(
    (note) =>
      (includeTrash || !note.trashed) &&
      (chosenNoteIds.has(note.id) || (!!note.folder && folderSubtree.has(note.folder)))
  )

  const neededFolderIds = new Set<string>(folderSubtree)
  for (const note of pickedNotes) {
    if (note.folder) neededFolderIds.add(note.folder)
  }
  const allNeededFolders = collectAncestorFolderIds(neededFolderIds, folders)
  const pickedFolders = folders.filter(
    (folder) =>
      allNeededFolders.has(folder.id) &&
      (includeTrash || !(folder as { trashed?: boolean }).trashed)
  )

  const pickedTags = [...new Set(pickedNotes.flatMap((n) => n.tags ?? []))]
  return { notes: pickedNotes, folders: pickedFolders, tags: pickedTags }
}

export async function buildBackupZipBuffer(params: {
  vaultPath: string
  vaultName: string
  notes: VaultNoteRecord[]
  folders: VaultFolderRecord[]
  tags: string[]
  mode: 'full' | 'selected'
  createdAt?: number
}): Promise<{ buffer: Buffer; noteCount: number; folderCount: number; mediaCount: number }> {
  const { vaultPath, vaultName, notes, folders, tags, mode, createdAt = Date.now() } = params
  const zip = new JSZip()
  const manifest: VaultBackupManifest = {
    format: 'notevault-backup',
    version: 1,
    createdAt,
    vaultName,
    mode,
    notes,
    folders,
    tags
  }
  zip.file(BACKUP_MANIFEST_FILE, JSON.stringify(manifest))

  const mediaNames = new Set<string>()
  for (const note of notes) {
    if (typeof note.body !== 'string') continue
    for (const ref of mediaReferences(note.body)) {
      mediaNames.add(ref)
    }
  }

  let mediaCount = 0
  for (const name of mediaNames) {
    if (!managedMediaName.test(name)) continue
    try {
      const file = await mediaPath(vaultPath, `nv-media://vault/${name}`)
      const info = await lstat(file)
      if (!info.isFile()) continue
      const content = await readFile(file)
      zip.file(`${BACKUP_MEDIA_DIR}/${name}`, content)
      mediaCount++
    } catch {
      // Skip missing optional media files so the backup still succeeds.
    }
  }

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 }
  })
  return {
    buffer,
    noteCount: notes.length,
    folderCount: folders.length,
    mediaCount
  }
}

export async function readBackupZip(zipBuffer: Buffer): Promise<{
  manifest: VaultBackupManifest
  zip: JSZip
  mediaNames: string[]
}> {
  const zip = await JSZip.loadAsync(zipBuffer)
  const manifestEntry = zip.file(BACKUP_MANIFEST_FILE)
  if (!manifestEntry) {
    throw new Error('This ZIP file is not a NoteVault backup (missing notevault-backup.json).')
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(await manifestEntry.async('string'))
  } catch {
    throw new Error('The backup manifest inside this ZIP file could not be read.')
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid NoteVault backup format.')
  }
  const obj = parsed as Partial<VaultBackupManifest>
  if (obj.format !== 'notevault-backup' || obj.version !== 1) {
    throw new Error('Unsupported NoteVault backup version.')
  }
  if (!Array.isArray(obj.notes) || !Array.isArray(obj.folders)) {
    throw new Error('The backup manifest is missing notes or folders data.')
  }

  const mediaNames: string[] = []
  for (const [entryPath, entry] of Object.entries(zip.files)) {
    if (entry.dir) continue
    if (!entryPath.startsWith(`${BACKUP_MEDIA_DIR}/`)) continue
    const name = entryPath.slice(BACKUP_MEDIA_DIR.length + 1)
    if (managedMediaName.test(name)) {
      mediaNames.push(name)
    }
  }

  const manifest: VaultBackupManifest = {
    format: 'notevault-backup',
    version: 1,
    createdAt: typeof obj.createdAt === 'number' ? obj.createdAt : Date.now(),
    vaultName: typeof obj.vaultName === 'string' ? obj.vaultName : 'Backup',
    mode: obj.mode === 'selected' ? 'selected' : 'full',
    notes: obj.notes,
    folders: obj.folders,
    tags: Array.isArray(obj.tags) ? obj.tags.filter((t): t is string => typeof t === 'string') : []
  }

  return { manifest, zip, mediaNames }
}

function uniqueRestoredName(base: string, existingNames: Set<string>): string {
  const lower = base.toLowerCase()
  if (!existingNames.has(lower)) return base
  const dot = base.lastIndexOf('.')
  const stem = dot > 0 ? base.slice(0, dot) : base
  const ext = dot > 0 ? base.slice(dot) : ''
  let candidate = `${stem} (restored)${ext}`
  let n = 2
  while (existingNames.has(candidate.toLowerCase())) {
    candidate = `${stem} (restored ${n})${ext}`
    n++
  }
  return candidate
}

export function mergeBackupIntoVault(params: {
  existingNotes: VaultNoteRecord[]
  existingFolders: VaultFolderRecord[]
  existingTags: string[]
  backup: VaultBackupManifest
  makeId?: () => string
}): Omit<VaultBackupMergeResult, 'restoredMedia'> {
  const { existingNotes, existingFolders, existingTags, backup, makeId = randomUUID } = params

  const existingFolderById = new Map(existingFolders.map((f) => [f.id, f]))
  const folderIdMap = new Map<string, string>()
  const addedFolders: VaultFolderRecord[] = []

  for (const folder of backup.folders) {
    if (!folder || typeof folder.id !== 'string' || typeof folder.title !== 'string') continue
    const match = existingFolderById.get(folder.id)
    if (match && match.title === folder.title && !(match as { trashed?: boolean }).trashed) {
      folderIdMap.set(folder.id, match.id)
    } else if (match) {
      const nextId = `folder:${makeId()}`
      folderIdMap.set(folder.id, nextId)
    } else {
      folderIdMap.set(folder.id, folder.id)
    }
  }

  for (const folder of backup.folders) {
    if (!folder || typeof folder.id !== 'string' || typeof folder.title !== 'string') continue
    const mappedId = folderIdMap.get(folder.id)
    if (!mappedId || existingFolderById.has(mappedId)) continue
    const mappedParent =
      folder.parentId && folderIdMap.has(folder.parentId)
        ? folderIdMap.get(folder.parentId)
        : folder.parentId && existingFolderById.has(folder.parentId)
          ? folder.parentId
          : undefined
    addedFolders.push({
      ...folder,
      id: mappedId,
      parentId: mappedParent
    })
  }

  const existingNoteIds = new Set(existingNotes.map((n) => n.id))
  const namesByFolder = new Map<string, Set<string>>()
  for (const note of existingNotes) {
    if (note.trashed) continue
    const key = note.folder ?? '__root__'
    let set = namesByFolder.get(key)
    if (!set) {
      set = new Set()
      namesByFolder.set(key, set)
    }
    const label = note.fileName ?? note.title
    if (label) set.add(label.toLowerCase())
  }

  const addedNotes: VaultNoteRecord[] = []
  for (const note of backup.notes) {
    if (!note || typeof note.id !== 'string') continue
    const targetFolder =
      note.folder && folderIdMap.has(note.folder)
        ? folderIdMap.get(note.folder)!
        : note.folder && existingFolderById.has(note.folder)
          ? note.folder
          : null
    const id = existingNoteIds.has(note.id) ? `note-${makeId()}` : note.id
    existingNoteIds.add(id)

    const key = targetFolder ?? '__root__'
    let nameSet = namesByFolder.get(key)
    if (!nameSet) {
      nameSet = new Set()
      namesByFolder.set(key, nameSet)
    }

    let fileName = note.fileName
    let title = note.title
    if (fileName) {
      fileName = uniqueRestoredName(fileName, nameSet)
      nameSet.add(fileName.toLowerCase())
    } else if (title) {
      title = uniqueRestoredName(title, nameSet)
      nameSet.add(title.toLowerCase())
    }

    addedNotes.push({
      ...note,
      id,
      fileName,
      title,
      folder: targetFolder,
      tags: Array.isArray(note.tags) ? note.tags : [],
      externalPath: undefined
    })
  }

  const mergedTags = [
    ...new Set([
      ...existingTags,
      ...backup.tags,
      ...addedNotes.flatMap((n) => n.tags)
    ])
  ]

  return {
    notes: [...existingNotes, ...addedNotes],
    folders: [...existingFolders, ...addedFolders],
    tags: mergedTags,
    restoredNotes: addedNotes.length,
    restoredFolders: addedFolders.length
  }
}

export async function restoreMediaFromZip(
  vaultPath: string,
  zip: JSZip,
  mediaNames: string[]
): Promise<number> {
  if (mediaNames.length === 0) return 0
  const mediaDir = await vaultFilePath(vaultPath, join('.notevault', 'media'), true)
  await mkdir(mediaDir, { recursive: true })

  let restored = 0
  for (const name of mediaNames) {
    if (!managedMediaName.test(name)) continue
    const entry = zip.file(`${BACKUP_MEDIA_DIR}/${name}`)
    if (!entry) continue
    const dest = await mediaPath(vaultPath, `nv-media://vault/${name}`)
    try {
      await lstat(dest)
      continue
    } catch {
      // File does not exist yet; write it.
    }
    const content = await entry.async('nodebuffer')
    await writeFile(dest, content)
    restored++
  }
  return restored
}
