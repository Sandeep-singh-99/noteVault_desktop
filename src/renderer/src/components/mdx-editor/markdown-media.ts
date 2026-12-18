import { fromMarkdown } from 'mdast-util-from-markdown'

export interface MarkdownImage {
  url: string
  alt: string
  title?: string
  link?: string
  width?: number
}

export const calloutKinds = ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'] as const
export type CalloutKind = (typeof calloutKinds)[number]
export interface MarkdownCallout {
  kind: CalloutKind
  body: string
}

export function readMarkdownImage(line: string): MarkdownImage | undefined {
  if (!/^ {0,3}\[?!\[/.test(line)) return undefined
  const size = / <!-- nv-width=([1-9]\d{0,4}) -->\s*$/.exec(line)
  if (size) line = line.slice(0, size.index)
  // Parse captions and titles normally, without tokenizing megabytes of image bytes.
  const prefix = /^ {0,3}\[?!\[(?:\\.|[^\]\\[])*\]\(<(?=data:image\/)/.exec(line)?.[0]
  const end = prefix ? line.indexOf('>', prefix.length) : -1
  const data = prefix && end > 0 ? line.slice(prefix.length, end) : ''
  const embedded = SAFE_DATA_IMAGE_RE.test(data)
  const source = embedded ? prefix + 'image' + line.slice(end) : line
  const [paragraph, next] = fromMarkdown(source).children
  if (next || paragraph?.type !== 'paragraph' || paragraph.children.length !== 1) return undefined
  const [node] = paragraph.children
  const link = node.type === 'link' ? websiteUrl(node.url) : undefined
  if (node.type === 'link' && (!link || node.children.length !== 1 || node.title)) return undefined
  const image = node.type === 'link' ? node.children[0] : node
  if (image.type === 'image')
    return {
      url: embedded && image.url === 'image' ? data : image.url,
      alt: image.alt ?? '',
      title: image.title ?? undefined,
      ...(link && { link }),
      ...(size && { width: Number(size[1]) })
    }
  return undefined
}

const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpe?g|gif|webp|svg\+xml);base64,[a-z0-9+/=\s]+$/i

export function imageUrl(value: string): string | undefined {
  const trimmed = value.trim()
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed.replace(/\s+/g, '')
  }
  return websiteUrl(trimmed)
}

export function websiteUrl(value: string): string | undefined {
  const trimmed = value.trim()
  if (!/^https?:\/\//i.test(trimmed)) return undefined
  try {
    const url = new URL(trimmed)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) {
      return url.href.replace(/</g, '%3C').replace(/>/g, '%3E')
    }
  } catch {
    return undefined
  }
  return undefined
}

export function writeMarkdownImage(image: MarkdownImage): string {
  const alt = image.alt.replace(/\r?\n/g, ' ').replace(/\\|\[|\]/g, '\\$&')
  const title = image.title
    ? ` "${image.title.replace(/\r?\n/g, ' ').replace(/\\|"/g, '\\$&')}"`
    : ''
  const markdown = `![${alt}](<${image.url}>${title})`
  const link = image.link && websiteUrl(image.link)
  const linked = link ? `[${markdown}](<${link.replace(/&/g, '&amp;')}>)` : markdown
  return image.width ? `${linked} <!-- nv-width=${image.width} -->` : linked
}

export function writeMarkdownCallout(callout: MarkdownCallout, newline: string): string {
  return [
    `> [!${callout.kind}]`,
    ...callout.body.split(/\r\n|\r|\n/).map((line) => `> ${line}`)
  ].join(newline)
}
