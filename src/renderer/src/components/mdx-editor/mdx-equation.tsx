import { useLayoutEffect, useRef, type JSX } from 'react'
import { MathfieldElement } from 'mathlive'
import 'mathlive/fonts.css'

MathfieldElement.fontsDirectory = null
MathfieldElement.soundsDirectory = null

export default function Equation({
  value,
  onChange
}: {
  value: string
  onChange: (text: string) => void
}): JSX.Element {
  const host = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const field = new MathfieldElement()
    field.setAttribute('aria-label', 'Equation')
    host.current?.append(field)
    return () => field.remove()
  }, [])
  useLayoutEffect(() => {
    const field = host.current?.firstElementChild as MathfieldElement
    if (field.value !== value) field.setValue(value, { silenceNotifications: true })
    const update = (): void => onChange(field.value)
    field.addEventListener('input', update)
    return () => field.removeEventListener('input', update)
  }, [value, onChange])
  return <div className="nv-equation" ref={host} />
}
