import { AdvancedAppearance } from './advanced-appearance'
import { setWallpaper } from '@/lib/wallpaper'
import {
  defaultColors,
  defaultAppearance,
  textFonts,
  codeFonts,
  workspaceEffects,
  accentEffects,
  themes,
  readColors,
  readSavedThemes,
  validColor,
  type Palette,
  type Colors,
  type SavedTheme
} from '@/lib/desktop-colors'
import {
  Check,
  ChevronDown,
  FileText,
  Layers,
  Paintbrush,
  Pipette,
  Plus,
  RotateCcw,
  Star,
  Trash2
} from 'lucide-react'
import { useState, useSyncExternalStore, type JSX } from 'react'

const defaults = {
  'New note': 'Ctrl+N',
  'Open file': 'Ctrl+O',
  'Open folder': 'Ctrl+Shift+O',
  'Close tab': 'Ctrl+W',
  'Detach tab': 'Ctrl+Shift+U',
  'Reopen closed tab': 'Ctrl+Shift+T',
  'Next tab': 'Ctrl+Tab',
  'Previous tab': 'Ctrl+Shift+Tab',
  Search: 'Ctrl+K',
  Sidebar: 'Ctrl+B',
  Settings: 'Ctrl+,',
  'Focus mode': 'Ctrl+Shift+F',
  'Distraction-free mode': 'Ctrl+Shift+D'
}
type Shortcuts = typeof defaults
type Preferences = Colors & { keys: Shortcuts; savedThemes: SavedTheme[] }
const storage = 'notevault.desktop.preferences'
let preferences: Preferences = { keys: defaults, ...defaultColors, savedThemes: [] }
try {
  const saved = JSON.parse(localStorage.getItem(storage) || '{}')
  preferences = {
    keys: Object.fromEntries(
      Object.entries(defaults).map(([action, key]) => [
        action,
        typeof saved.keys?.[action] === 'string' ? saved.keys[action] : key
      ])
    ) as Shortcuts,
    ...readColors(saved),
    savedThemes: readSavedThemes(saved.savedThemes)
  }
} catch {
  /* Use defaults when browser storage is unavailable. */
}

let lastMaterial: 'none' | 'mica' | 'acrylic' | undefined
let systemAccentColor: string | null = null
let systemHighContrast = false
let mediaContrastMore = false

function applyColors(): void {
  const root = document.documentElement
  const { tint, strength, palette, accent, appearance } = preferences
  const {
    glass,
    radius,
    density,
    motion,
    uiFont,
    editorFont,
    codeFont,
    editorSize,
    codeSize,
    syncSystemAccent,
    syncHighContrast
  } = appearance
  const transparentChrome = appearance.transparentChrome
  const activeGlass = transparentChrome ? 0 : glass
  root.dataset.density = density
  root.dataset.motion = motion
  root.toggleAttribute('data-transparent-chrome', transparentChrome)
  root.toggleAttribute('data-high-contrast', syncHighContrast && (systemHighContrast || mediaContrastMore))
  root.toggleAttribute('data-glass', activeGlass > 0)
  root.toggleAttribute('data-radius', radius !== null)
  root.toggleAttribute('data-ui-font', uiFont !== 'Default')
  root.toggleAttribute('data-note-font', editorFont !== 'Default')
  root.toggleAttribute('data-code-font', codeFont !== 'Default')
  root.toggleAttribute('data-note-size', editorSize !== defaultAppearance.editorSize)
  root.toggleAttribute('data-code-size', codeSize !== defaultAppearance.codeSize)
  root.style.setProperty('--nv-glass', String(activeGlass / 100))
  root.style.setProperty('--nv-wallpaper-blur', appearance.wallpaperBlur + 'px')
  root.style.setProperty('--nv-wallpaper-brightness', appearance.wallpaperBrightness + '%')
  root.style.setProperty('--nv-wallpaper-opacity', String(appearance.wallpaperOpacity / 100))
  root.style.setProperty('--nv-radius', radius === null ? '' : radius + 'px')
  root.style.setProperty('--nv-ui-font', textFonts[uiFont])
  root.style.setProperty('--nv-editor-font', textFonts[editorFont])
  root.style.setProperty('--nv-code-font', codeFonts[codeFont])
  root.style.setProperty('--nv-editor-size', editorSize + 'px')
  root.style.setProperty('--nv-code-size', codeSize + 'px')
  const { workspaceEffect, accentEffect, workspaceAmount, accentAmount } = preferences
  const activeWorkspaceEffect = transparentChrome ? 'Solid' : workspaceEffect
  const activeAccentEffect = transparentChrome ? 'Solid' : accentEffect
  root.dataset.workspaceEffect = activeWorkspaceEffect
  root.dataset.accentEffect = activeAccentEffect
  root.style.setProperty('--workspace-amount', String(workspaceAmount / 100))
  root.style.setProperty('--accent-amount', String(accentAmount / 100))
  const material =
    transparentChrome || activeWorkspaceEffect === 'Transparent'
      ? 'acrylic'
      : activeWorkspaceEffect === 'Frosted'
        ? 'mica'
        : 'none'
  if (material !== lastMaterial) {
    lastMaterial = material
    root.removeAttribute('data-native-material')
    void window.api?.window
      ?.setMaterial?.(material)
      .then((enabled) => {
        if (material === lastMaterial) root.toggleAttribute('data-native-material', enabled)
      })
      .catch(() => {
        /* CSS supplies the backdrop on unsupported desktops. */
      })
  }
  const [surface, primary] = themes[palette]
  const resolvedSystemAccent =
    syncSystemAccent && systemAccentColor && validColor(systemAccentColor) ? systemAccentColor : ''
  const effectiveAccent = resolvedSystemAccent || accent
  root.dataset.palette = (tint || surface) === '#000000' ? 'Pure Black' : tint ? 'Custom' : palette
  root.toggleAttribute('data-white-accent', (effectiveAccent || primary).toLowerCase() === '#ffffff')
  root.style.setProperty('--workspace-tint', tint || surface)
  root.style.setProperty('--tint-level', strength + '%')
  root.style.setProperty('--theme-accent', effectiveAccent || primary)
  root.toggleAttribute('data-accent', !!effectiveAccent)
}

