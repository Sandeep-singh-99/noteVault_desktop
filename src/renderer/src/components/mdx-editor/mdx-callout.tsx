import type { JSX, RefCallback } from 'react'
import { Info } from 'lucide-react'
import { calloutKinds, type CalloutKind, type MarkdownCallout } from './markdown-media'

export function MdxCallout({
  callout,
  readOnly,
  inputRef,
  onChange,
  onExit
}: {
  callout: MarkdownCallout
  readOnly?: boolean
  inputRef: RefCallback<HTMLTextAreaElement>
  onChange: (callout: MarkdownCallout) => void
  onExit: () => void
}): JSX.Element {
  return (
    <aside className="vault-mdx-callout" data-tone={callout.kind}>
      <div className="vault-mdx-callout-heading">
        <Info size={17} aria-hidden="true" />
        <select
          aria-label="Callout type"
          disabled={readOnly}
          value={callout.kind}
          onChange={(event) => onChange({ ...callout, kind: event.target.value as CalloutKind })}
        >
          {calloutKinds.map((kind) => (
            <option key={kind} value={kind} data-tone={kind}>
              {kind[0] + kind.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
      </div>
      <textarea
        rows={1}
        ref={inputRef}
        aria-label="Callout text"
        placeholder="Write a callout…"
        value={callout.body}
        readOnly={readOnly}
        onChange={(event) => onChange({ ...callout, body: event.target.value })}
        onKeyDown={(event) => {
          if (!readOnly && event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault()
            onExit()
          }
        }}
      />
    </aside>
  )
}
