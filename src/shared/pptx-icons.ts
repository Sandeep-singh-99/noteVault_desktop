export const MATERIAL_ICON_ALIASES: Record<string, string> = {
  assignment: 'FileText',
  report_problem: 'AlertTriangle',
  warning: 'AlertTriangle',
  task_alt: 'CheckCircle',
  check_circle: 'CheckCircle',
  trending_up: 'TrendingUp',
  hub: 'Network',
  insights: 'Lightbulb',
  track_changes: 'Target',
  dns: 'Database',
  database: 'Database',
  security: 'Shield',
  shield: 'Shield',
  shopping_cart: 'ShoppingCart',
  psychology: 'Cpu',
  layers: 'Layers',
  person: 'User',
  person_add: 'UserPlus',
  group: 'Users',
  store: 'Store',
  payments: 'CreditCard',
  payment: 'CreditCard',
  rate_review: 'MessageSquare',
  receipt_long: 'Receipt',
  settings_suggest: 'Settings',
  inventory: 'Package',
  image: 'Image',
  format_list_bulleted: 'List',
  rule: 'Scale',
  login: 'LogIn',
  vpn_key: 'Key',
  cookie: 'Lock',
  mail: 'Mail',
  badge: 'BadgeCheck',
  cloud: 'Cloud',
  star: 'Star',
  favorite: 'Heart',
  public: 'Globe',
  schedule: 'Clock'
}

export function resolvePptxIconName(text: string, fontFamily?: string): string | undefined {
  const clean = text.trim().toLowerCase()
  if (!clean) return undefined
  if (MATERIAL_ICON_ALIASES[clean]) {
    // Only auto-convert single-word snake_case tokens when using an icon font or exact Material name.
    const isIconFont = !!fontFamily && /material|icon|symbol|awesome/i.test(fontFamily)
    if (isIconFont || clean.includes('_') || clean === 'dns' || clean === 'hub' || clean === 'mail' || clean === 'badge' || clean === 'cookie' || clean === 'shield' || clean === 'person' || clean === 'store' || clean === 'payments' || clean === 'payment' || clean === 'psychology' || clean === 'assignment' || clean === 'insights' || clean === 'security' || clean === 'layers' || clean === 'inventory' || clean === 'image' || clean === 'rule' || clean === 'login') {
      return MATERIAL_ICON_ALIASES[clean]
    }
  }
  return undefined
}
