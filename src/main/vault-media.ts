import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { lstat, readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { StorageReport } from '../preload/index.d'
import { managedMediaName, mediaPath } from './pptx-media'
import { vaultFilePath } from './vault-path'

const mediaFolder = join('.notevault', 'media')

// Scan the complete serialized body, including nested, stringified slide versions.
export function mediaReferences(body: string): Set<string> {
  const names = new Set<string>()
  for (const [name] of body.matchAll(/\b[a-f0-9]{64}\.[a-z0-9]+/gi)) {
    if (managedMediaName.test(name.toLowerCase())) names.add(name.toLowerCase())
  }
  return names
}

export async function unusedMedia(
  root: string,
  protectedNames: Set<string>
): Promise<Map<string, number>> {
  const folder = await vaultFilePath(root, mediaFolder, true)
  const entries = await readdir(folder, { withFileTypes: true }).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return []
      throw error
    }
  )
  const unused = new Map<string, number>()
  for (const entry of entries) {
    if (!entry.isFile() || !managedMediaName.test(entry.name) || protectedNames.has(entry.name))
      continue
    const info = await lstat(await mediaPath(root, 'nv-media://vault/' + entry.name))
    if (info.isFile()) unused.set(entry.name, info.size)
  }
  return unused
}

export async function removeUnused(
  root: string,
  candidates: Map<string, number>
): Promise<StorageReport['removed']> {
  const removed = { count: 0, bytes: 0 }
  for (const [name, size] of candidates) {
    const file = await mediaPath(root, 'nv-media://vault/' + name)
    const info = await lstat(file)
    if (!info.isFile() || info.size !== size) continue
    await unlink(file)
    removed.count++
    removed.bytes += size
  }
  return removed
}

function category(name: string): keyof StorageReport['sizes'] {
  if (/\.(png|jpe?g|gif|webp|svg|avif|bmp|heic)$/i.test(name)) return 'images'
  if (/\.(mp4|webm|mov|avi|mkv)$/i.test(name)) return 'video'
  if (/\.(mp3|wav|ogg|m4a|flac|aac)$/i.test(name)) return 'audio'
  if (/\.(mdx?|docx|pptx|xlsx|excalidraw|archflow|csv|json|ya?ml|sql|env|txt|pdf)$/i.test(name))
    return 'documents'
  return 'other'
}

export async function storageReport(
  root: string,
  bodies: string[],
  unused: Map<string, number>,
  removed: StorageReport['removed']
): Promise<StorageReport> {
  const report: StorageReport = {
    total: 0,
    sizes: { images: 0, video: 0, audio: 0, documents: 0, other: 0 },
    embedded: { images: 0, video: 0, audio: 0 },
    unused: { count: unused.size, bytes: [...unused.values()].reduce((a, b) => a + b, 0) },
    duplicates: { count: 0, bytes: 0 },
    removed
  }
  const hashes = new Set<string>()
  const filesBySize = new Map<number, string[]>()
  const embeddedSizes = new Set<number>()
  function record(hash: string, size: number): void {
    if (hashes.has(hash)) {
      report.duplicates.count++
      report.duplicates.bytes += size
    }
    hashes.add(hash)
  }
  // Embedded bytes are already included in the files on disk. Count each logical
  // body once, without counting the index and exported document as two copies.
  for (const body of bodies) {
    for (const [, type, data] of body.matchAll(
      /data:(image|video|audio)\/[\w.+-]+;base64,([a-z0-9+/]+=*)/gi
    )) {
      const bytes = Buffer.from(data, 'base64')
      const kind = type.toLowerCase()
      report.embedded[kind === 'audio' ? 'audio' : kind === 'video' ? 'video' : 'images'] +=
        bytes.length
      embeddedSizes.add(bytes.length)
      record(createHash('sha256').update(bytes).digest('hex'), bytes.length)
    }
  }
  async function walk(directory: string): Promise<void> {
    for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue
      const rel = join(directory, entry.name)
      if (entry.isDirectory()) {
        await walk(rel)
      } else if (entry.isFile()) {
        const info = await lstat(join(root, rel))
        if (!info.isFile()) continue
        const kind =
          directory.startsWith('.notevault') && directory !== mediaFolder
            ? 'other'
            : category(entry.name)
        report.sizes[kind] += info.size
        report.total += info.size
        if (kind !== 'documents' && kind !== 'other' && info.size) {
          const files = filesBySize.get(info.size) ?? []
          files.push(rel)
          filesBySize.set(info.size, files)
        }
      }
    }
  }
  await walk('')
  // Stream only possible matches, including duplicates with different extensions.
  for (const [size, files] of filesBySize) {
    if (files.length === 1 && !embeddedSizes.has(size)) continue
    for (const file of files) {
      const hash = createHash('sha256')
      for await (const chunk of createReadStream(await vaultFilePath(root, file, true)))
        hash.update(chunk)
      record(hash.digest('hex'), size)
    }
  }
  return report
}
