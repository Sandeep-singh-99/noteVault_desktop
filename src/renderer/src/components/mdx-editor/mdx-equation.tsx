import { useEffect, useLayoutEffect, useRef, useState, type JSX } from 'react'
import { Check, Code2, Copy, Eye, Sigma } from 'lucide-react'
import { MathfieldElement } from 'mathlive'
import 'mathlive/fonts.css'
import katex from 'katex'

MathfieldElement.fontsDirectory = null
MathfieldElement.soundsDirectory = null

const QUICK_SYMBOLS: { label: string; latex: string; title: string }[] = [
  { label: 'x²', latex: '^{2}', title: 'Superscript' },
  { label: 'xₙ', latex: '_{n}', title: 'Subscript' },
  { label: 'a/b', latex: '\\frac{#0}{#?}', title: 'Fraction' },
  { label: '√x', latex: '\\sqrt{#0}', title: 'Square root' },
  { label: '∑', latex: '\\sum_{i=1}^{n}', title: 'Summation' },
  { label: '∫', latex: '\\int_{a}^{b}', title: 'Integral' },
  { label: 'π', latex: '\\pi', title: 'Pi' },
  { label: 'θ', latex: '\\theta', title: 'Theta' },
  { label: '∞', latex: '\\infty', title: 'Infinity' },
  { label: '≤', latex: '\\le', title: 'Less than or equal' },
  { label: '≥', latex: '\\ge', title: 'Greater than or equal' },
  { label: '≠', latex: '\\ne', title: 'Not equal' },
  { label: '→', latex: '\\to', title: 'Arrow' }
]

const RAW_SYMBOLS: Record<string, string> = {
  '\\frac{#0}{#?}': '\\frac{}{}',
  '\\sqrt{#0}': '\\sqrt{}'
}

export default function Equation({
  value,
  onChange
}: {
  value: string
  onChange: (text: string) => void
}): JSX.Element {
  const host = useRef<HTMLDivElement>(null)
  const fieldRef = useRef<MathfieldElement | null>(null)
  const onChangeRef = useRef(onChange)
  const [mode, setMode] = useState<'visual' | 'latex'>('visual')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useLayoutEffect(() => {
    if (mode !== 'visual') return
    const container = host.current
    if (!container) return

    const field = new MathfieldElement()
    field.setAttribute('aria-label', 'Equation')
    field.mathVirtualKeyboardPolicy = 'manual'
    field.placeholder = '\\text{Type an equation…}'
    fieldRef.current = field
    container.append(field)

    const handleInput = (): void => {
      onChangeRef.current(field.value)
    }
    field.addEventListener('input', handleInput)

    return () => {
      field.removeEventListener('input', handleInput)
      field.remove()
      if (fieldRef.current === field) fieldRef.current = null
    }
  }, [mode])

  useLayoutEffect(() => {
    if (mode !== 'visual') return
    const field = fieldRef.current
    if (!field) return
    if (field.value !== value) {
      field.setValue(value, { silenceNotifications: true })
    }
  }, [value, mode])

  function insertSymbol(latex: string): void {
    if (mode === 'visual' && fieldRef.current) {
      fieldRef.current.insert(latex, { focus: true })
      onChangeRef.current(fieldRef.current.value)
      return
    }
    const raw = RAW_SYMBOLS[latex] ?? latex
    onChange(value ? `${value} ${raw}` : raw)
  }

  async function copyLatex(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  const previewHtml =
    mode === 'latex' && value.trim()
      ? katex.renderToString(value, {
          throwOnError: false,
          displayMode: true,
          trust: false,
          maxSize: 20
        })
      : ''

  return (
    <section className="nv-equation-card" aria-label="Math equation">
      <header className="nv-equation-bar">
        <span className="nv-equation-title">
          <Sigma size={15} aria-hidden="true" />
          <strong>Equation</strong>
        </span>
        <div className="nv-equation-actions">
          <button
            type="button"
            className="nv-equation-btn"
            aria-label={mode === 'visual' ? 'Edit LaTeX source' : 'Switch to visual editor'}
            onClick={() => setMode(mode === 'visual' ? 'latex' : 'visual')}
          >
            {mode === 'visual' ? (
              <>
                <Code2 size={13} aria-hidden="true" />
                LaTeX
              </>
            ) : (
              <>
                <Eye size={13} aria-hidden="true" />
                Visual
              </>
            )}
          </button>
          <button
            type="button"
            className="nv-equation-btn"
            disabled={!value.trim()}
            aria-label="Copy LaTeX"
            onClick={() => void copyLatex()}
          >
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </header>

      <div className="nv-equation-symbols" role="toolbar" aria-label="Insert math symbol">
        {QUICK_SYMBOLS.map((sym) => (
          <button
            key={sym.label}
            type="button"
            className="nv-equation-symbol"
            title={sym.title}
            aria-label={`Insert ${sym.title}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => insertSymbol(sym.latex)}
          >
            {sym.label}
          </button>
        ))}
      </div>

      {mode === 'visual' ? (
        <div className="nv-equation" ref={host} />
      ) : (
        <div className="nv-equation-latex">
          <textarea
            autoFocus
            rows={2}
            spellCheck={false}
            aria-label="LaTeX equation source"
            placeholder="e.g. E = mc^2"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          {previewHtml ? (
            <div
              className="nv-equation-preview overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          ) : (
            <p className="nv-equation-empty">Preview will appear here as you type LaTeX.</p>
          )}
        </div>
      )}
    </section>
  )
}
