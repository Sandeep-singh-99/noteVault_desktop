import { createHash, randomUUID } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { basename, dirname, extname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import type JSZip from 'jszip'
import { vaultFilePath } from './vault-path'

const types: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml'
}
export const mediaExtensions = ['mp4', 'webm', 'mp3', 'wav', 'ogg', 'm4a']
const prefix = 'nv-media://vault/'
export const managedMediaName = /^[a-f0-9]{64}\.(mp4|webm|mp3|wav|ogg|m4a|png|jpg|jpeg|webp|gif|svg)$/
// The ZIP writer uses classic 32-bit offsets. Leave space for the rest of the presentation.
const maxMediaBytes = 3 * 1024 ** 3

export async function mediaPath(root: string, src: string): Promise<string> {
  const name = src.slice(prefix.length)
  if (!src.startsWith(prefix) || !managedMediaName.test(name))
    throw Error('Invalid presentation media reference.')
  return vaultFilePath(root, join('.notevault', 'media', name), true)
}

export async function storeMediaBuffer(root: string, bytes: Buffer, rawExt: string): Promise<string> {
  const ext = rawExt.toLowerCase().replace(/^\./, '')
  if (!Object.hasOwn(types, ext)) throw Error('Unsupported media format.')
  const hash = createHash('sha256').update(bytes).digest('hex')
  const src = `${prefix}${hash}.${ext}`
  const dest = await mediaPath(root, src)
  await mkdir(dirname(dest), { recursive: true })
  const existing = await stat(dest).catch((e: NodeJS.ErrnoException) => {
    if (e.code !== 'ENOENT') throw e
    return null
  })
  if (!existing || existing.size !== bytes.length) {
    const temp = await vaultFilePath(root, join('.notevault', 'media', randomUUID() + '.tmp'), true)
    try {
      const { writeFile } = await import('node:fs/promises')
      await writeFile(temp, bytes)
      await rename(temp, dest)
    } finally {
      await rm(temp, { force: true }).catch(() => undefined)
    }
  }
  return src
}

export async function storeMedia(root: string, path: string) {
  const ext = extname(path).slice(1).toLowerCase()
  if (!Object.hasOwn(types, ext)) throw Error('Choose MP4, WebM, MP3, WAV, OGG or M4A.')
  const info = await stat(path)
  if (!info.isFile() || !info.size) throw Error('Choose a non-empty video or audio file.')
  if (info.size > maxMediaBytes)
    throw Error('Choose a media file under 3 GiB for PowerPoint export.')
  const temp = await vaultFilePath(root, join('.notevault', 'media', randomUUID() + '.tmp'), true)
  await mkdir(dirname(temp), { recursive: true })
  const hash = createHash('sha256')
  try {
    const input = createReadStream(path)
    input.on('data', (chunk) => hash.update(chunk))
    await pipeline(input, createWriteStream(temp, { flags: 'wx' }))
    if (input.bytesRead !== info.size) throw Error('The file changed during import. Try again.')
    const src = prefix + hash.digest('hex') + '.' + ext
    const dest = await mediaPath(root, src)
    const existing = await stat(dest).catch((e: NodeJS.ErrnoException) => {
      if (e.code !== 'ENOENT') throw e
      return null
    })
    if (!existing || existing.size !== input.bytesRead) await rename(temp, dest)
    return { src, name: basename(path), type: types[ext].startsWith('audio/') ? 'audio' : 'video' }
  } finally {
    await rm(temp, { force: true }).catch(() => undefined)
  }
}

export async function mediaResponse(root: string, request: Request): Promise<Response> {
  try {
    const path = await mediaPath(root, request.url)
    const { size } = await stat(path)
    const range = request.headers.get('range')
    let start = 0,
      end = size - 1
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range)
      if (m) {
        start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]))
        if (m[1] && m[2]) end = Math.min(end, Number(m[2]))
      }
      if (!m || start > end)
        return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } })
    }
    const headers = new Headers({
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Type': types[extname(path).slice(1)],
      'Cache-Control': 'no-store'
    })
    if (range) headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size)
    const stream =
      request.method === 'HEAD'
        ? null
        : Readable.toWeb(createReadStream(path, { start, end, signal: request.signal }), {
            strategy: { highWaterMark: 1 }
          })
    return new Response(stream as BodyInit | null, { status: range ? 206 : 200, headers })
  } catch {
    return new Response(null, { status: 404 })
  }
}

// Give PptxGenJS tiny stand-ins so it creates media relationships without base64-encoding the files.
export class PresentationMedia {
  private sources = new Map<string, string>()
  placeholder(src: string): { data: string; extn: string } | undefined {
    if (!src.startsWith(prefix)) return
    const extn = extname(src).slice(1)
    if (!managedMediaName.test(src.slice(prefix.length))) throw Error('Invalid media reference.')
    const marker = randomUUID()
    this.sources.set(marker, src)
    return {
      data: 'data:' + types[extn] + ';base64,' + Buffer.from(marker).toString('base64'),
      extn
    }
  }
  get pending(): boolean {
    return this.sources.size > 0
  }
  async attach(zip: JSZip, root: string): Promise<void> {
    let total = 0
    const matched = new Set<string>()
    for (const entry of zip.file(/^ppt\/media\/media-/)) {
      const marker = await entry.async('string')
      const src = this.sources.get(marker)
      if (!src) continue
      const path = await mediaPath(root, src)
      total += (await stat(path)).size
      if (total > maxMediaBytes) throw Error('PowerPoint media exceeds the 3 GiB export limit.')
      matched.add(marker)
      // Open only the currently written file, even for decks with hundreds of clips.
      const stream = Readable.from(
        (async function* () {
          yield* createReadStream(path)
        })(),
        { objectMode: false }
      )
      zip.file(entry.name, stream, { compression: 'STORE' })
    }
    if (matched.size !== this.sources.size) throw Error('Could not embed the presentation media.')
  }
}
