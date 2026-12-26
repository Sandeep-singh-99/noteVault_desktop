import type { CSSProperties } from 'react'
import type { CanvasItem, PptxSlide, SlideMaster } from './pptx-deck'
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle,
  Clock,
  Cloud,
  Cpu,
  CreditCard,
  Database,
  FileText,
  Globe,
  Heart,
  Image,
  Key,
  Layers,
  Lightbulb,
  List,
  Lock,
  LogIn,
  Mail,
  MessageSquare,
  Network,
  Package,
  Receipt,
  Scale,
  Settings,
  Shield,
  ShoppingCart,
  Star,
  Store,
  Target,
  TrendingUp,
  User,
  UserPlus,
  Users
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
  Mail,
  AlertTriangle,
  BadgeCheck,
  Cpu,
  CreditCard,
  Database,
  FileText,
  Image,
  Key,
  List,
  Lock,
  LogIn,
  MessageSquare,
  Network,
  Package,
  Receipt,
  Scale,
  Settings,
  Shield,
  ShoppingCart,
  Store,
  User,
  UserPlus
}
export const effects = ['none', 'fade', 'slide', 'push', 'zoom', 'fly', 'wipe', 'flip', 'bounce'] as const
export function surface(slide: PptxSlide, master?: SlideMaster): CSSProperties {
  const w = master?.width || 13.333333,
    h = master?.height || 7.5
  const angle = slide.gradientAngle ?? 125
  const dim = slide.backdropDim ? Math.max(0, Math.min(80, slide.backdropDim)) / 100 : 0
  const dimLayer =
    dim > 0 ? `linear-gradient(rgb(0 0 0 / ${dim}), rgb(0 0 0 / ${dim})), ` : ''
  return {
    aspectRatio: String(w / h),
    containerType: 'inline-size',
    colorScheme: 'light',
    ...(master?.font ? { fontFamily: master.font } : {}),
    ...(master?.ink ? { '--slide-fg': master.ink, '--slide-muted': master.ink } : {}),
    ...(master?.accent ? { '--slide-accent': master.accent } : {}),
    ...(!slide.bgColor && master?.paper ? { '--slide-bg': master.paper } : {}),
    backgroundImage: slide.backdrop?.startsWith('data:image/')
      ? dimLayer + 'url("' + slide.backdrop + '")'
      : slide.gradient
        ? `linear-gradient(${angle}deg,var(--slide-bg),${slide.gradient})`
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