function initSystemAppearanceSync(): void {
  if (typeof window === 'undefined') return
  const contrastQuery = window.matchMedia?.('(prefers-contrast: more)')
  if (contrastQuery) {
    mediaContrastMore = contrastQuery.matches
    const onContrastChange = (event: MediaQueryListEvent): void => {
      mediaContrastMore = event.matches
      applyColors()
    }
    contrastQuery.addEventListener?.('change', onContrastChange)
  }
  const osApi = window.api?.os
  if (!osApi) return
  const applyInfo = (info: { accentColor: string | null; highContrast: boolean }): void => {
    systemAccentColor = info.accentColor
    systemHighContrast = info.highContrast
    applyColors()
  }
  void osApi.getSystemAppearance().then(applyInfo).catch(() => undefined)
  osApi.onSystemAppearanceChange(applyInfo)
}

applyColors()
initSystemAppearanceSync()
void setWallpaper()

const listeners = new Set<() => void>()
function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, () => preferences)
}
function save(patch: Partial<Preferences>): void {
  preferences = { ...preferences, ...patch }
  applyColors()
  listeners.forEach((listener) => listener())
  try {
    localStorage.setItem(storage, JSON.stringify(preferences))
  } catch {
    /* Session only. */
  }
}

export function shortcutFor(event: KeyboardEvent): string {
  if (!(event.ctrlKey || event.metaKey)) return ''
  const key = event.key === 'Tab' ? 'Tab' : event.key.toUpperCase()
  if (key !== 'Tab' && !/^[A-Z0-9,]$/.test(key)) return ''
  return 'Ctrl+' + (event.altKey ? 'Alt+' : '') + (event.shiftKey ? 'Shift+' : '') + key
}

