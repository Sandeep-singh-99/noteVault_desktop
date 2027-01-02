import { useEffect, useState, type JSX } from 'react'

type KatexModule = typeof import('katex').default

let cachedKatex: KatexModule | null = null
let katexPromise: Promise<KatexModule> | null = null

function loadKatex(): Promise<KatexModule> {
  if (cachedKatex) return Promise.resolve(cachedKatex)
  katexPromise ??= Promise.all([
    import('katex'),
    import('katex/dist/katex.min.css')
  ]).then(([mod]) => {
    cachedKatex = mod.default
    return mod.default
  })
  return katexPromise
}

export interface LazyKatexProps {
  value: string
  displayMode?: boolean
  maxSize?: number
  maxExpand?: number
  className?: string
  inline?: boolean
}

function renderSync(
  katex: KatexModule,
  value: string,
  displayMode: boolean,
  maxSize: number,
  maxExpand?: number
): string | null {
  try {
    return katex.renderToString(value, {
      displayMode,
      throwOnError: false,
      trust: false,
      maxSize,
      ...(maxExpand !== undefined ? { maxExpand } : {})
    })
  } catch {
    return null
  }
}

/** Lazily loads KaTeX and its stylesheet only when a math block is rendered. */
export function LazyKatex({
  value,
  displayMode = true,
  maxSize = 20,
  maxExpand,
  className,
  inline = false
}: LazyKatexProps): JSX.Element {
  const [katex, setKatex] = useState<KatexModule | null>(() => cachedKatex)

  useEffect(() => {
    if (katex) return
    let active = true
    void loadKatex().then((mod) => {
      if (active) setKatex(mod)
    })
    return () => {
      active = false
    }
  }, [katex])

  const html = katex ? renderSync(katex, value, displayMode, maxSize, maxExpand) : null

  if (html !== null) {
    if (inline) {
      return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />
    }
    return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />
  }

  return inline ? (
    <code className={className}>{value}</code>
  ) : (
    <pre className={className ?? 'text-left text-xs text-muted-foreground'}>{value}</pre>
  )
}
