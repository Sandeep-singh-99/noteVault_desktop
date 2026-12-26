import {
  useCallback,
  useLayoutEffect,
  useState,
  useEffect,
  useRef,
  type PointerEvent,
  type JSX
} from 'react'
import { SlidersHorizontal, Play, Files, Search, MessageSquare, ChevronUp, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import {
  createSlide,
  parsePptxDeck,
  slideFontFamilies,
  type CanvasItem as Item,
  type PptxDeck,
  type PptxSlide,
  type SlideComment,
  type SlideShapeKind,
  type Motion,
  type SlideMaster
} from './pptx-deck'
import { docxCodeLanguages } from '../docx-editor/docx-code-highlight'
import { FileField } from './studio-file-field'
import { effects, icons } from './slide-style'
import type { EditLayer } from './slide-layer'
import {
  item,
  detach,
  diagram,
  cardPreset,
  slideTemplates,
  applyTemplate,
  template,
  replaceText,
  resizeDeck,
  readImage
} from './studio-model'
import { exportSlides, selectedSlides } from './slide-export'

type Panel = 'Objects' | 'Properties' | 'Design' | 'Motion' | 'Comments' | 'Files' | 'Find'
const buttons = [
  ['Properties', SlidersHorizontal],
  ['Motion', Play],
  ['Comments', MessageSquare],
  ['Files', Files],
  ['Find', Search]
] as const
const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
function fresh(list: Item[], offset = 0): Item[] {
  const groups = new Map<string, string>()
  return list.map((o) => {
    if (o.group && !groups.has(o.group)) groups.set(o.group, crypto.randomUUID())
    return {
      ...o,
      id: crypto.randomUUID(),
      group: o.group ? groups.get(o.group) : undefined,
      locked: false,
      x: limit(o.x + offset, 0, 100 - o.w),
      y: limit(o.y + offset, 0, 100 - o.h)
    }
  })
}
function snap(start: number, size: number, targets: number[]): [number, number] {
  for (const target of targets)
    for (const edge of [0, size / 2, size])
      if (Math.abs(target - start - edge) < 0.75) return [target - edge, target]
  return [start, NaN]
}
export function useStudio(
  deck: PptxDeck,
  index: number,
  name: string,
  inactive: boolean,
  gridView: boolean,
  change: (p: Partial<PptxSlide>) => void,
  save: (p: Partial<PptxDeck>) => void,
  select: (id: string) => void
) {
  const disabled = inactive || gridView
  const slide = deck.slides[index]
  const items = slide.objects || []
  const master = deck.master || {}
  const [panel, setPanel] = useState<Panel>()
  const [ids, setIds] = useState<string[]>([])
  const [draft, setDraft] = useState<Item[]>()
  const [guides, setGuides] = useState<number[]>([])
  const [spacingLabel, setSpacingLabel] = useState<string>()
  const [showGrid, setShowGrid] = useState(false)
  const [showRuler, setShowRuler] = useState(false)
  const [snapToGrid, setSnapToGrid] = useState(false)
  const [marquee, setMarquee] = useState<{ x: number; y: number; w: number; h: number }>()
  const [brush, setBrush] = useState<Partial<Item>>()
  const [query, setQuery] = useState('')
  const [replacement, setReplacement] = useState('')
  const [range, setRange] = useState('all')
  const [format, setFormat] = useState('pdf')
  const [handoutPerPage, setHandoutPerPage] = useState<1 | 2 | 4 | 6>(1)
  const [includeNotes, setIncludeNotes] = useState(false)
  const [versionLabel, setVersionLabel] = useState('')
  const [commentDraft, setCommentDraft] = useState('')
  const [commentFilter, setCommentFilter] = useState<'all' | 'open' | 'resolved'>('all')
  const [preview, setPreview] = useState(0)
  const [busy, setBusy] = useState(false)
  const clipboard = useRef<Item[]>([])
  const upload = useRef<HTMLInputElement>(null)
  const latest = useRef<PptxDeck | null>(null)
  useLayoutEffect(() => {
    latest.current = deck
    return () => {
      latest.current = null
    }
  }, [deck, slide.id])
  const chosen = items.filter((o) => ids.includes(o.id))
  const one = chosen[0]
  const write = (objects: Item[]): void =>
    change({
      objects,
      ...(slide.freeform
        ? {
            title:
              objects.find((o) => o.kind === 'text' && o.text)?.text?.slice(0, 90) || slide.title
          }
        : {})
    })
  const patch = (part: Partial<Item>): void =>
    write(
      items.map((o) =>
        ids.includes(o.id) && (!o.locked || part.locked === false) ? { ...o, ...part } : o
      )
    )
  const updateMaster = (props: Partial<SlideMaster>): void =>
    save({ master: { ...master, ...props } })
  const add = (list: Item[]): void => {
    write([...items, ...list])
    setIds(list.map((o) => o.id))
    setPanel('Properties')
  }
  const insert = (props: Partial<Item>): void =>
    add([item({ x: 15 + (items.length % 6) * 4, y: 26 + (items.length % 6) * 5, ...props })])
  const remove = (): void => {
    write(items.filter((o) => !ids.includes(o.id) || o.locked))
    setIds([])
  }
  const copy = (): void => {
    clipboard.current = chosen
  }
  const paste = (): void => {
    if (clipboard.current.length) add(fresh(clipboard.current, 3))
    else toast.info('Copy an object first.')
  }
  function shiftLayer(forward: boolean): void {
    const ordered = forward ? [...items].reverse() : [...items]
    for (let i = 1; i < ordered.length; i++) {
      const current = ordered[i]
      if (!current.locked && ids.includes(current.id) && !ids.includes(ordered[i - 1].id)) {
        ordered[i] = ordered[i - 1]
        ordered[i - 1] = current
      }
    }
    write(forward ? ordered.reverse() : ordered)
  }
  function arrange(front: boolean): void {
    const moving = chosen.filter((o) => !o.locked),
      rest = items.filter((o) => !moving.includes(o))
    write(front ? [...rest, ...moving] : [...moving, ...rest])
  }
  function alignSelected(mode: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'): void {
    const moving = chosen.filter((o) => !o.locked)
    if (!moving.length) return
    const minX = moving.length > 1 ? Math.min(...moving.map((o) => o.x)) : 0
    const maxX = moving.length > 1 ? Math.max(...moving.map((o) => o.x + o.w)) : 100
    const minY = moving.length > 1 ? Math.min(...moving.map((o) => o.y)) : 0
    const maxY = moving.length > 1 ? Math.max(...moving.map((o) => o.y + o.h)) : 100
    write(
      items.map((o) => {
        if (!moving.includes(o)) return o
        if (mode === 'left') return { ...o, x: minX }
        if (mode === 'right') return { ...o, x: maxX - o.w }
        if (mode === 'center') return { ...o, x: (minX + maxX - o.w) / 2 }
        if (mode === 'top') return { ...o, y: minY }
        if (mode === 'bottom') return { ...o, y: maxY - o.h }
        return { ...o, y: (minY + maxY - o.h) / 2 }
      })
    )
  }
  function distributeSelected(axis: 'h' | 'v'): void {
    const moving = chosen.filter((o) => !o.locked)
    if (moving.length < 3) return
    const sorted = [...moving].sort((a, b) => (axis === 'h' ? a.x - b.x : a.y - b.y))
    const first = sorted[0]
    const last = sorted[sorted.length - 1]
    const span =
      axis === 'h'
        ? last.x + last.w - first.x
        : last.y + last.h - first.y
    const used = sorted.reduce((sum, o) => sum + (axis === 'h' ? o.w : o.h), 0)
    const gap = (span - used) / (sorted.length - 1)
    let cursor = axis === 'h' ? first.x : first.y
    const nextPos = new Map<string, number>()
    for (const o of sorted) {
      nextPos.set(o.id, cursor)
      cursor += (axis === 'h' ? o.w : o.h) + gap
    }
    write(
      items.map((o) =>
        nextPos.has(o.id)
          ? axis === 'h'
            ? { ...o, x: nextPos.get(o.id)! }
            : { ...o, y: nextPos.get(o.id)! }
          : o
      )
    )
  }
  function startMarquee(e: PointerEvent): void {
    if (disabled || e.button !== 0) return
    const stageEl = (e.currentTarget as HTMLElement).querySelector('.nv-layer') as HTMLElement | null
    if (!stageEl || (e.target as Element).closest('.nv-object,input,textarea,button,select')) return
    const rect = stageEl.getBoundingClientRect()
    const startX = ((e.clientX - rect.left) * 100) / rect.width
    const startY = ((e.clientY - rect.top) * 100) / rect.height
    let box = { x: startX, y: startY, w: 0, h: 0 }
    function move(ev: globalThis.PointerEvent): void {
      const cx = limit(((ev.clientX - rect.left) * 100) / rect.width, 0, 100)
      const cy = limit(((ev.clientY - rect.top) * 100) / rect.height, 0, 100)
      box = {
        x: Math.min(startX, cx),
        y: Math.min(startY, cy),
        w: Math.abs(cx - startX),
        h: Math.abs(cy - startY)
      }
      if (box.w > 0.5 || box.h > 0.5) setMarquee(box)
    }
    function end(): void {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      setMarquee(undefined)
      if (box.w > 0.5 || box.h > 0.5) {
        const hit = items
          .filter(
            (o) =>
              o.x < box.x + box.w &&
              o.x + o.w > box.x &&
              o.y < box.y + box.h &&
              o.y + o.h > box.y
          )
          .map((o) => o.id)
        setIds(hit)
      } else {
        setIds([])
        setPreview(0)
      }
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
  }
  function selectItem(o: Item, multi = false): string[] {
    const group = items
      .filter((v) => v.id === o.id || (o.group && v.group === o.group))
      .map((v) => v.id)
    const next = multi
      ? ids.includes(o.id)
        ? ids.filter((id) => !group.includes(id))
        : [...new Set([...ids, ...group])]
      : ids.includes(o.id)
        ? ids
        : group
    setIds(next)
    return next
  }
  const [editingId, setEditingId] = useState(slide.id)
  if (editingId !== slide.id) {
    setEditingId(slide.id)
    setIds([])
    setDraft(undefined)
    setPreview(0)
    setGuides([])
  }
  useEffect(() => {
    if (disabled) return
    function key(e: KeyboardEvent): void {
      if (
        e.target instanceof Element &&
        e.target.closest('input,textarea,select,[contenteditable=true],[role=dialog]')
      )
        return
      if (e.key === 'Escape') {
        setPanel(undefined)
        setIds([])
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && clipboard.current.length) {
        e.preventDefault()
        paste()
        return
      }
      if (!chosen.length) return
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault()
        copy()
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        add(fresh(chosen, 2.5))
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        e.preventDefault()
        const step = e.shiftKey ? 2 : 0.25
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        write(
          items.map((o) =>
            ids.includes(o.id) && !o.locked
              ? { ...o, x: limit(o.x + dx, 0, 100 - o.w), y: limit(o.y + dy, 0, 100 - o.h) }
              : o
          )
        )
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        remove()
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  function start(e: PointerEvent, o: Item, mode: 'move' | 'resize' | 'rotate'): void {
    e.stopPropagation()
    e.preventDefault()
    if (disabled || e.button !== 0) return
    if (brush && !o.locked) {
      write(items.map((v) => (v.id === o.id ? { ...v, ...brush } : v)))
      setBrush(undefined)
      return
    }
    const moving = selectItem(o, e.ctrlKey || e.metaKey || e.shiftKey)
    if (o.locked) {
      setPanel('Properties')
      return
    }
    if (!moving.includes(o.id)) return
    const layer = (e.currentTarget as HTMLElement).closest('.nv-layer')!.getBoundingClientRect()
    const selected = items.filter((v) => moving.includes(v.id) && !v.locked)
    const rest = items.filter((v) => !moving.includes(v.id))
    const left = Math.min(...selected.map((v) => v.x)),
      top = Math.min(...selected.map((v) => v.y)),
      right = Math.max(...selected.map((v) => v.x + v.w)),
      bottom = Math.max(...selected.map((v) => v.y + v.h))
    const cx = layer.left + ((left + right) * layer.width) / 200,
      cy = layer.top + ((top + bottom) * layer.height) / 200
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx)
    let result: Item[] | undefined
    function move(ev: globalThis.PointerEvent): void {
      let dx = ((ev.clientX - e.clientX) * 100) / layer.width,
        dy = ((ev.clientY - e.clientY) * 100) / layer.height
      if (mode === 'move' && !ev.altKey) {
        const [x, gx] = snap(left + dx, right - left, [
          50,
          0,
          100,
          ...rest.flatMap((v) => [v.x, v.x + v.w / 2, v.x + v.w])
        ])
        const [y, gy] = snap(top + dy, bottom - top, [
          50,
          0,
          100,
          ...rest.flatMap((v) => [v.y, v.y + v.h / 2, v.y + v.h])
        ])
        dx = x - left
        dy = y - top
        if (snapToGrid) {
          dx = Math.round((left + dx) / 2.5) * 2.5 - left
          dy = Math.round((top + dy) / 2.5) * 2.5 - top
        }
        setGuides([gx, gy])
        const nx = left + dx
        const ny = top + dy
        let nearest = Infinity
        for (const v of rest) {
          if (ny < v.y + v.h && ny + (bottom - top) > v.y) {
            const gapL = nx - (v.x + v.w)
            const gapR = v.x - (nx + (right - left))
            if (gapL >= 0 && gapL < nearest) nearest = gapL
            if (gapR >= 0 && gapR < nearest) nearest = gapR
          }
        }
        setSpacingLabel(nearest < 25 ? `Gap ${nearest.toFixed(1)}%` : undefined)
      }
      const sx = Math.max(0.1, 1 + dx / (right - left)),
        sy = Math.max(0.1, 1 + dy / (bottom - top))
      const rot = Math.atan2(ev.clientY - cy, ev.clientX - cx) - angle
      result = items.map((v) => {
        if (!selected.includes(v)) return v
        if (mode === 'rotate') {
          const x = (v.x + v.w / 2 - (left + right) / 2) * layer.width,
            y = (v.y + v.h / 2 - (top + bottom) / 2) * layer.height
          return {
            ...v,
            rotation: Math.round((v.rotation || 0) + (rot * 180) / Math.PI),
            x: (left + right - v.w) / 2 + (x * Math.cos(rot) - y * Math.sin(rot)) / layer.width,
            y: (top + bottom - v.h) / 2 + (x * Math.sin(rot) + y * Math.cos(rot)) / layer.height
          }
        }
        if (mode === 'resize')
          return {
            ...v,
            x: left + (v.x - left) * sx,
            y: top + (v.y - top) * sy,
            w: Math.max(0.3, v.w * sx),
            h: Math.max(0.3, v.h * sy)
          }
        return {
          ...v,
          x: v.x + limit(dx, -left, 100 - right),
          y: v.y + limit(dy, -top, 100 - bottom)
        }
      })
      setDraft(result)
    }
    function end(ev: Event): void {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      if (result && ev.type === 'pointerup' && latest.current === deck) write(result)
      setDraft(undefined)
      setGuides([])
      setSpacingLabel(undefined)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }
  const layer: EditLayer = {
    selected: ids,
    start,
    guides,
    spacingLabel,
    showGrid,
    marquee,
    edit: (o) => {
      setIds([o.id])
      setPanel('Properties')
    }
  }
  function saveVersion(): void {
    const body = JSON.stringify({ ...deck, versions: undefined })
    const label = versionLabel.trim() || undefined
    save({
      versions: [{ date: new Date().toISOString(), label, body }, ...(deck.versions || [])].slice(0, 10)
    })
    setVersionLabel('')
    toast.success('Saved deck snapshot')
  }
  async function run(action: () => Promise<void>): Promise<void> {
    if (busy) return
    setBusy(true)
    try {
      await action()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not complete the operation.')
    } finally {
      setBusy(false)
    }
  }
  const checkCurrent = useCallback(() => {
    if (latest.current !== deck) throw Error('Presentation changed. Try again.')
  }, [deck])
  function append(slides: PptxSlide[]): void {
    const next = slides.map((s) => ({ ...s, id: crypto.randomUUID() }))
    save({ slides: [...deck.slides.slice(0, index + 1), ...next, ...deck.slides.slice(index + 1)] })
    select(next[0].id)
  }
  const images = (files: File[]): void => {
    void run(async () => {
      const list = await Promise.all(
        files.map(async (file, i) =>
          item({
            kind: 'image',
            src: await readImage(file),
            text: '',
            x: 8 + (i % 5) * 7,
            y: 14 + (i % 5) * 7,
            w: 38,
            h: 45
          })
        )
      )
      checkCurrent()
      if (list.length === 1 && slide.layout === 'image' && !slide.freeform && !slide.imageUrl) {
        change({ imageUrl: list[0].src })
      } else if (list.length) add(list)
    })
  }
  const openImages = (): void => upload.current?.click()
  const shape = (shape: SlideShapeKind): void =>
    insert({
      kind: 'shape',
      shape,
      text: '',
      w: 20,
      h: shape === 'line' ? 0.6 : 23,
      fill: master.accent || '#2563eb',
      color: '#ffffff',
      align: 'center'
    })
  const togglePanel = (title: Panel): void => setPanel(panel === title ? undefined : title)
  const tools = (
    <div className="nv-tools">
      <input
        ref={upload}
        hidden
        type="file"
        multiple
        accept="image/*"
        onChange={(e) => {
          images(Array.from(e.target.files || []))
          e.target.value = ''
        }}
      />
      {!gridView &&
        buttons.map(([title, Icon]) => (
          <button key={title} aria-pressed={panel === title} onClick={() => togglePanel(title)}>
            <Icon />
            {title === 'Comments' && (slide.comments?.length ?? 0) > 0
              ? `Comments (${slide.comments!.length})`
              : title}
          </button>
        ))}
      {!gridView && (
        <>
          <button type="button" aria-pressed={showGrid} onClick={() => setShowGrid((v) => !v)}>
            Grid
          </button>
          <button type="button" aria-pressed={showRuler} onClick={() => setShowRuler((v) => !v)}>
            Ruler
          </button>
          <button type="button" aria-pressed={snapToGrid} onClick={() => setSnapToGrid((v) => !v)}>
            Snap
          </button>
        </>
      )}
      {brush && <button onClick={() => setBrush(undefined)}>Cancel painter</button>}
    </div>
  )
  const field = (
    label: string,
    value: number,
    fn: (v: number) => void,
    min = 0,
    max = 100,
    step = 1
  ): JSX.Element => (
    <label>
      {label}
      <input
        type="number"
        step={step}
        value={Number(value.toFixed(2))}
        min={min}
        max={max}
        onChange={(e) => fn(limit(Number(e.target.value), min, max))}
      />
    </label>
  )
  const color = (
    label: string,
    value: string | undefined,
    fn: (v: string) => void
  ): JSX.Element => (
    <label>
      {label}
      <input
        type="color"
        value={value?.startsWith('#') ? value : '#2563eb'}
        onChange={(e) => fn(e.target.value)}
      />
    </label>
  )
  const font = (value: string | undefined, fn: (v: string) => void): JSX.Element => (
    <label>
      Font
      <select value={value || ''} onChange={(e) => fn(e.target.value)}>
        <option value="">Default</option>
        {slideFontFamilies.map((f) => (
          <option key={f}>{f}</option>
        ))}
      </select>
    </label>
  )
  const motion = (label: string, value: string, fn: (v: Motion) => void): JSX.Element => (
    <label>
      {label}
      <select value={value} onChange={(e) => fn(e.target.value as Motion)}>
        {effects.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  )
  const animated = items
    .filter((o) => o.effect && o.effect !== 'none')
    .sort((a, b) => (a.order || 0) - (b.order || 0))
  const pane = panel && (
    <aside className="nv-inspector" aria-label="Slide inspector">
      <header>
        <strong>
          {panel === 'Objects' ? 'Icons & diagrams' : panel === 'Design' ? 'Slide design' : panel}
        </strong>
        <button aria-label="Close inspector" onClick={() => setPanel(undefined)}>
          <X />
        </button>
      </header>
      <div className="nv-inner">
        {panel === 'Objects' && (
          <>
            <h4>SVG icons</h4>
            <div className="nv-wrap">
              {Object.entries(icons).map(([text, Icon]) => (
                <button
                  key={text}
                  aria-label={text}
                  onClick={() =>
                    insert({ kind: 'icon', text, w: 8, h: 13, color: master.accent || '#2563eb' })
                  }
                >
                  <Icon />
                </button>
              ))}
            </div>
            <h4>Diagrams & modern cards</h4>
            <button onClick={() => add(diagram(false))}>Flowchart</button>
            <button onClick={() => add(diagram(true))}>Organization chart</button>
            <button onClick={() => add(cardPreset('cards3'))}>3-Card icon grid</button>
            <button onClick={() => add(cardPreset('layers'))}>Architecture stack</button>
            <button onClick={() => add(cardPreset('steps5'))}>5-Step process flow</button>
            <button onClick={() => add(cardPreset('thankyou'))}>Thank you contact cards</button>
            <button
              onClick={() =>
                insert({
                  kind: 'code',
                  text: 'const total = 42',
                  w: 58,
                  h: 25,
                  fill: '#242232',
                  color: '#f1f5f9',
                  size: 16,
                  radius: 8
                })
              }
            >
              Code block
            </button>
            <button onClick={() => insert({ kind: 'math', text: 'E = mc^2', h: 22 })}>
              LaTeX equation
            </button>
          </>
        )}
        {panel === 'Properties' && (
          <>
            {!slide.freeform && (
              <button onClick={() => change(detach(slide))}>Convert layout to objects</button>
            )}
            <div className="nv-wrap">
              <button disabled={!one} onClick={copy}>
                Copy
              </button>
              <button onClick={paste}>Paste</button>
              <button disabled={!one} onClick={() => patch({ locked: !one.locked })}>
                {one?.locked ? 'Unlock' : 'Lock'}
              </button>
              <button disabled={!one || one.locked} onClick={remove}>
                Delete
              </button>
            </div>
            {one && !one.locked && (
              <>
                <h4>{chosen.length > 1 ? chosen.length + ' selected' : one.kind}</h4>
                {!['image', 'icon', 'chart', 'media'].includes(one.kind) && (
                  <textarea
                    rows={3}
                    aria-label="Object text"
                    value={one.text || ''}
                    onChange={(e) =>
                      write(
                        items.map((o) =>
                          o === one ? { ...o, text: e.target.value, paragraphs: undefined } : o
                        )
                      )
                    }
                  />
                )}
                <div className="nv-wrap">
                  <button onClick={() => shiftLayer(true)}>Forward</button>
                  <button onClick={() => shiftLayer(false)}>Backward</button>
                  <button onClick={() => arrange(true)}>To front</button>
                  <button onClick={() => arrange(false)}>To back</button>
                  <button
                    disabled={chosen.length < 2}
                    onClick={() => patch({ group: crypto.randomUUID() })}
                  >
                    Group
                  </button>
                  <button disabled={!one.group} onClick={() => patch({ group: undefined })}>
                    Ungroup
                  </button>
                  <button disabled={!one} onClick={() => add(fresh(chosen, 2.5))}>
                    Duplicate
                  </button>
                  <button
                    onClick={() => {
                      const {
                        font,
                        size,
                        bold,
                        italic,
                        underline,
                        color,
                        fill,
                        border,
                        align,
                        radius,
                        shadow,
                        opacity
                      } = one
                      setBrush({
                        font,
                        size,
                        bold,
                        italic,
                        underline,
                        color,
                        fill,
                        border,
                        align,
                        radius,
                        shadow,
                        opacity
                      })
                      toast.info('Click an object to apply this format.')
                    }}
                  >
                    Format painter
                  </button>
                </div>
                <h4>Align & Distribute</h4>
                <div className="nv-wrap">
                  {(['left', 'center', 'right', 'top', 'middle', 'bottom'] as const).map((m) => (
                    <button key={m} onClick={() => alignSelected(m)}>
                      {m[0].toUpperCase() + m.slice(1)}
                    </button>
                  ))}
                  <button disabled={chosen.length < 3} onClick={() => distributeSelected('h')}>
                    Dist H
                  </button>
                  <button disabled={chosen.length < 3} onClick={() => distributeSelected('v')}>
                    Dist V
                  </button>
                </div>
                {one.kind === 'code' && (
                  <label>
                    Language
                    <select
                      value={one.language || 'javascript'}
                      onChange={(e) => patch({ language: e.target.value })}
                    >
                      {docxCodeLanguages.map((l) => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  </label>
                )}
                {one.kind === 'shape' && (
                  <>
                    <label>
                      Stroke
                      <select
                        value={one.strokeStyle || 'solid'}
                        onChange={(e) => patch({ strokeStyle: e.target.value as 'solid' | 'dashed' | 'dotted' })}
                      >
                        <option value="solid">Solid</option>
                        <option value="dashed">Dashed</option>
                        <option value="dotted">Dotted</option>
                      </select>
                    </label>
                    {one.shape === 'line' && (
                      <div className="nv-wrap">
                        <button aria-pressed={!!one.arrowStart} onClick={() => patch({ arrowStart: !one.arrowStart })}>
                          ← Start
                        </button>
                        <button aria-pressed={!!one.arrowEnd} onClick={() => patch({ arrowEnd: !one.arrowEnd })}>
                          End →
                        </button>
                      </div>
                    )}
                  </>
                )}
                {one.kind === 'text' && (
                  <>
                    <label>
                      Link URL / slide:N
                      <input
                        placeholder="https://… or slide:2"
                        value={one.href || ''}
                        onChange={(e) => patch({ href: e.target.value || undefined })}
                      />
                    </label>
                    {field('Line height', one.lineHeight || 1.3, (lineHeight) => patch({ lineHeight }), 0.8, 3, 0.1)}
                    <button
                      type="button"
                      onClick={() => {
                        const lines = (one.text || '').split('\n')
                        const toggled = lines.every((l) => l.startsWith('• '))
                          ? lines.map((l) => l.slice(2)).join('\n')
                          : lines.map((l) => (l.startsWith('• ') ? l : '• ' + l)).join('\n')
                        patch({ text: toggled })
                      }}
                    >
                      Toggle bullets
                    </button>
                  </>
                )}
                {one.kind === 'image' ? (
                  <>
                    {field('Crop zoom %', one.crop || 100, (crop) => patch({ crop }), 100, 500)}
                    {field('Focus X', one.panX ?? 50, (panX) => patch({ panX }))}
                    {field('Focus Y', one.panY ?? 50, (panY) => patch({ panY }))}
                  </>
                ) : (
                  <>
                    {font(one.font, (font) => patch({ font }))}
                    {field('Size · pt', one.size || 18, (size) => patch({ size }), 4, 200)}
                    <div className="nv-wrap">
                      {(['bold', 'italic', 'underline'] as const).map((k) => (
                        <button
                          key={k}
                          aria-pressed={!!one[k]}
                          onClick={() => patch({ [k]: !one[k] })}
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                    <div className="nv-wrap">
                      {(['left', 'center', 'right'] as const).map((align) => (
                        <button key={align} onClick={() => patch({ align })}>
                          {align}
                        </button>
                      ))}
                    </div>
                    {color('Text / icon', one.color, (color) => patch({ color }))}
                    {color('Fill', one.fill, (fill) => patch({ fill }))}
                  </>
                )}
                {color('Border', one.border, (border) => patch({ border }))}
                <div className="nv-wrap">
                  <button onClick={() => patch({ fill: undefined, border: undefined })}>
                    Clear fill & line
                  </button>
                  <button
                    aria-pressed={!!one.shadow}
                    onClick={() => patch({ shadow: !one.shadow })}
                  >
                    Shadow
                  </button>
                </div>
                {field('Corners', one.radius || 0, (radius) => patch({ radius }))}
                {field('Opacity %', one.opacity ?? 100, (opacity) => patch({ opacity }))}
                {field(
                  'Rotation °',
                  one.rotation || 0,
                  (rotation) => patch({ rotation }),
                  -360,
                  360
                )}
                {chosen.length === 1 &&
                  (['x', 'y', 'w', 'h'] as const).map((k) => (
                    <div key={k}>
                      {field(
                        k.toUpperCase() + ' %',
                        one[k],
                        (v) => patch({ [k]: v }),
                        k === 'w' || k === 'h' ? 0.1 : -100,
                        200,
                        0.1
                      )}
                    </div>
                  ))}
              </>
            )}
            <h4>Layers · Ctrl-click to select</h4>
            {!items.length && (
              <p>Insert an object or convert the current layout to edit its parts.</p>
            )}
            {[...items].reverse().map((o) => (
              <button
                className="nv-row"
                key={o.id}
                aria-pressed={ids.includes(o.id)}
                onClick={(e) => selectItem(o, e.ctrlKey || e.metaKey)}
              >
                {o.locked ? '🔒 ' : ''}
                {o.text || o.kind}
              </button>
            ))}
          </>
        )}
        {panel === 'Design' && (() => {
          const activeTemplateIndex = slideTemplates.findIndex(
            (spec) =>
              slide.bgColor?.toLowerCase() === spec.bg.toLowerCase() &&
              slide.gradient?.toLowerCase() === spec.gradient.toLowerCase()
          )
          const activeTemplate = activeTemplateIndex >= 0 ? slideTemplates[activeTemplateIndex] : undefined
          return (
            <>
              <h4>Themes & templates</h4>
              <p className="nv-template-hint">Click a preview to apply, or + for a new slide.</p>
              <button
                type="button"
                className="nv-template-apply-all"
                disabled={!activeTemplate || deck.slides.length < 2}
                title={
                  activeTemplate
                    ? `Apply ${activeTemplate.label} theme to all ${deck.slides.length} slides`
                    : 'Select a theme below first'
                }
                onClick={() => {
                  if (!activeTemplate || activeTemplateIndex < 0) return
                  save({
                    theme: activeTemplate.theme,
                    slides: deck.slides.map((s) => ({
                      ...s,
                      ...applyTemplate(s, activeTemplateIndex)
                    }))
                  })
                  toast.success(
                    `Applied ${activeTemplate.label} to all ${deck.slides.length} slides`
                  )
                }}
              >
                {activeTemplate
                  ? `Apply "${activeTemplate.label}" to all (${deck.slides.length})`
                  : 'Select a theme to apply to all'}
              </button>
              <div className="nv-template-grid">
                {slideTemplates.map((spec, i) => {
                  const active = i === activeTemplateIndex
                  return (
                    <div
                      className="nv-template-card"
                      data-active={active || undefined}
                      key={spec.id}
                    >
                      <button
                        type="button"
                        className="nv-template-apply"
                        aria-pressed={active}
                        title={`Apply ${spec.label} theme to current slide`}
                        onClick={() => change(applyTemplate(slide, i))}
                      >
                        <span
                          className="nv-template-thumb"
                          aria-hidden="true"
                          style={{
                            background: `linear-gradient(125deg, ${spec.bg}, ${spec.gradient})`,
                            color: spec.color
                          }}
                        >
                          {spec.decor.map((d, j) => (
                            <span
                              key={j}
                              className="nv-template-decor"
                              data-shape={d.shape}
                              style={{
                                left: (d.x ?? 0) + '%',
                                top: (d.y ?? 0) + '%',
                                width: (d.w ?? 0) + '%',
                                height: (d.h ?? 0) + '%',
                                transform: d.rotation ? `rotate(${d.rotation}deg)` : undefined,
                                background: d.fill || 'transparent',
                                opacity: (d.opacity ?? 100) / 100,
                                border: d.border ? `1px solid ${d.border}` : undefined,
                                borderRadius:
                                  d.shape === 'ellipse'
                                    ? '50%'
                                    : d.radius
                                      ? Math.max(2, Math.round(d.radius / 4)) + 'px'
                                      : d.shape === 'roundRect'
                                        ? '3px'
                                        : undefined
                              }}
                            />
                          ))}
                          <span
                            className="nv-template-copy"
                            style={{
                              left: spec.textX + '%',
                              width: spec.textW + '%',
                              textAlign: spec.align,
                              fontFamily: spec.font
                            }}
                          >
                            <b style={{ color: spec.accent }}>Aa</b>
                            <i />
                          </span>
                        </span>
                        <span className="nv-template-name">{spec.label}</span>
                      </button>
                      <button
                        type="button"
                        className="nv-template-add"
                        title={`Insert ${spec.label} as a new slide`}
                        aria-label={`Insert ${spec.label} as new slide`}
                        onClick={() =>
                          append([{ ...createSlide('title', spec.label), ...template(i, spec.label) }])
                        }
                      >
                        <Plus aria-hidden="true" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </>
          )
        })()}
        {panel === 'Design' && (
          <>
            <h4>Slide background</h4>
            {color('Base', slide.bgColor || master.paper || '#ffffff', (bgColor) =>
              change({ bgColor })
            )}
            {color('Gradient end', slide.gradient, (gradient) =>
              change({ gradient, backdrop: undefined })
            )}
            {slide.gradient &&
              field('Gradient angle °', slide.gradientAngle ?? 125, (gradientAngle) =>
                change({ gradientAngle }), 0, 360, 5
              )}
            <FileField
              label="Background image"
              accept="image/*"
              action={(f) =>
                void run(async () => {
                  const backdrop = await readImage(f)
                  checkCurrent()
                  change({ backdrop, gradient: undefined })
                })
              }
            />
            {slide.backdrop && (
              <>
                {field('Blur (px)', slide.backdropBlur || 0, (backdropBlur) => change({ backdropBlur }), 0, 20, 1)}
                {field('Dim overlay %', slide.backdropDim || 0, (backdropDim) => change({ backdropDim }), 0, 80, 5)}
              </>
            )}
            <button
              onClick={() =>
                change({ backdrop: undefined, gradient: undefined, bgColor: undefined })
              }
            >
              Reset background
            </button>
            <h4>Slide master · all slides</h4>
            {font(master.font, (font) => updateMaster({ font }))}
            {color('Paper', master.paper || '#ffffff', (paper) => updateMaster({ paper }))}
            {color('Text', master.ink || '#202124', (ink) => updateMaster({ ink }))}
            {color('Accent', master.accent, (accent) => updateMaster({ accent }))}
            <FileField
              label="Place logo"
              accept="image/*"
              action={(f) =>
                void run(async () => {
                  const logo = await readImage(f, true)
                  checkCurrent()
                  updateMaster({ logo })
                })
              }
            />
            <input
              placeholder="Shared footer"
              aria-label="Shared footer"
              value={deck.footerText || ''}
              onChange={(e) => save({ footerText: e.target.value })}
            />
            <label>
              Footer align
              <select
                value={master.footerAlign || 'left'}
                onChange={(e) => updateMaster({ footerAlign: e.target.value as 'left' | 'center' | 'right' })}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </label>
            <button
              type="button"
              aria-pressed={!!master.showDate}
              onClick={() => updateMaster({ showDate: !master.showDate })}
            >
              {master.showDate ? 'Hide date on slides' : 'Show date on slides'}
            </button>
            <button onClick={() => save({ master: undefined, footerText: '' })}>
              Reset master
            </button>
            <h4>Slide size · inches</h4>
            <div className="nv-wrap">
              {['16:9', '4:3', 'Portrait'].map((s, i) => (
                <button
                  key={s}
                  onClick={() =>
                    save({
                      master: resizeDeck(master, [13.333333, 10, 7.5][i], [7.5, 7.5, 13.333333][i])
                    })
                  }
                >
                  {s}
                </button>
              ))}
            </div>
            {field(
              'Width',
              master.width || 13.333333,
              (width) => updateMaster({ width }),
              2,
              56,
              0.1
            )}
            {field(
              'Height',
              master.height || 7.5,
              (height) => updateMaster({ height }),
              2,
              56,
              0.1
            )}
          </>
        )}
        {panel === 'Motion' && (
          <>
            <h4>Slide transition</h4>
            {motion('Effect', slide.motion || deck.transition || 'none', (motion) =>
              change({ motion })
            )}
            {field('Duration · s', slide.speed || 0.55, (speed) => change({ speed }), 0.1, 10, 0.1)}
            {field('Auto after · s', slide.advance || 0, (advance) => change({ advance }), 0, 600)}
            <p>Zero waits for a click. Space also advances.</p>
            <button
              onClick={() =>
                save({
                  slides: deck.slides.map((s) => ({
                    ...s,
                    advance: slide.advance,
                    motion: slide.motion,
                    speed: slide.speed
                  }))
                })
              }
            >
              Apply to all slides
            </button>
            <button
              onClick={() => {
                setIds([])
                setPreview((v) => v + 1)
              }}
            >
              Preview motion
            </button>
            {preview > 0 && <button onClick={() => setPreview(0)}>End preview</button>}
            <h4>Object animation</h4>
            {one ? (
              <>
                {motion('Entrance', one.effect || 'none', (effect) =>
                  patch({ effect, order: one.order ?? animated.length + 1 })
                )}
                {field(
                  'Duration · s',
                  one.duration || 0.6,
                  (duration) => patch({ duration }),
                  0.1,
                  20,
                  0.1
                )}
                {field('Delay · s', one.delay || 0, (delay) => patch({ delay }), 0, 60, 0.1)}
                <label>
                  Start
                  <select
                    value={one.click ? 'click' : 'auto'}
                    onChange={(e) => patch({ click: e.target.value === 'click' })}
                  >
                    <option value="auto">Automatic</option>
                    <option value="click">On click</option>
                  </select>
                </label>
              </>
            ) : (
              <p>Select an object on the slide to animate it.</p>
            )}
            <h4>Timeline</h4>
            {animated.map((o, i) => (
              <div className="nv-cue" key={o.id}>
                <button className="nv-row" aria-pressed={one === o} onClick={() => setIds([o.id])}>
                  {i + 1}. {o.click ? 'Click' : 'Auto'} · {o.effect} · {o.text || o.kind}
                </button>
                <button
                  disabled={!i}
                  aria-label="Move animation earlier"
                  onClick={() => {
                    const list = [...animated]
                    list.splice(i, 1)
                    list.splice(i - 1, 0, o)
                    write(
                      items.map((v) =>
                        list.includes(v) ? { ...v, order: list.indexOf(v) + 1 } : v
                      )
                    )
                  }}
                >
                  <ChevronUp />
                </button>
              </div>
            ))}
          </>
        )}
        {panel === 'Comments' && (
          <>
            <h4>Slide {index + 1} comments</h4>
            <div className="nv-wrap">
              {(['all', 'open', 'resolved'] as const).map((f) => (
                <button key={f} aria-pressed={commentFilter === f} onClick={() => setCommentFilter(f)}>
                  {f}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              placeholder="Add review comment…"
              aria-label="Slide comment"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
            />
            <button
              disabled={!commentDraft.trim()}
              onClick={() => {
                const next: SlideComment = {
                  id: crypto.randomUUID(),
                  text: commentDraft.trim(),
                  author: 'You',
                  createdAt: new Date().toISOString()
                }
                change({ comments: [...(slide.comments || []), next] })
                setCommentDraft('')
              }}
            >
              Add comment
            </button>
            {(slide.comments || [])
              .filter((c) => (commentFilter === 'all' ? true : commentFilter === 'resolved' ? !!c.resolved : !c.resolved))
              .map((c) => (
                <div key={c.id} style={{ border: '1px solid var(--rule)', borderRadius: 6, padding: 6 }}>
                  <p style={{ textDecoration: c.resolved ? 'line-through' : undefined }}>{c.text}</p>
                  <div className="nv-wrap">
                    <button
                      onClick={() =>
                        change({
                          comments: (slide.comments || []).map((x) =>
                            x.id === c.id ? { ...x, resolved: !x.resolved } : x
                          )
                        })
                      }
                    >
                      {c.resolved ? 'Reopen' : 'Resolve'}
                    </button>
                    <button
                      onClick={() =>
                        change({ comments: (slide.comments || []).filter((x) => x.id !== c.id) })
                      }
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
          </>
        )}
        {panel === 'Find' && (
          <>
            <input
              aria-label="Find text"
              placeholder="Find text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <input
              aria-label="Replace with"
              placeholder="Replace with"
              value={replacement}
              onChange={(e) => setReplacement(e.target.value)}
            />
            <button
              disabled={!query}
              onClick={() =>
                save({ slides: deck.slides.map((s) => replaceText(s, query, replacement)) })
              }
            >
              Replace all
            </button>
            <h4>Matching slides</h4>
            {query &&
              deck.slides.map(
                (s, i) =>
                  JSON.stringify(replaceText(s, query, '')) !== JSON.stringify(s) && (
                    <button className="nv-row" key={s.id} onClick={() => select(s.id)}>
                      {i + 1}. {s.title}
                    </button>
                  )
              )}
          </>
        )}
        {panel === 'Files' && (
          <>
            <h4>Import slides</h4>
            <FileField
              label="Insert PowerPoint slides"
              accept=".pptx"
              action={(f) =>
                void run(async () => {
                  if (!window.api?.vault?.importSlides)
                    throw Error('Import requires the desktop app.')
                  const imported = parsePptxDeck(
                    await window.api.vault.importSlides(new Uint8Array(await f.arrayBuffer()))
                  )
                  checkCurrent()
                  append(imported.slides)
                  toast.info(imported.importWarning || 'Slides inserted.')
                })
              }
            />
            <p>Imports editable copies after this slide. Complex formatting may change.</p>
            <h4>Export a copy</h4>
            <label>
              Slides
              <input
                aria-label="Slide range"
                value={range}
                onChange={(e) => setRange(e.target.value)}
              />
            </label>
            <div className="nv-wrap">
              <button onClick={() => setRange('all')}>All</button>
              <button onClick={() => setRange(String(index + 1))}>Current</button>
            </div>
            <p>
              Use 1, 3-5 to select slides. Images and PDF capture static slides. PowerPoint may
              simplify effects, media and typography.
            </p>
            <label>
              Format
              <select value={format} onChange={(e) => setFormat(e.target.value)}>
                {['pdf', 'png', 'jpeg', 'pptx'].map((f) => (
                  <option value={f} key={f}>
                    {f.toUpperCase()}
                  </option>
                ))}
              </select>
            </label>
            {format === 'pdf' && (
              <>
                <label>
                  Slides / page
                  <select
                    value={handoutPerPage}
                    onChange={(e) => setHandoutPerPage(Number(e.target.value) as 1 | 2 | 4 | 6)}
                  >
                    <option value={1}>1 (Full)</option>
                    <option value={2}>2 (Handout)</option>
                    <option value={4}>4 (Handout)</option>
                    <option value={6}>6 (Handout)</option>
                  </select>
                </label>
                <button
                  type="button"
                  aria-pressed={includeNotes}
                  onClick={() => setIncludeNotes((v) => !v)}
                >
                  {includeNotes ? '✓ Include speaker notes' : 'Include speaker notes'}
                </button>
              </>
            )}
            <button
              disabled={busy}
              onClick={() =>
                void run(() =>
                  exportSlides(deck, selectedSlides(range, deck.slides.length, index), format, name, {
                    slidesPerPage: handoutPerPage,
                    includeNotes
                  })
                )
              }
            >
              {busy ? 'Working…' : 'Export copy'}
            </button>
            <button
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  const reduce = async (src?: string): Promise<string | undefined> => {
                    if (!src?.startsWith('data:image/') || src.startsWith('data:image/gif'))
                      return src
                    const blob = await (await fetch(src)).blob()
                    return readImage(new File([blob], 'image', { type: blob.type }), true)
                  }
                  const slides = await Promise.all(
                    deck.slides.map(async (s) => ({
                      ...s,
                      backdrop: await reduce(s.backdrop),
                      imageUrl: await reduce(s.imageUrl),
                      objects: await Promise.all(
                        (s.objects || []).map(async (o) => ({ ...o, src: await reduce(o.src) }))
                      )
                    }))
                  )
                  checkCurrent()
                  save({ slides })
                  toast.success('Embedded images optimized.')
                })
              }
            >
              Compress images
            </button>
            <h4>Version history</h4>
            <p>Keep up to ten manual checkpoints in this vault.</p>
            <input
              placeholder="Snapshot label (optional)"
              aria-label="Snapshot label"
              value={versionLabel}
              onChange={(e) => setVersionLabel(e.target.value)}
            />
            <button onClick={saveVersion}>Save version</button>
            {deck.versions?.map((v) => (
              <div className="nv-cue" key={v.date}>
                <button
                  className="nv-row"
                  onClick={() => save({ ...parsePptxDeck(v.body), versions: deck.versions })}
                >
                  {v.label ? `${v.label} · ` : ''}{new Date(v.date).toLocaleString()}
                </button>
                <button
                  aria-label="Delete version"
                  onClick={() =>
                    save({ versions: (deck.versions || []).filter((x) => x.date !== v.date) })
                  }
                >
                  <X />
                </button>
              </div>
            ))}
          </>
        )}
      </div>
    </aside>
  )
  return {
    tools,
    panel,
    togglePanel,
    addText: () => insert({}),
    addBlank: () => append([{ ...createSlide('content', 'Blank'), body: '', freeform: true }]),
    pane,
    layer,
    preview,
    shape,
    openImages,
    one,
    patch,
    display: draft ? { ...slide, objects: draft } : slide,
    showRuler,
    startMarquee,
    clear: () => {
      setIds([])
      setPreview(0)
    }
  }
}
