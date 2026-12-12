import { fromMarkdown } from 'mdast-util-from-markdown'

export interface MarkdownImage {
  url: string
  alt: string
  title?: string
}

export const calloutKinds = ['NOTE', 'TIP', 'IMPORTANT', 'WARNING', 'CAUTION'] as const
export type CalloutKind = (typeof calloutKinds)[number]
export interface MarkdownCallout {
  kind: CalloutKind
  body: string
}

export function readMarkdownImage(line: string): MarkdownImage | undefined {
  if (!/^ {0,3}!\[/.test(line)) return undefined
  const [paragraph, next] = fromMarkdown(line).children
  if (next || paragraph?.type !== 'paragraph' || paragraph.children.length !== 1) return undefined
  const [image] = paragraph.children
  if (image.type === 'image')
    return { url: image.url, alt: image.alt ?? '', title: image.title ?? undefined }
  return undefined
}

const SAFE_DATA_IMAGE_RE = /^data:image\/(?:png|jpe?g|gif|webp|svg\+xml);base64,[a-z0-9+/=\s]+$/i

export function imageUrl(value: string): string | undefined {
  const trimmed = value.trim()
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return trimmed.replace(/\s+/g, '')
  }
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
  return `![${alt}](<${image.url}>${title})`
}

export function writeMarkdownCallout(callout: MarkdownCallout, newline: string): string {
  return [
    `> [!${callout.kind}]`,
    ...callout.body.split(/\r\n|\r|\n/).map((line) => `> ${line}`)
  ].join(newline)
}
