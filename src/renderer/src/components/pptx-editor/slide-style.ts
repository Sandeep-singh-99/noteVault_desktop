import type { CSSProperties } from 'react'
import type { CanvasItem, PptxSlide, SlideMaster } from './pptx-deck'
import {
  Star,
  Heart,
  Cloud,
  Globe,
  Lightbulb,
  TrendingUp,
  Users,
  CheckCircle,
  Target,
  Clock,
  Layers,
  Mail
} from 'lucide-react'
export const icons = {
  Star,
  Heart,
  Cloud,
  Globe,
  Lightbulb,
  TrendingUp,
  Users,
  CheckCircle,
  Target,
  Clock,
  Layers,
  Mail
}
export const effects = ['none', 'fade', 'slide', 'zoom', 'fly', 'wipe', 'bounce'] as const
export function surface(slide: PptxSlide, master?: SlideMaster): CSSProperties {
  const w = master?.width || 13.333333,
    h = master?.height || 7.5
  return {
    aspectRatio: String(w / h),
    containerType: 'inline-size',
    colorScheme: 'light',
    ...(master?.font ? { fontFamily: master.font } : {}),
    ...(master?.ink ? { '--slide-fg': master.ink, '--slide-muted': master.ink } : {}),
    ...(master?.accent ? { '--slide-accent': master.accent } : {}),
    ...(!slide.bgColor && master?.paper ? { '--slide-bg': master.paper } : {}),
    backgroundImage: slide.backdrop?.startsWith('data:image/')
      ? 'url("' + slide.backdrop + '")'
      : slide.gradient
        ? 'linear-gradient(125deg,var(--slide-bg),' + slide.gradient + ')'
        : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  } as CSSProperties
}
export function timeline(items: CanvasItem[]) {
  let step = 0
  const steps = new Map<string, number>()
  for (const o of [...items].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
    if (!o.effect || o.effect === 'none') continue
    if (o.click) step++
    steps.set(o.id, step)
  }
  return { steps, count: step }
}
