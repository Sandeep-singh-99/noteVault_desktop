import { createRef } from 'react'

// The opener renders the editor through a portal. Only it owns the vault and save queue.
export function openDocumentWindow(id: string, onClose: () => void) {
  const child = window.open('about:blank', 'notevault-document-' + encodeURIComponent(id))
  if (!child) return
  const doc = child.document
  const base = doc.createElement('base')
  base.href = document.baseURI
  doc.head.append(base)
  doc.body.className = 'vault-shell'
  const host = doc.createElement('main')
  host.className = 'vault-main min-h-0'
  doc.body.append(host)
  const syncTheme = (): void => {
    const root = document.documentElement
    doc.documentElement.className = root.className
    doc.documentElement.style.cssText = root.style.cssText
    for (const name of [
      'data-theme',
      'data-transparent-chrome',
      'data-glass',
      'data-wallpaper',
      'data-radius',
      'data-density',
      'data-motion',
      'data-ui-font',
      'data-note-font',
      'data-code-font',
      'data-note-size',
      'data-code-size',
      'data-doc-width',
      'data-palette',
      'data-accent',
      'data-workspace-effect',
      'data-accent-effect',
      'data-native-material',
      'data-white-accent'
    ]) {
      const value = root.getAttribute(name)
      if (value === null) doc.documentElement.removeAttribute(name)
      else doc.documentElement.setAttribute(name, value)
    }
  }
  const syncStyles = (): void => {
    doc.head.querySelectorAll('[data-workspace-style]').forEach((node) => node.remove())
    document.head.querySelectorAll('link[rel="stylesheet"],style').forEach((node) => {
      const copy = node.cloneNode(true) as HTMLElement
      copy.setAttribute('data-workspace-style', '')
      doc.head.append(copy)
    })
  }
  syncStyles()
  syncTheme()
  const styles = new MutationObserver(syncStyles)
  const theme = new MutationObserver(syncTheme)
  styles.observe(document.head, { childList: true, subtree: true })
  theme.observe(document.documentElement, { attributes: true })
  const drawing = createRef<(() => void) | null>()
  const title = createRef<HTMLTextAreaElement>()
  child.addEventListener(
    'pagehide',
    () => {
      styles.disconnect()
      theme.disconnect()
      drawing.current?.()
      onClose()
    },
    { once: true }
  )
  return { id, child, host, drawing, title }
}

export type DocumentWindow = NonNullable<ReturnType<typeof openDocumentWindow>>
