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
export type Colors = {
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