export function ShortcutSettings(): JSX.Element {
  const { keys } = usePreferences()
  const [message, setMessage] = useState('')
  return (
    <div className="space-y-2 text-sm">
      <p className="text-xs text-muted-foreground">
        Select a shortcut and press Ctrl or ⌘ with a letter, digit, comma or Tab. Shift and Alt are
        optional.
      </p>
      {Object.entries(keys).map(([action, key]) => (
        <label key={action} className="flex items-center justify-between gap-2">
          {action}
          <input
            readOnly
            value={key}
            className="w-36 rounded border bg-muted p-1 text-center text-xs focus:ring-2"
            onKeyDown={(event) => {
              const next = shortcutFor(event.nativeEvent)
              if (!next) return
              event.preventDefault()
              event.stopPropagation()
              if (
                ['Ctrl+C', 'Ctrl+X', 'Ctrl+V', 'Ctrl+Z', 'Ctrl+Y', 'Ctrl+A', 'Ctrl+R'].includes(
                  next
                )
              ) {
                setMessage(next + ' is reserved for editing or the application.')
                return
              }
              if (next !== key && Object.values(keys).includes(next)) {
                setMessage(next + ' is already assigned.')
                return
              }
              setMessage('')
              save({ keys: { ...keys, [action]: next } })
            }}
          />
        </label>
      ))}
      <p role="status" className="text-xs text-destructive">
        {message}
      </p>
      <button
        type="button"
        className="cursor-pointer underline"
        onClick={() => {
          save({ keys: defaults })
          setMessage('')
        }}
      >
        Reset shortcuts
      </button>
    </div>
  )
}

function ColorField({
  label,
  value,
  onChange,
  reset
}: {
  label: string
  value: string
  onChange: (color: string) => void
  reset: () => void
}): JSX.Element {
  const [draft, setDraft] = useState<string>()
  function commit(): void {
    if (draft && validColor(draft)) onChange(draft)
    setDraft(undefined)
  }
  return (
    <>
      <div className="nv-color-heading">
        {label === 'Workspace tint' ? <Layers size={15} /> : <Paintbrush size={15} />}
        <strong>{label}</strong>
        <button
          type="button"
          onClick={reset}
          aria-label={'Reset ' + label}
          title={'Reset ' + label}
        >
          <RotateCcw size={13} />
        </button>
      </div>
      <div className="nv-color-field">
        <label className="nv-picker" title={'Pick ' + label.toLowerCase()}>
          <input
            type="color"
            aria-label={label}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
          <Pipette size={14} aria-hidden="true" />
        </label>
        <input
          type="text"
          maxLength={7}
          spellCheck={false}
          aria-label={label + ' hex'}
          value={draft ?? value}
          onChange={(e) => setDraft(e.target.value)}
          aria-invalid={draft !== undefined && !validColor(draft)}
          onBlur={commit}
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit()
            }
          }}
        />
      </div>
    </>
  )
}

function WorkspacePreview(): JSX.Element {
  return (
    <div className="nv-effect-preview" aria-hidden="true">
      <div className="nv-workspace-preview">
        <div className="nv-preview-nav">
          <span>
            <FileText size={13} /> All notes
          </span>
          <span>
            <Star size={13} /> Favorites
          </span>
        </div>
        <div className="nv-preview-page">
          <div>
            <b>Project notes</b>
            <span className="nv-save-theme">
              <Plus size={12} /> New note
            </span>
          </div>
          <i />
          <i />
          <i />
        </div>
      </div>
    </div>
  )
}

function EffectControl<T extends string>({
  label,
  options,
  effect,
  amount,
  change,
  adjust
}: {
  label: string
  options: readonly T[]
  effect: T
  amount: number
  change: (value: T) => void
  adjust: (value: number) => void
}): JSX.Element {
  return (
    <div className="nv-effect-control">
      <label>
        Effect
        <span className="nv-effect-select">
          <select
            aria-label={label + ' effect'}
            value={effect}
            onChange={(event) => change(event.target.value as T)}
          >
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <ChevronDown size={14} aria-hidden="true" />
        </span>
      </label>
      {effect !== 'Solid' && (
        <label className="nv-effect-slider">
          {effect === 'Transparent' ? 'Transparency' : 'Intensity'}
          <span>{amount}%</span>
          <input
            type="range"
            min="0"
            max="100"
            value={amount}
            style={{ backgroundSize: amount + '% 100%' }}
            aria-valuetext={amount + '%'}
            aria-label={label + ' effect amount'}
            onChange={(event) => adjust(event.target.valueAsNumber)}
          />
        </label>
      )}
    </div>
  )
}

