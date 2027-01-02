import { ChevronDown, ImageIcon, Layers, MoveHorizontal, Type, Zap } from 'lucide-react'
import { useRef, type JSX } from 'react'
import { setWallpaper, useWallpaper } from '@/lib/wallpaper'
import {
  codeFonts,
  textFonts,
  densities,
  motionSpeeds,
  type Appearance
} from '@/lib/desktop-colors'

function Choices<T extends string>({
  label,
  values,
  selected,
  change
}: {
  label: string
  values: readonly T[]
  selected: T
  change: (value: T) => void
}): JSX.Element {
  return (
    <div className="nv-choice-row" role="group" aria-label={label}>
      {values.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === selected}
          onClick={() => change(value)}
        >
          {value}
        </button>
      ))}
    </div>
  )
}

function FontPicker<T extends string>({
  label,
  fonts,
  value,
  change,
  size,
  min,
  max,
  resize
}: {
  label: string
  fonts: Record<T, string>
  value: T
  change: (value: T) => void
  size?: number
  min?: number
  max?: number
  resize?: (value: number) => void
}): JSX.Element {
  return (
    <div className="nv-font-row">
      <span>{label}</span>
      <span className="nv-effect-select">
        <select
          aria-label={label + ' font'}
          value={value}
          style={{ fontFamily: fonts[value] }}
          onChange={(e) => change(e.target.value as T)}
        >
          {(Object.keys(fonts) as T[]).map((font) => (
            <option key={font} style={{ fontFamily: fonts[font] }}>
              {font}
            </option>
          ))}
        </select>
        <ChevronDown size={14} aria-hidden="true" />
      </span>
      {resize && min && max && (
        <span className="nv-effect-select">
          <select
            aria-label={label + ' font size'}
            value={size}
            onChange={(e) => resize(Number(e.target.value))}
          >
            {Array.from({ length: max - min + 1 }, (_, i) => (
              <option key={i} value={min + i}>
                {min + i} px
              </option>
            ))}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </span>
      )}
    </div>
  )
}

export function AdvancedAppearance({
  value,
  disableGlass = false,
  change
}: {
  value: Appearance
  disableGlass?: boolean
  change: (patch: Partial<Appearance>) => void
}): JSX.Element {
  const { glass, radius, motion, density, uiFont, editorFont, codeFont, editorSize, codeSize } =
    value
  const picker = useRef<HTMLInputElement>(null)
  const { url, busy, error } = useWallpaper()
  return (
    <div className="nv-advanced">
      <div className="flex flex-wrap items-center gap-3">
        <strong className="mr-auto">
          <ImageIcon size={15} />
          Custom wallpaper
        </strong>
        <input
          hidden
          ref={picker}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          aria-label="Wallpaper image"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (file) void setWallpaper(file)
          }}
        />
        {url && (
          <button
            type="button"
            className="nv-text-action"
            disabled={busy}
            onClick={() => void setWallpaper(null)}
          >
            Remove
          </button>
        )}
        <button
          type="button"
          className="nv-save-theme"
          disabled={busy}
          onClick={() => picker.current?.click()}
        >
          {url ? 'Change image' : 'Choose image'}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {url && (
        <div className="nv-wallpaper-controls">
          {(
            [
              ['wallpaperBlur', 'Blur', 40, ' px'],
              ['wallpaperBrightness', 'Brightness', 200, '%'],
              ['wallpaperOpacity', 'Opacity', 100, '%']
            ] as const
          ).map(([key, label, max, unit]) => (
            <label className="nv-effect-slider" key={key}>
              <strong>{label}</strong>
              <span>
                {value[key]}
                {unit}
              </span>
              <input
                type="range"
                aria-label={'Wallpaper ' + label.toLowerCase()}
                min={0}
                max={max}
                value={value[key]}
                aria-valuetext={value[key] + unit}
                style={{ backgroundSize: (value[key] / max) * 100 + '% 100%' }}
                onChange={(e) => change({ [key]: e.target.valueAsNumber })}
              />
            </label>
          ))}
        </div>
      )}
      <div className="nv-geometry">
        <label className={`nv-effect-slider${disableGlass ? ' nv-effects-disabled' : ''}`}>
          <strong>
            <Layers size={14} />
            Glassmorphism
          </strong>
          <span>{disableGlass || !glass ? 'Off' : glass + '%'}</span>
          <input
            type="range"
            aria-label="Glassmorphism"
            disabled={disableGlass}
            min={0}
            max={100}
            value={disableGlass ? 0 : glass}
            style={{ backgroundSize: (disableGlass ? 0 : glass) + '% 100%' }}
            aria-valuetext={disableGlass || !glass ? 'Off' : glass + '%'}
            onChange={(e) => change({ glass: e.target.valueAsNumber })}
          />
        </label>
        <label className="nv-effect-slider">
          <strong>
            <MoveHorizontal size={14} />
            Corner radius
          </strong>
          <span>{radius === null ? 'Auto' : radius + ' px'}</span>
          <input
            type="range"
            aria-label="Corner radius"
            min={-1}
            max={20}
            value={radius ?? -1}
            style={{ backgroundSize: (((radius ?? -1) + 1) / 21) * 100 + '% 100%' }}
            aria-valuetext={radius === null ? 'Auto' : radius + ' pixels'}
            onChange={(e) =>
              change({ radius: e.target.valueAsNumber === -1 ? null : e.target.valueAsNumber })
            }
          />
        </label>
      </div>
      <strong>UI density</strong>
      <Choices
        label="UI density"
        values={densities}
        selected={density}
        change={(density) => change({ density })}
      />
      <strong>
        <Type size={15} />
        Fonts
      </strong>
      <FontPicker
        label="Interface"
        fonts={textFonts}
        value={uiFont}
        change={(uiFont) => change({ uiFont })}
      />
      <FontPicker
        label="Notes & MDX"
        fonts={textFonts}
        value={editorFont}
        change={(editorFont) => change({ editorFont })}
        size={editorSize}
        min={12}
        max={24}
        resize={(editorSize) => change({ editorSize })}
      />
      <FontPicker
        label="Code"
        fonts={codeFonts}
        value={codeFont}
        change={(codeFont) => change({ codeFont })}
        size={codeSize}
        min={11}
        max={22}
        resize={(codeSize) => change({ codeSize })}
      />
      <div className="nv-type-sample">
        <span>Ideas for tomorrow</span>
        <code>const notes = []</code>
      </div>
      <strong>
        <Zap size={15} />
        Animations
      </strong>
      <Choices
        label="Animations"
        values={motionSpeeds}
        selected={motion}
        change={(motion) => change({ motion })}
      />
      <p className="nv-reduced-motion">Your system’s reduced motion setting is active.</p>
    </div>
  )
}
