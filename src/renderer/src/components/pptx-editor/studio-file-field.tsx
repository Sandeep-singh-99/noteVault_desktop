import type { JSX } from 'react'

export function FileField({
  label,
  accept,
  action
}: {
  label: string
  accept: string
  action: (file: File) => void
}): JSX.Element {
  return (
    <label className="nv-file">
      {label}
      <input
        type="file"
        accept={accept}
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) action(f)
        }}
      />
    </label>
  )
}