export function TransparentChromeToggle({ disabled = false }: { disabled?: boolean }): JSX.Element {
  const { appearance } = usePreferences()
  const enabled = appearance.transparentChrome
  return (
    <div className="nv-chrome-toggle">
      <div>
        <strong>Transparent sidebar &amp; top bar</strong>
        <p>
          Makes only the sidebar, top bar, and related dialogs transparent while keeping note
          content solid. Colors &amp; effects are disabled while enabled.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        aria-label="Transparent sidebar and top bar"
        disabled={disabled}
        className="nv-switch"
        onClick={() => {
          const next = !enabled
          save(
            next
              ? {
                  workspaceEffect: 'Solid',
                  accentEffect: 'Solid',
                  appearance: { ...appearance, transparentChrome: true, glass: 0 }
                }
              : { appearance: { ...appearance, transparentChrome: false } }
          )
        }}
      >
        <span aria-hidden="true" />
      </button>
    </div>
  )
}

export function SystemAppearanceToggles({ disabled = false }: { disabled?: boolean }): JSX.Element {
  const { appearance } = usePreferences()
  return (
    <div className="space-y-2">
      <div className="nv-chrome-toggle">
        <div>
          <strong>Sync system accent color</strong>
          <p>Use your OS accent color for highlights, focus rings, and active controls.</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={appearance.syncSystemAccent}
          aria-label="Sync system accent color"
          disabled={disabled}
          className="nv-switch"
          onClick={() =>
            save({
              appearance: { ...appearance, syncSystemAccent: !appearance.syncSystemAccent }
            })
          }
        >
          <span aria-hidden="true" />
        </button>
      </div>
      <div className="nv-chrome-toggle">
        <div>
          <strong>Sync system high contrast</strong>
          <p>
            Increase borders, text contrast, and focus indicators when OS high contrast is enabled.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={appearance.syncHighContrast}
          aria-label="Sync system high contrast"
          disabled={disabled}
          className="nv-switch"
          onClick={() =>
            save({
              appearance: { ...appearance, syncHighContrast: !appearance.syncHighContrast }
            })
          }
        >
          <span aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export function ColorSettings({ onDark }: { onDark: () => void }): JSX.Element {
  const {
    palette,
    accent,
    tint,
    strength,
    savedThemes,
    appearance,
    workspaceEffect,
    accentEffect,
    workspaceAmount,
    accentAmount
  } = usePreferences()
  const effects = { workspaceEffect, accentEffect, workspaceAmount, accentAmount, appearance }
  const [advanced, setAdvanced] = useState(false)
  const [name, setName] = useState('')
  const [base, primary] = themes[palette]
  const custom = !!accent || !!tint || strength !== defaultColors.strength
  const clean = name.trim()
  const duplicate = savedThemes.some((theme) => theme.name.toLowerCase() === clean.toLowerCase())
  function choose(colors: Colors): void {
    if ((colors.tint || themes[colors.palette][0]) === '#000000') onDark()
    save(colors)
  }
  function remember(): void {
    if (!clean || duplicate) return
    save({
      savedThemes: [...savedThemes, { name: clean, palette, accent, tint, strength, ...effects }]
    })
    setName('')
  }
  return (
    <div className="nv-theme-panel">
      <div className="nv-choice-row" role="group" aria-label="Appearance controls">
        <button type="button" aria-pressed={!advanced} onClick={() => setAdvanced(false)}>
          Themes & colors
        </button>
        <button type="button" aria-pressed={advanced} onClick={() => setAdvanced(true)}>
          Advanced
        </button>
      </div>
      {advanced ? (
        <>
          <div className="flex items-center justify-between">
            <strong>Live preview</strong>
            <button
              type="button"
              className="nv-text-action"
              onClick={() => {
                void setWallpaper(null)
                save({ appearance: defaultAppearance })
              }}
            >
              Reset advanced
            </button>
          </div>
          <WorkspacePreview />
          <AdvancedAppearance
            value={appearance}
            disableGlass={appearance.transparentChrome}
            change={(patch) => save({ appearance: { ...appearance, ...patch } })}
          />
        </>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <strong>Workspace theme</strong>
            <button
              type="button"
              className="nv-text-action"
              onClick={() => save({ ...defaultColors, appearance })}
            >
              Reset theme
            </button>
          </div>
          <div className="nv-theme-grid">
            {(Object.keys(themes) as Palette[]).map((key) => {
              const [surface, color] = themes[key]
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={palette === key && !custom}
                  onClick={() => choose({ ...defaultColors, ...effects, palette: key })}
                >
                  <span
                    className="nv-theme-sample"
                    data-black={key === 'Pure Black' || undefined}
                    style={{
                      background:
                        'color-mix(in srgb,' + surface + ' 16%,light-dark(white,#17181c))',
                      color
                    }}
                  >
                    <i />
                    <i />
                    <i />
                    {palette === key && !custom && <Check size={13} aria-hidden="true" />}
                  </span>
                  {key}
                </button>
              )
            })}
          </div>
          <div className="nv-effects-heading">
            <strong>Colors & effects</strong>
            <span>{appearance.transparentChrome ? 'Disabled' : 'Live preview'}</span>
          </div>
          {appearance.transparentChrome && (
            <p className="nv-effects-note" role="status">
              Disabled while Transparent sidebar &amp; top bar is enabled.
            </p>
          )}
          <WorkspacePreview />
          <fieldset
            disabled={appearance.transparentChrome}
            aria-label="Colors and effects"
            className={
              appearance.transparentChrome
                ? 'nv-color-fields nv-effects-disabled'
                : 'nv-color-fields'
            }
          >
            <section className="nv-effect-card" aria-label="Workspace tint">
              <ColorField
                label="Workspace tint"
                reset={() =>
                  save({
                    tint: '',
                    strength: defaultColors.strength,
                    workspaceEffect: 'Solid',
                    workspaceAmount: defaultColors.workspaceAmount
                  })
                }
                value={tint || base}
                onChange={(color) => choose({ palette, tint: color, accent, strength, ...effects })}
              />
              <EffectControl
                label="Workspace"
                options={workspaceEffects}
                effect={appearance.transparentChrome ? 'Solid' : workspaceEffect}
                amount={workspaceAmount}
                change={(workspaceEffect) => save({ workspaceEffect })}
                adjust={(workspaceAmount) => save({ workspaceAmount })}
              />
              {(tint || base) !== '#000000' && (
                <label className="nv-effect-slider">
                  Tint strength
                  <span>{strength}%</span>
                  <input
                    type="range"
                    min={0}
                    max={28}
                    style={{ backgroundSize: (strength / 28) * 100 + '% 100%' }}
                    aria-valuetext={strength + '%'}
                    value={strength}
                    onChange={(e) => save({ strength: e.target.valueAsNumber, tint: tint || base })}
                  />
                </label>
              )}
            </section>
            <section className="nv-effect-card" aria-label="Accent">
              <ColorField
                label="Accent"
                reset={() =>
                  save({
                    accent: '',
                    accentEffect: 'Solid',
                    accentAmount: defaultColors.accentAmount
                  })
                }
                value={accent || primary}
                onChange={(color) => save({ accent: color })}
              />
              <EffectControl
                label="Accent"
                options={accentEffects}
                effect={appearance.transparentChrome ? 'Solid' : accentEffect}
                amount={accentAmount}
                change={(accentEffect) => save({ accentEffect })}
                adjust={(accentAmount) => save({ accentAmount })}
              />
            </section>
          </fieldset>
        </>
      )}
      <div className="nv-save-row">
        <input
          placeholder="Name your theme"
          aria-label="Theme name"
          maxLength={32}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              remember()
            }
          }}
        />
        <button
          type="button"
          className="nv-save-theme"
          disabled={!clean || duplicate}
          onClick={remember}
        >
          Save theme
        </button>
      </div>
      {duplicate && <span role="status">Choose a different theme name.</span>}
      {savedThemes.length > 0 && <strong>My themes</strong>}
      {savedThemes.map((item) => (
        <div key={item.name} className="nv-saved-theme">
          <button type="button" onClick={() => choose(readColors(item))}>
            <i style={{ background: item.tint || themes[item.palette][0] }} />
            <i style={{ background: item.accent || themes[item.palette][1] }} />
            <span className="truncate">{item.name}</span>
            {item.palette === palette &&
              item.tint === tint &&
              item.accent === accent &&
              item.strength === strength &&
              item.workspaceEffect === workspaceEffect &&
              item.accentEffect === accentEffect &&
              item.workspaceAmount === workspaceAmount &&
              item.accentAmount === accentAmount &&
              Object.entries(appearance).every(
                ([key, value]) => item.appearance[key as keyof typeof appearance] === value
              ) && <Check size={14} />}
          </button>
          <button
            type="button"
            aria-label={'Remove theme ' + item.name}
            onClick={() => save({ savedThemes: savedThemes.filter((theme) => theme !== item) })}
          >
            <Trash2 size={14} />
          </button>
        </div>
      ))}
    </div>
  )
}
