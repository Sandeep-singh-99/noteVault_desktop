export function youtubeId(value: string): string | null {
  const raw = value.trim()
  const valid = (id: string | null | undefined): string | null =>
    id && /^[\w-]{11}$/.test(id) ? id : null
  if (valid(raw)) return raw
  const url = URL.parse(raw)
  if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password)
    return null
  const [path, id] = url.pathname.slice(1).split('/')
  const host = url.hostname.replace(/^www\./, '')
  if (host === 'youtu.be') return valid(path)
  if (!['youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com'].includes(host))
    return null
  if (path === 'watch') return valid(url.searchParams.get('v'))
  return ['embed', 'shorts', 'live'].includes(path) ? valid(id) : null
}

export function treeLines(value: string): { depth: number; name: string; folder: boolean }[] {
  const lines = value
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => line.replace(/\t/g, '  '))
  return lines.map((line, i) => {
    const name = line.trim()
    const indent = line.length - line.trimStart().length
    const next = lines[i + 1] ?? ''
    return {
      name,
      depth: Math.floor(indent / 2),
      folder: name.endsWith('/') || next.length - next.trimStart().length > indent
    }
  })
}

export function progressValue(text: string): number {
  const value = parseFloat(text)
  return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0
}
