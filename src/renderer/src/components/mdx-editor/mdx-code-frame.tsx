import { useId, useLayoutEffect, useMemo, useRef, useState, type JSX, type ReactNode } from 'react'
import { Check, Code2, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { highlightCode } from './code-highlighting'

const languages = [
  'typescript',
  'javascript',
  'json',
  'html',
  'css',
  'python',
  'bash',
  'sql',
  'markdown',
  'mermaid',
  'mdx'
]

export const codePlaceholder = 'Write code…'

export function MdxCodeFrame({
  value,
  language,
  readOnly,
  onLanguageChange,
  children
}: {
  value: string
  language?: string
  readOnly?: boolean
  onLanguageChange?: (language: string) => void
  children?: ReactNode
}): JSX.Element {
  const listId = useId()
  const [copied, setCopied] = useState<string>()
  const [copyError, setCopyError] = useState(false)
  const [draftLanguage, setDraftLanguage] = useState<string | null>(null)
  const codeContent = useRef<HTMLDivElement>(null)
  const highlightLayer = useRef<HTMLPreElement>(null)
  const highlighted = useMemo(
    () => highlightCode(value, draftLanguage ?? language),
    [value, draftLanguage, language]
  )

  useLayoutEffect(() => {
    const editor = codeContent.current?.querySelector('textarea')
    const layer = highlightLayer.current
    if (editor && layer) layer.scrollTo(editor.scrollLeft, editor.scrollTop)
  }, [highlighted])

  async function copyCode(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(value)
      setCopyError(false)
    } catch {
      setCopyError(true)
    }
  }

  return (
    <section
      className="vault-mdx-code-frame"
      aria-label={onLanguageChange ? 'Code editor' : 'Code preview'}
    >
      <header>
        <Code2 size={17} aria-hidden="true" />
        <input
          key={language}
          aria-label="Code language"
          list={onLanguageChange ? listId : undefined}
          placeholder="Plain text"
          defaultValue={language}
          readOnly={readOnly || !onLanguageChange}
          onChange={(event) => setDraftLanguage(event.currentTarget.value)}
          onBlur={(event) => {
            const input = event.currentTarget
            const next = input.value.trim()
            if (next && /[\s~`]/.test(next)) input.value = language ?? ''
            else if (next !== (language ?? '')) onLanguageChange?.(next)
            setDraftLanguage(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              event.currentTarget.blur()
            }
          }}
        />
        {onLanguageChange && (
          <datalist id={listId}>
            {languages.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        )}
        {copyError && <span role="status">Couldn’t copy</span>}
        <Button type="button" size="sm" variant="ghost" onClick={() => void copyCode()}>
          {copied === value ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copied === value ? 'Copied' : 'Copy'}
        </Button>
      </header>
      <div className="vault-mdx-code-grid">
        <div className="vault-mdx-code-lines" aria-hidden="true">
          {value.split('\n').map((_, index) => (
            <div key={index}>{index + 1}</div>
          ))}
        </div>
        <div
          className="vault-mdx-code-content"
          ref={codeContent}
          data-highlighted={highlighted !== null || undefined}
          onScrollCapture={(event) => {
            if (event.target instanceof HTMLTextAreaElement)
              highlightLayer.current?.scrollTo(event.target.scrollLeft, event.target.scrollTop)
          }}
        >
          {highlighted !== null && (
            <pre className="vault-mdx-code-highlight" ref={highlightLayer} aria-hidden="true">
              <code dangerouslySetInnerHTML={{ __html: highlighted }} />
            </pre>
          )}
          {children ?? (
            <textarea
              rows={1}
              aria-label="Code block"
              placeholder={codePlaceholder}
              readOnly
              wrap="off"
              spellCheck={false}
              value={value}
            />
          )}
        </div>
      </div>
    </section>
  )
}
