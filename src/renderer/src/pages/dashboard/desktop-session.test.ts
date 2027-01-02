import assert from 'node:assert/strict'
import { test } from 'node:test'

const { restoreSession } = await import(new URL('./desktop-session.ts', import.meta.url).href)

test('session restoration keeps pinned tabs first and drops stale or trashed documents', () => {
  const notes = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd', trashed: true }]
  const raw = JSON.stringify({
    tabs: ['a', 'b', 'a', 'd'],
    active: 'd',
    pins: ['b', 'missing'],
    closed: ['d', 'a', 'c', 'missing'],
    folders: ['f', 'old'],
    icons: { f: '💡', old: '⭐' }
  })
  assert.deepEqual(restoreSession(raw, notes, [{ id: 'f' }]), {
    tabs: ['b', 'a'],
    active: 'home',
    pins: ['b'],
    closed: ['c'],
    folders: ['f'],
    icons: { f: '💡' }
  })
  assert.equal(restoreSession('{', notes, []).active, 'home')
  assert.equal(restoreSession('{"tabs":["a"],"active":"a"}', notes, []).active, 'a')
})

test('desktop colors preserve legacy choices and validate custom themes', async () => {
  const { readColors, readSavedThemes, defaultColors } = await import(
    new URL('../../lib/desktop-colors.ts', import.meta.url).href
  )
  assert.deepEqual(readColors({ palette: 'Ocean', accent: '#005577' }), {
    ...defaultColors,
    palette: 'Ocean',
    accent: '#005577'
  })
  assert.deepEqual(readColors({ palette: 'missing', tint: 'invalid', strength: -1 }), defaultColors)
  const custom = { name: 'Lake', tint: '#334455', strength: 0, palette: 'Mint', accent: '#6699AA' }
  assert.deepEqual(readSavedThemes([null, {}, custom]), [{ ...defaultColors, ...custom }])
  const effects = {
    workspaceEffect: 'Frosted',
    accentEffect: 'Glow',
    workspaceAmount: 75,
    accentAmount: 12
  }
  assert.deepEqual(readSavedThemes([{ ...custom, ...effects }]), [{ ...defaultColors, ...custom, ...effects }])
  assert.deepEqual(
    readColors({
      workspaceEffect: 'Glow',
      accentEffect: 'Frosted',
      workspaceAmount: -1,
      accentAmount: 101
    }),
    defaultColors
  )
})

test('advanced appearance survives theme saves and rejects unsupported settings', async () => {
  const { defaultAppearance, readColors, readSavedThemes } = await import(
    new URL('../../lib/desktop-colors.ts', import.meta.url).href
  )
  const appearance = {
    transparentChrome: true,
    syncSystemAccent: true,
    syncHighContrast: true,
    wallpaperBlur: 0,
    wallpaperBrightness: 150,
    wallpaperOpacity: 65,
    glass: 70,
    radius: 0,
    density: 'Compact',
    motion: 'Off',
    uiFont: 'Verdana',
    editorFont: 'Georgia',
    codeFont: 'Consolas',
    editorSize: 18,
    codeSize: 12
  }
  assert.deepEqual(readSavedThemes([{ name: 'Study', appearance }])[0].appearance, appearance)
  assert.deepEqual(readColors({}).appearance, defaultAppearance)
  assert.deepEqual(
    readColors({
      appearance: {
        transparentChrome: 'yes',
        syncSystemAccent: 'yes',
        syncHighContrast: 1,
        wallpaperBlur: -1,
        wallpaperBrightness: 201,
        wallpaperOpacity: 101,
        glass: 120,
        density: 'Tiny',
        motion: 'Unknown',
        uiFont: 'invalid',
        editorFont: '__proto__',
        codeFont: 'constructor',
        codeSize: 90,
        editorSize: -2
      }
    }).appearance,
    defaultAppearance
  )
})

