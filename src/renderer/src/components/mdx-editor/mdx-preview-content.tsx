import { useCallback, useMemo, useRef, useState, type JSX, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { markdownPreview } from './markdown-preview'
import { MdxWidget } from './mdx-widget'
import { MdxCodeFrame } from './mdx-code-frame'
import { MdxMermaidPreview } from './mdx-mermaid-preview'

function openPreviewLink(event: MouseEvent<HTMLDivElement>): void {
  const link = event.target instanceof Element ? event.target.closest('a') : null
  if (!link || link.hasAttribute('download')) return
  event.preventDefault()
  const url = link.getAttribute('href')
  if (url && /^https?:\/\//i.test(url)) window.open(url, '_blank', 'noopener,noreferrer')
}

export function MdxPreviewContent({ value }: { value: string }): JSX.Element {
  const { html, codeBlocks } = useMemo(() => markdownPreview(value), [value])
  const markup = useMemo(() => ({ __html: html }), [html])
  // Keep portal containers alive when Split replaces the surrounding Markdown HTML.
  const hosts = useRef(new Map<string, HTMLDivElement>())
  const [targets, setTargets] = useState<{
    slots: { key: string; node: HTMLDivElement; block: (typeof codeBlocks)[number] }[]
    headings: HTMLElement[]
  }>()
  const bindSlots = useCallback(
    (root: HTMLDivElement | null) => {
      if (!root) return
      const next = new Map<string, HTMLDivElement>()
      const counts = new Map<string, number>()
      const headings = Array.from(root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6')).filter(
        (el) => !el.closest('.vault-preview-code-slot')
      )
      const slots = Array.from(
        root.querySelectorAll<HTMLDivElement>('.vault-preview-code-slot[data-vault-code-slot]')
      ).flatMap((slot) => {
        if (slot.parentElement?.closest('.vault-preview-code-slot')) return []
        const block = codeBlocks[Number(slot.dataset.vaultCodeSlot)]
        if (!block) return []
        const language = block.language?.toLowerCase() ?? ''
        const ordinal = counts.get(language) ?? 0
        counts.set(language, ordinal + 1)
        const key = language + '-' + ordinal
        const node = hosts.current.get(key) ?? document.createElement('div')
        node.className = 'vault-preview-code-slot'
        node.dataset.vaultCodeSlot = slot.dataset.vaultCodeSlot
        if (slot !== node) slot.replaceWith(node)
        next.set(key, node)
        return [{ key, node, block }]
      })
      hosts.current = next
      setTargets({ headings, slots })
    },
    [codeBlocks]
  )

  return (
    <>
      <div
        ref={bindSlots}
        onClick={openPreviewLink}
        onAuxClick={openPreviewLink}
        dangerouslySetInnerHTML={markup}
      />
      {targets?.slots.map(({ key, node, block }) =>
        createPortal(
          block.language?.toLowerCase() === 'mermaid' ? (
            <MdxMermaidPreview key={block.value} value={block.value} />
          ) : block.language && (block.language.startsWith('nv-') || block.language === 'math') ? (
            <MdxWidget
              headings={targets.headings.map((el) => ({
                title: el.textContent ?? '',
                level: Number(el.tagName[1]),
                jump: () => el.scrollIntoView({ block: 'start' })
              }))}
              language={block.language}
              value={block.value}
            />
          ) : (
            <MdxCodeFrame value={block.value} language={block.language} />
          ),
          node,
          key
        )
      )}
    </>
  )
}
