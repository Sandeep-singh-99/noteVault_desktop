import { useCallback, useMemo, useState, type JSX, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
import { markdownPreview } from './markdown-preview'
import { MdxCodeFrame } from './mdx-code-frame'
import { MdxMermaidPreview } from './mdx-mermaid-preview'

function openPreviewLink(event: MouseEvent<HTMLDivElement>): void {
  const link = event.target instanceof Element ? event.target.closest('a') : null
  if (!link) return
  event.preventDefault()
  const url = link.getAttribute('href')
  if (url && /^https?:\/\//i.test(url)) window.open(url, '_blank', 'noopener,noreferrer')
}

export function MdxPreviewContent({ value }: { value: string }): JSX.Element {
  const { html, codeBlocks } = useMemo(() => markdownPreview(value), [value])
  const markup = useMemo(() => ({ __html: html }), [html])
  const [targets, setTargets] = useState<{ html: string; nodes: HTMLDivElement[] }>()
  const bindSlots = useCallback(
    (root: HTMLDivElement | null) => {
      if (root && codeBlocks.length) {
        setTargets({
          html,
          nodes: Array.from(root.querySelectorAll<HTMLDivElement>('[data-vault-code-slot]'))
        })
      }
    },
    [html, codeBlocks.length]
  )

  return (
    <>
      <div
        ref={bindSlots}
        onClick={openPreviewLink}
        onAuxClick={openPreviewLink}
        dangerouslySetInnerHTML={markup}
      />
      {targets?.html === html &&
        targets.nodes.map((node) => {
          const index = Number(node.dataset.vaultCodeSlot)
          const block = codeBlocks[index]
          return block
            ? createPortal(
                block.language?.toLowerCase() === 'mermaid' ? (
                  <MdxMermaidPreview key={block.value} value={block.value} />
                ) : (
                  <MdxCodeFrame value={block.value} language={block.language} />
                ),
                node,
                index
              )
            : null
        })}
    </>
  )
}