test('scheduled themes resolve daytime, inverted, and boundary times accurately', async () => {
  const {
    isValidScheduleTime,
    resolveScheduledTheme,
    msUntilNextScheduleChange,
    resolveTheme
  } = await import(new URL('../../lib/theme.ts', import.meta.url).href)

  assert.equal(isValidScheduleTime('07:00'), true)
  assert.equal(isValidScheduleTime('23:59'), true)
  assert.equal(isValidScheduleTime('24:00'), false)
  assert.equal(isValidScheduleTime('7:00'), false)
  assert.equal(isValidScheduleTime('invalid'), false)

  const at = (hours: number, minutes: number): Date => new Date(2026, 0, 1, hours, minutes, 0, 0)
  const day = { lightStart: '07:00', darkStart: '19:00' }
  assert.equal(resolveScheduledTheme(day, at(6, 59)), 'dark')
  assert.equal(resolveScheduledTheme(day, at(7, 0)), 'light')
  assert.equal(resolveScheduledTheme(day, at(18, 59)), 'light')
  assert.equal(resolveScheduledTheme(day, at(19, 0)), 'dark')
  assert.equal(resolveScheduledTheme(day, at(0, 0)), 'dark')
  assert.equal(resolveTheme('scheduled', day, at(12, 0)), 'light')
  assert.equal(resolveTheme('scheduled', day, at(21, 0)), 'dark')

  const inverted = { lightStart: '22:00', darkStart: '06:00' }
  assert.equal(resolveScheduledTheme(inverted, at(5, 59)), 'light')
  assert.equal(resolveScheduledTheme(inverted, at(6, 0)), 'dark')
  assert.equal(resolveScheduledTheme(inverted, at(21, 59)), 'dark')
  assert.equal(resolveScheduledTheme(inverted, at(22, 0)), 'light')

  assert.equal(resolveScheduledTheme({ lightStart: '08:00', darkStart: '08:00' }, at(12, 0)), 'light')

  // Exact boundary advances to the next transition rather than returning zero.
  assert.equal(msUntilNextScheduleChange(day, at(6, 59)), 60_250)
  assert.equal(msUntilNextScheduleChange(day, at(7, 0)), 12 * 60 * 60 * 1000 + 250)
  assert.equal(msUntilNextScheduleChange(day, at(23, 0)), 8 * 60 * 60 * 1000 + 250)
})

test('switching PPTX templates replaces all decor layers and aligns text while keeping content', async () => {
  const { template, applyTemplate, slideTemplates } = await import(
    new URL('../../components/pptx-editor/studio-model.ts', import.meta.url).href
  )

  const initial = {
    id: 'slide-1',
    layout: 'title',
    title: 'My Q4 Plan',
    body: '',
    ...template(0, 'My Q4 Plan')
  }
  const extraShape = {
    id: 'custom-shape',
    kind: 'shape',
    shape: 'star5',
    x: 50,
    y: 50,
    w: 10,
    h: 10,
    fill: '#ff0000',
    text: 'Keep'
  }
  initial.objects.push(extraShape)

  let current = initial
  for (let i = 0; i < slideTemplates.length; i++) {
    const spec = slideTemplates[i]
    current = { ...current, ...applyTemplate(current, i) }
    assert.equal(current.theme, spec.theme)
    assert.equal(current.bgColor, spec.bg)
    assert.equal(current.gradient, spec.gradient)
    assert.equal(current.textColor, spec.color)
    assert.equal(current.fontFamily, spec.font)

    const decor = current.objects.filter((o) => o.templateRole === 'decor')
    assert.equal(decor.length, spec.decor.length)
    // Decor layers always stay behind text and custom objects.
    assert.equal(
      current.objects.slice(0, decor.length).every((o) => o.templateRole === 'decor'),
      true
    )

    const kicker = current.objects.find((o) => o.templateRole === 'kicker')
    const title = current.objects.find((o) => o.templateRole === 'title')
    const sub = current.objects.find((o) => o.templateRole === 'subtitle')
    assert.equal(kicker.text, spec.kicker)
    assert.equal(kicker.x, spec.textX)
    assert.equal(kicker.color, spec.accent)
    assert.equal(title.text, 'My Q4 Plan')
    assert.equal(title.x, spec.textX)
    assert.equal(title.align, spec.align)
    assert.equal(title.color, spec.color)
    assert.equal(sub.x, spec.textX)
    assert.deepEqual(current.objects.at(-1), extraShape)
  }

  // Standard slide keeps its layout and only receives theme/colors/gradient.
  const plainSlide = { id: 'slide-2', layout: 'content', title: 'Notes', body: 'Hello' }
  assert.deepEqual(applyTemplate(plainSlide, 0), {
    theme: slideTemplates[0].theme,
    bgColor: slideTemplates[0].bg,
    gradient: slideTemplates[0].gradient,
    textColor: slideTemplates[0].color,
    fontFamily: slideTemplates[0].font,
    backdrop: undefined
  })
})
