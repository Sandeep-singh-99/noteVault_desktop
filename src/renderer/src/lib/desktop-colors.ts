export const themes = {
  Default: ['#64748b', '#2563eb'],
  'Pure Black': ['#000000', '#ffffff'],
  Ocean: ['#0284c7', '#0284c7'],
  Forest: ['#059669', '#059669'],
  Plum: ['#9333ea', '#9333ea'],
  Graphite: ['#475569', '#64748b'],
  Lagoon: ['#0891b2', '#0d9488'],
  Sakura: ['#f472b6', '#db2777'],
  Sunset: ['#fb923c', '#e11d48'],
  Sand: ['#ca8a04', '#b45309'],
  Mocha: ['#946542', '#92400e'],
  Iris: ['#6366f1', '#7c3aed'],
  Mint: ['#34d399', '#047857']
} as const

export type Palette = keyof typeof themes
export const workspaceEffects = ['Solid', 'Transparent', 'Frosted', 'Gradient'] as const
export const accentEffects = ['Solid', 'Transparent', 'Glow', 'Gradient'] as const
export const densities = ['Compact', 'Comfortable', 'Spacious'] as const
export const motionSpeeds = ['Off', 'Fast', 'Normal', 'Slow'] as const
export const textFonts = {
  Default: '',
  System: 'system-ui, sans-serif',
  'Segoe UI': '"Segoe UI", system-ui, sans-serif',
  Arial: 'Arial, "Liberation Sans", sans-serif',
  Verdana: 'Verdana, "DejaVu Sans", sans-serif',
  Georgia: 'Georgia, "Liberation Serif", serif',
  Cambria: 'Cambria, "DejaVu Serif", serif'
}
export const codeFonts = {
  Default: '',
  Consolas: 'Consolas, "Liberation Mono", monospace',
  'Cascadia Mono': '"Cascadia Mono", "DejaVu Sans Mono", monospace',
  'Courier New': '"Courier New", "Liberation Mono", monospace',
  System: 'ui-monospace, monospace'
}
export interface Appearance {
  transparentChrome: boolean
  syncSystemAccent: boolean
  syncHighContrast: boolean
  wallpaperBlur: number
  wallpaperBrightness: number
  wallpaperOpacity: number
  glass: number
  radius: number | null
  density: (typeof densities)[number]
  motion: (typeof motionSpeeds)[number]
  uiFont: keyof typeof textFonts
  editorFont: keyof typeof textFonts
  codeFont: keyof typeof codeFonts
  editorSize: number
  codeSize: number
}
export const defaultAppearance: Appearance = {
  transparentChrome: false,
  syncSystemAccent: false,
  syncHighContrast: false,
  wallpaperBlur: 4,
  wallpaperBrightness: 100,
  wallpaperOpacity: 30,
  glass: 0,
  radius: null,
  density: 'Comfortable',
  motion: 'Normal',
  uiFont: 'Default',
  editorFont: 'Default',
  codeFont: 'Default',
  editorSize: 16,
  codeSize: 14
}

function readAppearance(raw?: Partial<Appearance>): Appearance {
  const number = (value: number | undefined, min: number, max: number, fallback: number): number =>
    typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
      ? value
      : fallback
  return {
    transparentChrome: raw?.transparentChrome === true,
    syncSystemAccent: raw?.syncSystemAccent === true,
    syncHighContrast: raw?.syncHighContrast === true,
    wallpaperBlur: number(raw?.wallpaperBlur, 0, 40, defaultAppearance.wallpaperBlur),
    wallpaperBrightness: number(
      raw?.wallpaperBrightness,
      0,
      200,
      defaultAppearance.wallpaperBrightness
    ),
    wallpaperOpacity: amount(raw?.wallpaperOpacity, defaultAppearance.wallpaperOpacity),
    glass: amount(raw?.glass, 0),
    radius: raw?.radius == null ? null : number(raw.radius, 0, 20, 8),
    density: densities.find((d) => d === raw?.density) ?? defaultAppearance.density,
    motion: motionSpeeds.find((m) => m === raw?.motion) ?? defaultAppearance.motion,
    uiFont: raw?.uiFont && Object.hasOwn(textFonts, raw.uiFont) ? raw.uiFont : 'Default',
    editorFont:
      raw?.editorFont && Object.hasOwn(textFonts, raw.editorFont) ? raw.editorFont : 'Default',
    codeFont: raw?.codeFont && Object.hasOwn(codeFonts, raw.codeFont) ? raw.codeFont : 'Default',
    editorSize: number(raw?.editorSize, 12, 24, defaultAppearance.editorSize),
    codeSize: number(raw?.codeSize, 11, 22, defaultAppearance.codeSize)
  }
}

export type Colors = {
  appearance: Appearance
  palette: Palette
  accent: string
  tint: string
  strength: number
  workspaceEffect: (typeof workspaceEffects)[number]
  accentEffect: (typeof accentEffects)[number]
  workspaceAmount: number
  accentAmount: number
}
export type SavedTheme = Colors & { name: string }
export const defaultColors: Colors = {
  appearance: defaultAppearance,
  palette: 'Default',
  accent: '',
  tint: '',
  strength: 12,
  workspaceEffect: 'Solid',
  accentEffect: 'Solid',
  workspaceAmount: 45,
  accentAmount: 50
}
export const validColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)

function amount(value: number | undefined, fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100
    ? value
    : fallback
}

export function readColors(raw: Partial<Colors>): Colors {
  const strength = raw.strength ?? defaultColors.strength
  return {
    appearance: readAppearance(raw.appearance),
    workspaceEffect: workspaceEffects.find((value) => value === raw.workspaceEffect) ?? 'Solid',
    accentEffect: accentEffects.find((value) => value === raw.accentEffect) ?? 'Solid',
    workspaceAmount: amount(raw.workspaceAmount, defaultColors.workspaceAmount),
    accentAmount: amount(raw.accentAmount, defaultColors.accentAmount),
    palette: raw.palette && Object.hasOwn(themes, raw.palette) ? raw.palette : 'Default',
    accent: validColor(raw.accent) ? raw.accent : '',
    tint: validColor(raw.tint) ? raw.tint : '',
    strength:
      Number.isInteger(strength) && strength >= 0 && strength <= 28
        ? strength
        : defaultColors.strength
  }
}

export function readSavedThemes(raw: unknown): SavedTheme[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item) => typeof item?.name === 'string' && item.name.trim())
    .map((item) => ({ name: item.name.trim().slice(0, 32), ...readColors(item) }))
}
