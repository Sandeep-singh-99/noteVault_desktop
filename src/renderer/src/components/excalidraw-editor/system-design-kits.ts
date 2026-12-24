export type SystemDesignCategory =
  | 'frontend'
  | 'mobile'
  | 'backend'
  | 'ai'
  | 'data'
  | 'messaging'
  | 'ops'
  | 'layout'
  | 'aws'
  | 'gcp'
  | 'azure'
  | 'platforms'
  | 'icons'

export type SystemDesignIconKey =
  | 'user'
  | 'web'
  | 'spa'
  | 'ssr'
  | 'state'
  | 'ui'
  | 'cdn'
  | 'realtime'
  | 'pwa'
  | 'mobile'
  | 'apple'
  | 'android'
  | 'bell'
  | 'sync'
  | 'link'
  | 'lb'
  | 'proxy'
  | 'nginx'
  | 'gateway'
  | 'server'
  | 'service'
  | 'api'
  | 'graphql'
  | 'grpc'
  | 'worker'
  | 'serverless'
  | 'clock'
  | 'ai'
  | 'agent'
  | 'rag'
  | 'vector'
  | 'embed'
  | 'gpu'
  | 'tools'
  | 'prompt'
  | 'memory'
  | 'docling'
  | 'graph'
  | 'audio'
  | 'vision'
  | 'registry'
  | 'hitl'
  | 'sql'
  | 'nosql'
  | 'cache'
  | 'storage'
  | 'search'
  | 'timeseries'
  | 'warehouse'
  | 'queue'
  | 'bus'
  | 'pubsub'
  | 'dlq'
  | 'webhook'
  | 'cdc'
  | 'k8s'
  | 'docker'
  | 'cicd'
  | 'auth'
  | 'waf'
  | 'vault'
  | 'dns'
  | 'metrics'
  | 'external'
  | 'flag'
  | 'zone'
  | 'decision'
  | 'step'
  | 'note'
  // Coding & DevTools
  | 'code'
  | 'terminal'
  | 'filecode'
  | 'binary'
  | 'regex'
  | 'bug'
  | 'func'
  | 'pkg'
  | 'hammer'
  | 'settings'
  | 'sliders'
  | 'layers3'
  | 'puzzle'
  | 'brackets'
  | 'keyboard'
  | 'monitor'
  | 'laptop'
  | 'usb'
  | 'circuit'
  | 'ram'
  // Git & CI
  | 'gitcommit'
  | 'gitpr'
  | 'gitmerge'
  | 'gitcompare'
  | 'tag'
  | 'history'
  | 'rocket'
  | 'archive'
  | 'rollback'
  | 'filter'
  // Testing, Security, Network & Observe
  | 'testtube'
  | 'flask'
  | 'gauge'
  | 'shieldcheck'
  | 'shieldalert'
  | 'fingerprint'
  | 'key'
  | 'scan'
  | 'router'
  | 'wifi'
  | 'cable'
  | 'ssh'
  | 'shieldban'
  | 'lockopen'
  | 'siren'
  | 'heartpulse'
  | 'microscope'
  | 'target'
  | 'crosshair'
  | 'radar'
  // Workflow & Business
  | 'lightbulb'
  | 'brain'
  | 'kanban'
  | 'checklist'
  | 'calendar'
  | 'timer'
  | 'hourglass'
  | 'bookmark'
  | 'trophy'
  | 'book'
  | 'pen'
  | 'presentation'
  | 'mail'
  | 'inbox'
  | 'send'
  | 'chat'
  | 'phone'
  | 'video'
  | 'users'
  | 'userplus'
  | 'briefcase'
  | 'building'
  | 'handshake'
  | 'wallet'
  | 'card'
  | 'receipt'
  | 'dollar'
  | 'scale'
  | 'lifebuoy'
  | 'ticket'
  | 'megaphone'
  | 'thumbsup'
  | 'star'
  | 'folder'
  | 'paperclip'
  | 'alert'
  | 'info'
  | 'help'
  | 'checkcircle'
  | 'xcircle'
  | 'play'
  | 'pause'
  | 'repeat'
  | 'compass'
  | 'map'
  | 'piechart'
  | 'linechart'
  | 'table'
  | 'calculator'
  | 'qrcode'
  | 'graduation'
  | 'stamp'
  | 'pin'

export const DEFAULT_FONT_FAMILY = 2 // FONT_FAMILY.Helvetica

export interface SkeletonLabel {
  text: string
  fontSize?: number
  fontFamily?: number
  strokeColor?: string
  textAlign?: 'left' | 'center' | 'right'
  verticalAlign?: 'top' | 'middle' | 'bottom'
}

export interface SkeletonShape {
  id: string
  type: 'rectangle' | 'ellipse' | 'diamond'
  x: number
  y: number
  width: number
  height: number
  strokeColor: string
  backgroundColor: string
  fillStyle?: 'solid' | 'hachure' | 'cross-hatch'
  strokeWidth?: number
  strokeStyle?: 'solid' | 'dashed' | 'dotted'
  roughness?: number
  roundness?: { type: 2 | 3 } | null
  opacity?: number
  groupIds?: string[]
  label?: SkeletonLabel
}

export interface SkeletonLine {
  id: string
  type: 'line'
  x: number
  y: number
  width: number
  height: number
  points: [number, number][]
  strokeColor: string
  backgroundColor?: string
  strokeWidth?: number
  strokeStyle?: 'solid' | 'dashed' | 'dotted'
  roughness?: number
  roundness?: { type: 2 } | null
  groupIds?: string[]
}

export interface SkeletonText {
  id: string
  type: 'text'
  x: number
  y: number
  text: string
  fontSize: number
  fontFamily: number
  strokeColor: string
  textAlign?: 'left' | 'center' | 'right'
  width?: number
  groupIds?: string[]
}

export type SystemDesignSkeleton = SkeletonShape | SkeletonLine | SkeletonText

export interface SystemDesignTone {
  accent: string
  border: string
  softBg: string
  text: string
}

export const SYSTEM_DESIGN_TONES = {
  blue: { accent: '#2563eb', border: '#93c5fd', softBg: '#eff6ff', text: '#1e40af' },
  indigo: { accent: '#4f46e5', border: '#a5b4fc', softBg: '#eef2ff', text: '#3730a3' },
  cyan: { accent: '#0891b2', border: '#67e8f9', softBg: '#ecfeff', text: '#155e75' },
  emerald: { accent: '#059669', border: '#6ee7b7', softBg: '#ecfdf5', text: '#065f46' },
  amber: { accent: '#d97706', border: '#fcd34d', softBg: '#fffbeb', text: '#92400e' },
  violet: { accent: '#7c3aed', border: '#c4b5fd', softBg: '#f5f3ff', text: '#5b21b6' },
  fuchsia: { accent: '#c026d3', border: '#f0abfc', softBg: '#fdf4ff', text: '#86198f' },
  rose: { accent: '#e11d48', border: '#fda4af', softBg: '#fff1f2', text: '#9f1239' },
  orange: { accent: '#ea580c', border: '#fdba74', softBg: '#fff7ed', text: '#9a3412' },
  teal: { accent: '#0d9488', border: '#5eead4', softBg: '#f0fdfa', text: '#115e59' },
  slate: { accent: '#475569', border: '#cbd5e1', softBg: '#f8fafc', text: '#334155' }
} as const satisfies Record<string, SystemDesignTone>

export type ToneKey = keyof typeof SYSTEM_DESIGN_TONES

export type IconGroup =
  | 'coding'
  | 'gitci'
  | 'testing'
  | 'security'
  | 'network'
  | 'observe'
  | 'workflow'
  | 'business'

export const ICON_GROUPS: Array<{ id: IconGroup; label: string }> = [
  { id: 'coding', label: 'Coding' },
  { id: 'gitci', label: 'Git / CI' },
  { id: 'testing', label: 'Testing' },
  { id: 'security', label: 'Security' },
  { id: 'network', label: 'Network' },
  { id: 'observe', label: 'Observe' },
  { id: 'workflow', label: 'Workflow' },
  { id: 'business', label: 'Business' }
]

export interface SystemDesignBlock {
  id: string
  title: string
  subtitle: string
  shortLabel: string
  category: SystemDesignCategory
  group?: IconGroup
  icon: SystemDesignIconKey
  tone: ToneKey
  description: string
  keywords: string[]
  kind: 'card' | 'zone' | 'decision' | 'step' | 'note'
  width: number
  height: number
  strokeStyle?: 'solid' | 'dashed' | 'dotted'
}

export const SYSTEM_DESIGN_CATEGORIES: Array<{
  id: SystemDesignCategory
  label: string
}> = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'backend', label: 'Backend' },
  { id: 'ai', label: 'AI / ML' },
  { id: 'data', label: 'Data' },
  { id: 'messaging', label: 'Msg' },
  { id: 'ops', label: 'Ops' },
  { id: 'layout', label: 'Layout' },
  { id: 'aws', label: 'AWS' },
  { id: 'gcp', label: 'GCP' },
  { id: 'azure', label: 'Azure' },
  { id: 'platforms', label: 'Cloud+' },
  { id: 'icons', label: 'Icons' }
]

export const SYSTEM_DESIGN_BLOCKS: SystemDesignBlock[] = [
  // Frontend
  {
    id: 'client',
    title: 'Client',
    subtitle: 'User · Browser',
    shortLabel: 'Client',
    category: 'frontend',
    icon: 'user',
    tone: 'slate',
    description: 'End user device or actor',
    keywords: ['user', 'actor', 'customer', 'browser', 'device'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'web-app',
    title: 'Web App',
    subtitle: 'React · Next.js',
    shortLabel: 'Web App',
    category: 'frontend',
    icon: 'web',
    tone: 'blue',
    description: 'Primary web frontend application',
    keywords: ['react', 'nextjs', 'frontend', 'browser', 'html', 'css', 'typescript'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'spa-app',
    title: 'SPA Client',
    subtitle: 'Vite · Vue · Angular',
    shortLabel: 'SPA / Vite',
    category: 'frontend',
    icon: 'spa',
    tone: 'cyan',
    description: 'Single-page frontend app',
    keywords: ['vite', 'vue', 'angular', 'svelte', 'solid', 'spa', 'frontend'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'ssr-app',
    title: 'SSR / Edge UI',
    subtitle: 'Next · Remix · Nuxt',
    shortLabel: 'SSR / Edge',
    category: 'frontend',
    icon: 'ssr',
    tone: 'indigo',
    description: 'Server-rendered / edge web app',
    keywords: ['ssr', 'rsc', 'remix', 'nuxt', 'astro', 'vercel', 'nextjs'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'state-store',
    title: 'Client State',
    subtitle: 'Zustand · Query',
    shortLabel: 'State / Query',
    category: 'frontend',
    icon: 'state',
    tone: 'violet',
    description: 'Global state & data-fetching cache',
    keywords: ['redux', 'zustand', 'tanstack', 'react query', 'jotai', 'pinia', 'cache'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'design-system',
    title: 'Design System',
    subtitle: 'UI Kit · Tailwind',
    shortLabel: 'UI System',
    category: 'frontend',
    icon: 'ui',
    tone: 'fuchsia',
    description: 'Shared component library & tokens',
    keywords: ['tailwind', 'shadcn', 'storybook', 'radix', 'components', 'tokens'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cdn',
    title: 'CDN / Edge',
    subtitle: 'Static · PoP',
    shortLabel: 'CDN / Edge',
    category: 'frontend',
    icon: 'cdn',
    tone: 'cyan',
    description: 'Edge caching & asset delivery',
    keywords: ['cloudflare', 'cloudfront', 'akamai', 'fastly', 'edge', 'static'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'pwa-sw',
    title: 'PWA / Worker',
    subtitle: 'Offline · Cache API',
    shortLabel: 'PWA / Offline',
    category: 'frontend',
    icon: 'pwa',
    tone: 'teal',
    description: 'Service worker & offline cache',
    keywords: ['pwa', 'service worker', 'indexeddb', 'offline', 'manifest'],
    kind: 'card',
    width: 196,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'browser-storage',
    title: 'Browser Store',
    subtitle: 'IndexedDB · Cookies',
    shortLabel: 'Browser Store',
    category: 'frontend',
    icon: 'storage',
    tone: 'emerald',
    description: 'localStorage, IndexedDB, cookies & OPFS',
    keywords: ['localstorage', 'sessionstorage', 'indexeddb', 'cookie', 'opfs', 'cache'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'fe-router',
    title: 'Router / Guards',
    subtitle: 'Routes · Lazy Load',
    shortLabel: 'Router',
    category: 'frontend',
    icon: 'link',
    tone: 'blue',
    description: 'Client routing, code-splitting & auth guards',
    keywords: ['router', 'react router', 'tanstack router', 'app router', 'lazy', 'code split'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'fe-realtime',
    title: 'Realtime Client',
    subtitle: 'WS · SSE · WebRTC',
    shortLabel: 'WS / WebRTC',
    category: 'frontend',
    icon: 'realtime',
    tone: 'cyan',
    description: 'Live UI updates, sockets & media streams',
    keywords: ['websocket', 'sse', 'webrtc', 'socketio', 'live', 'streaming', 'subscription'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'forms-valid',
    title: 'Forms & Valid.',
    subtitle: 'RHF · Zod Schema',
    shortLabel: 'Forms / Zod',
    category: 'frontend',
    icon: 'docling',
    tone: 'amber',
    description: 'Controlled forms, schemas & input validation',
    keywords: ['form', 'react hook form', 'formik', 'zod', 'yup', 'valibot', 'validation'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'fe-auth',
    title: 'Auth Client',
    subtitle: 'OAuth · Refresh · RBAC',
    shortLabel: 'Auth Client',
    category: 'frontend',
    icon: 'auth',
    tone: 'violet',
    description: 'Login flow, token refresh & protected routes',
    keywords: ['oauth', 'pkce', 'jwt', 'cookie', 'clerk', 'auth0', 'nextauth', 'session'],
    kind: 'card',
    width: 198,
    height: 62
  },
  {
    id: 'micro-frontend',
    title: 'Micro-Frontend',
    subtitle: 'Module Fed · Shell',
    shortLabel: 'Micro-FE',
    category: 'frontend',
    icon: 'k8s',
    tone: 'indigo',
    description: 'Independently deployed federated web apps',
    keywords: ['mfe', 'micro frontend', 'module federation', 'shell', 'single-spa', 'iframe'],
    kind: 'card',
    width: 196,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'fe-bundler',
    title: 'Build / Bundler',
    subtitle: 'Vite · Turbo · Roll',
    shortLabel: 'Bundler / Build',
    category: 'frontend',
    icon: 'cicd',
    tone: 'orange',
    description: 'Transpilation, bundling & monorepo builds',
    keywords: ['vite', 'webpack', 'rspack', 'esbuild', 'rolldown', 'turborepo', 'pnpm'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'wasm-worker',
    title: 'Web Worker',
    subtitle: 'WASM · Off-Thread',
    shortLabel: 'WASM / Worker',
    category: 'frontend',
    icon: 'gpu',
    tone: 'rose',
    description: 'Heavy compute off the UI main thread',
    keywords: ['wasm', 'webassembly', 'web worker', 'sharedarraybuffer', 'canvas', 'webgl'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'fe-rum',
    title: 'Web Vitals / RUM',
    subtitle: 'LCP · Sentry · Logs',
    shortLabel: 'RUM / Vitals',
    category: 'frontend',
    icon: 'metrics',
    tone: 'fuchsia',
    description: 'Frontend telemetry, errors & analytics',
    keywords: ['rum', 'web vitals', 'lcp', 'inp', 'cls', 'sentry', 'posthog', 'ga4', 'analytics'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'i18n-assets',
    title: 'i18n & Media',
    subtitle: 'Locales · Fonts · Img',
    shortLabel: 'i18n / Assets',
    category: 'frontend',
    icon: 'cdn',
    tone: 'teal',
    description: 'Localization, image optimization & fonts',
    keywords: ['i18n', 'intl', 'locales', 'rtl', 'webp', 'avif', 'fonts', 'images', 'seo'],
    kind: 'card',
    width: 196,
    height: 62
  },

  // Mobile
  {
    id: 'ios-app',
    title: 'iOS App',
    subtitle: 'Swift · SwiftUI',
    shortLabel: 'iOS App',
    category: 'mobile',
    icon: 'apple',
    tone: 'slate',
    description: 'Native Apple iOS client',
    keywords: ['ios', 'iphone', 'ipad', 'swift', 'swiftui', 'xcode', 'mobile'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'android-app',
    title: 'Android App',
    subtitle: 'Kotlin · Compose',
    shortLabel: 'Android App',
    category: 'mobile',
    icon: 'android',
    tone: 'emerald',
    description: 'Native Android mobile client',
    keywords: ['android', 'kotlin', 'jetpack', 'compose', 'java', 'mobile'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'react-native',
    title: 'React Native',
    subtitle: 'Expo · Cross-Plat',
    shortLabel: 'React Native',
    category: 'mobile',
    icon: 'mobile',
    tone: 'blue',
    description: 'Cross-platform JS mobile app',
    keywords: ['react native', 'expo', 'rn', 'ios', 'android', 'mobile'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'flutter-app',
    title: 'Flutter App',
    subtitle: 'Dart · Multi-Plat',
    shortLabel: 'Flutter',
    category: 'mobile',
    icon: 'mobile',
    tone: 'cyan',
    description: 'Cross-platform Flutter client',
    keywords: ['flutter', 'dart', 'ios', 'android', 'desktop', 'mobile'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'push-service',
    title: 'Push Service',
    subtitle: 'FCM · APNs',
    shortLabel: 'Push / FCM',
    category: 'mobile',
    icon: 'bell',
    tone: 'orange',
    description: 'Mobile push notification gateway',
    keywords: ['fcm', 'apns', 'firebase', 'notifications', 'onesignal', 'push'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'mobile-storage',
    title: 'Local Store',
    subtitle: 'SQLite · Hive',
    shortLabel: 'Local Store',
    category: 'mobile',
    icon: 'sql',
    tone: 'teal',
    description: 'On-device persistent storage',
    keywords: ['sqlite', 'realm', 'hive', 'mmkv', 'room', 'coredata', 'keychain'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'offline-sync',
    title: 'Sync Engine',
    subtitle: 'Offline Queue',
    shortLabel: 'Offline Sync',
    category: 'mobile',
    icon: 'sync',
    tone: 'indigo',
    description: 'Conflict resolution & background sync',
    keywords: ['sync', 'offline', 'crdt', 'retry', 'delta', 'powersync'],
    kind: 'card',
    width: 188,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'deep-links',
    title: 'Deep Links',
    subtitle: 'Universal · App',
    shortLabel: 'Deep Links',
    category: 'mobile',
    icon: 'link',
    tone: 'violet',
    description: 'Universal links & deferred routing',
    keywords: ['deep link', 'universal link', 'branch', 'routing', 'app links'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'mobile-biometrics',
    title: 'Keychain / Auth',
    subtitle: 'FaceID · Keystore',
    shortLabel: 'Biometrics',
    category: 'mobile',
    icon: 'auth',
    tone: 'violet',
    description: 'Biometrics, Keychain, Keystore & Secure Enclave',
    keywords: ['faceid', 'touchid', 'biometric', 'keychain', 'keystore', 'secure enclave', 'auth'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'mobile-state',
    title: 'Nav & State',
    subtitle: 'MVVM · Bloc · Riverpod',
    shortLabel: 'Nav / State',
    category: 'mobile',
    icon: 'state',
    tone: 'blue',
    description: 'Navigation stacks & client state management',
    keywords: ['mvvm', 'bloc', 'riverpod', 'redux', 'zustand', 'navigation', 'expo router'],
    kind: 'card',
    width: 198,
    height: 62
  },
  {
    id: 'mobile-network',
    title: 'Network Layer',
    subtitle: 'Dio · OkHttp · Retry',
    shortLabel: 'HTTP / Retry',
    category: 'mobile',
    icon: 'proxy',
    tone: 'cyan',
    description: 'Interceptors, token refresh, SSL pinning & backoff',
    keywords: ['dio', 'okhttp', 'retrofit', 'alamofire', 'ssl pinning', 'retry', 'interceptor'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'mobile-iap',
    title: 'In-App Billing',
    subtitle: 'StoreKit · Play Bill',
    shortLabel: 'IAP / Billing',
    category: 'mobile',
    icon: 'external',
    tone: 'amber',
    description: 'Subscriptions, receipts & RevenueCat',
    keywords: ['iap', 'storekit', 'play billing', 'revenuecat', 'subscription', 'receipt'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'mobile-release',
    title: 'Store / OTA',
    subtitle: 'TestFlight · EAS',
    shortLabel: 'Store / OTA',
    category: 'mobile',
    icon: 'cicd',
    tone: 'emerald',
    description: 'App Store, Play Console, Fastlane & OTA updates',
    keywords: ['app store', 'play store', 'testflight', 'eas', 'codepush', 'fastlane', 'ota'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'mobile-crash',
    title: 'Crash & Perf',
    subtitle: 'Crashlytics · ANR',
    shortLabel: 'Crashlytics',
    category: 'mobile',
    icon: 'metrics',
    tone: 'rose',
    description: 'Crash reporting, ANR, FPS & startup perf',
    keywords: ['crashlytics', 'sentry', 'anr', 'firebase perf', 'telemetry', 'oom', 'fps'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'mobile-media',
    title: 'Media / Camera',
    subtitle: 'Compress · Upload',
    shortLabel: 'Camera / Media',
    category: 'mobile',
    icon: 'vision',
    tone: 'fuchsia',
    description: 'Camera capture, compression & chunked uploads',
    keywords: ['camera', 'gallery', 'video', 'compression', 'tus', 'multipart', 'upload'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'mobile-location',
    title: 'Maps / GPS',
    subtitle: 'Location · Geofence',
    shortLabel: 'GPS / Maps',
    category: 'mobile',
    icon: 'dns',
    tone: 'teal',
    description: 'GPS tracking, geofencing & map SDKs',
    keywords: ['gps', 'location', 'geofence', 'mapbox', 'google maps', 'tracking'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'mobile-voip',
    title: 'Calls / WebRTC',
    subtitle: 'CallKit · LiveKit',
    shortLabel: 'Calls / VoIP',
    category: 'mobile',
    icon: 'audio',
    tone: 'indigo',
    description: 'Audio/video calling, VoIP & CallKit',
    keywords: ['webrtc', 'voip', 'callkit', 'livekit', 'agora', 'twilio', 'audio', 'video'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'mobile-ble',
    title: 'BLE / NFC / IoT',
    subtitle: 'Local Hardware',
    shortLabel: 'BLE / NFC',
    category: 'mobile',
    icon: 'pubsub',
    tone: 'slate',
    description: 'Bluetooth LE, NFC tags & device pairing',
    keywords: ['ble', 'bluetooth', 'nfc', 'iot', 'hardware', 'pairing', 'beacon'],
    kind: 'card',
    width: 192,
    height: 62,
    strokeStyle: 'dashed'
  },

  // Backend
  {
    id: 'load-balancer',
    title: 'Load Balancer',
    subtitle: 'L7 · TLS · Nginx',
    shortLabel: 'Load Balancer',
    category: 'backend',
    icon: 'lb',
    tone: 'cyan',
    description: 'Routes traffic across instances',
    keywords: ['lb', 'alb', 'nlb', 'nginx', 'haproxy', 'envoy', 'proxy'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'nginx',
    title: 'Nginx',
    subtitle: 'Reverse Proxy · LB',
    shortLabel: 'Nginx',
    category: 'backend',
    icon: 'nginx',
    tone: 'emerald',
    description: 'Web server, reverse proxy & load balancer',
    keywords: ['nginx', 'proxy', 'reverse proxy', 'load balancer', 'ssl', 'tls', 'http', 'static'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'reverse-proxy',
    title: 'Reverse Proxy',
    subtitle: 'Nginx · Caddy · Envoy',
    shortLabel: 'Reverse Proxy',
    category: 'backend',
    icon: 'proxy',
    tone: 'cyan',
    description: 'Inbound TLS, caching & routing proxy',
    keywords: ['proxy', 'reverse proxy', 'nginx', 'caddy', 'traefik', 'envoy', 'haproxy', 'ingress'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'forward-proxy',
    title: 'Forward Proxy',
    subtitle: 'Egress · NAT · Squid',
    shortLabel: 'Forward Proxy',
    category: 'ops',
    icon: 'proxy',
    tone: 'slate',
    description: 'Outbound client proxy, filtering & NAT',
    keywords: ['proxy', 'forward proxy', 'egress', 'nat', 'squid', 'mitm', 'vpn', 'gateway'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'api-gateway',
    title: 'API Gateway',
    subtitle: 'Auth · Rate Limit',
    shortLabel: 'API Gateway',
    category: 'backend',
    icon: 'gateway',
    tone: 'indigo',
    description: 'Single entry point & throttling',
    keywords: ['gateway', 'kong', 'apigee', 'traefik', 'rate limit', 'cors'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'app-server',
    title: 'App Server',
    subtitle: 'Node · Go · Java',
    shortLabel: 'App Server',
    category: 'backend',
    icon: 'server',
    tone: 'blue',
    description: 'Stateless backend runtime',
    keywords: ['node', 'express', 'nestjs', 'go', 'spring', 'java', 'rust', 'django', 'fastapi'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'microservice',
    title: 'Microservice',
    subtitle: 'Domain Service',
    shortLabel: 'Microservice',
    category: 'backend',
    icon: 'service',
    tone: 'indigo',
    description: 'Bounded domain service',
    keywords: ['service', 'domain', 'orders', 'users', 'billing', 'payments'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'rest-api',
    title: 'REST API',
    subtitle: 'HTTP · OpenAPI',
    shortLabel: 'REST API',
    category: 'backend',
    icon: 'api',
    tone: 'blue',
    description: 'JSON HTTP endpoint layer',
    keywords: ['rest', 'http', 'json', 'swagger', 'openapi', 'endpoint'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'graphql-api',
    title: 'GraphQL API',
    subtitle: 'Schema · Resolver',
    shortLabel: 'GraphQL',
    category: 'backend',
    icon: 'graphql',
    tone: 'fuchsia',
    description: 'Federated typed query graph',
    keywords: ['graphql', 'apollo', 'hasura', 'federation', 'query', 'mutation'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'grpc-service',
    title: 'gRPC Service',
    subtitle: 'HTTP/2 · Protobuf',
    shortLabel: 'gRPC',
    category: 'backend',
    icon: 'grpc',
    tone: 'teal',
    description: 'Low-latency internal RPC',
    keywords: ['grpc', 'protobuf', 'rpc', 'http2', 'connect', 'streaming'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'websocket',
    title: 'WebSocket Svr',
    subtitle: 'Realtime · Duplex',
    shortLabel: 'WebSocket',
    category: 'backend',
    icon: 'realtime',
    tone: 'cyan',
    description: 'Bidirectional realtime connections',
    keywords: ['websocket', 'ws', 'socketio', 'sse', 'live', 'chat', 'realtime'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'bff-layer',
    title: 'BFF Layer',
    subtitle: 'Backend for FE',
    shortLabel: 'BFF Layer',
    category: 'backend',
    icon: 'gateway',
    tone: 'violet',
    description: 'Client-tailored aggregation API',
    keywords: ['bff', 'aggregation', 'trpc', 'mobile api', 'web api'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'serverless',
    title: 'Serverless Fn',
    subtitle: 'Lambda · Cloud Fn',
    shortLabel: 'Serverless',
    category: 'backend',
    icon: 'serverless',
    tone: 'orange',
    description: 'Event-triggered auto-scaled fn',
    keywords: ['lambda', 'cloud functions', 'workers', 'faas', 'serverless'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'worker',
    title: 'Worker Pool',
    subtitle: 'Async Jobs',
    shortLabel: 'Worker',
    category: 'backend',
    icon: 'worker',
    tone: 'blue',
    description: 'Background consumer process',
    keywords: ['worker', 'consumer', 'celery', 'bullmq', 'sidekiq', 'async'],
    kind: 'card',
    width: 188,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'scheduler',
    title: 'Scheduler',
    subtitle: 'Cron · Temporal',
    shortLabel: 'Scheduler',
    category: 'backend',
    icon: 'clock',
    tone: 'amber',
    description: 'Periodic jobs & durable workflows',
    keywords: ['cron', 'temporal', 'airflow', 'workflow', 'timer', 'job'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'rate-limiter',
    title: 'Rate Limiter',
    subtitle: 'Token Bucket · Redis',
    shortLabel: 'Rate Limiter',
    category: 'backend',
    icon: 'waf',
    tone: 'rose',
    description: 'Throttling, quotas & sliding-window limits',
    keywords: ['rate limit', 'throttle', 'token bucket', 'leaky bucket', 'sliding window', 'quota'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'service-mesh',
    title: 'Service Mesh',
    subtitle: 'Istio · Linkerd · mTLS',
    shortLabel: 'Service Mesh',
    category: 'backend',
    icon: 'k8s',
    tone: 'indigo',
    description: 'Sidecar mTLS, retries & traffic splitting',
    keywords: ['istio', 'linkerd', 'envoy', 'mtls', 'sidecar', 'mesh', 'canary'],
    kind: 'card',
    width: 198,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'orm-layer',
    title: 'ORM / Data Access',
    subtitle: 'Prisma · Drizzle · SQL',
    shortLabel: 'ORM / Repo',
    category: 'backend',
    icon: 'sql',
    tone: 'emerald',
    description: 'Repository layer, pooling & migrations',
    keywords: ['prisma', 'drizzle', 'typeorm', 'sequelize', 'sqlalchemy', 'hibernate', 'pgbouncer'],
    kind: 'card',
    width: 198,
    height: 62
  },
  {
    id: 'auth-service',
    title: 'Auth Service',
    subtitle: 'RBAC · Session · JWT',
    shortLabel: 'Auth Service',
    category: 'backend',
    icon: 'auth',
    tone: 'violet',
    description: 'Backend identity, sessions & permissions',
    keywords: ['auth', 'rbac', 'abac', 'session', 'jwt', 'refresh token', 'oauth', 'oidc'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'payment-service',
    title: 'Payments / Ledger',
    subtitle: 'Stripe · Idempotent',
    shortLabel: 'Payments',
    category: 'backend',
    icon: 'external',
    tone: 'amber',
    description: 'Double-entry ledger, checkout & refunds',
    keywords: ['stripe', 'razorpay', 'paypal', 'ledger', 'idempotency', 'billing', 'checkout'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'notify-service',
    title: 'Email / SMS Svc',
    subtitle: 'SES · Resend · Twilio',
    shortLabel: 'Email / SMS',
    category: 'backend',
    icon: 'bell',
    tone: 'orange',
    description: 'Transactional email, SMS & notification hub',
    keywords: ['email', 'ses', 'resend', 'sendgrid', 'twilio', 'sms', 'whatsapp', 'notification'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'media-service',
    title: 'Media / Transcode',
    subtitle: 'Presigned · FFmpeg',
    shortLabel: 'Media Svc',
    category: 'backend',
    icon: 'vision',
    tone: 'fuchsia',
    description: 'Uploads, image resize & video transcoding',
    keywords: ['ffmpeg', 'hls', 'transcode', 'thumbnail', 'sharp', 'presigned', 'upload', 'media'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'sse-stream',
    title: 'SSE Stream',
    subtitle: 'Server-Sent Events',
    shortLabel: 'SSE Stream',
    category: 'backend',
    icon: 'realtime',
    tone: 'cyan',
    description: 'One-way live HTTP streaming & tokens',
    keywords: ['sse', 'server sent events', 'stream', 'chunked', 'http', 'live'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'trpc-rpc',
    title: 'tRPC / Typed RPC',
    subtitle: 'End-to-End Types',
    shortLabel: 'tRPC / RPC',
    category: 'backend',
    icon: 'api',
    tone: 'blue',
    description: 'Type-safe RPC between client & server',
    keywords: ['trpc', 'rpc', 'json-rpc', 'typescript', 'orpc', 'connect'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'circuit-breaker',
    title: 'Circuit Breaker',
    subtitle: 'Retry · Bulkhead',
    shortLabel: 'Circuit Break',
    category: 'backend',
    icon: 'sync',
    tone: 'teal',
    description: 'Resilience, timeouts & fault isolation',
    keywords: ['circuit breaker', 'bulkhead', 'retry', 'backoff', 'jitter', 'resilience', 'timeout'],
    kind: 'card',
    width: 196,
    height: 62,
    strokeStyle: 'dashed'
  },

  // AI / ML
  {
    id: 'llm-model',
    title: 'LLM Model',
    subtitle: 'Gemini · GPT · Claude',
    shortLabel: 'LLM Model',
    category: 'ai',
    icon: 'ai',
    tone: 'fuchsia',
    description: 'Foundation language model API',
    keywords: ['llm', 'ai', 'gemini', 'gpt', 'openai', 'claude', 'anthropic', 'llama', 'ollama'],
    kind: 'card',
    width: 198,
    height: 62
  },
  {
    id: 'ai-agent',
    title: 'AI Agent',
    subtitle: 'Planner · Loop',
    shortLabel: 'AI Agent',
    category: 'ai',
    icon: 'agent',
    tone: 'violet',
    description: 'Autonomous tool-calling agent',
    keywords: ['agent', 'langgraph', 'langchain', 'crewai', 'autogen', 'orchestrator'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'rag-pipeline',
    title: 'RAG Pipeline',
    subtitle: 'Retrieve · Rerank',
    shortLabel: 'RAG Pipeline',
    category: 'ai',
    icon: 'rag',
    tone: 'indigo',
    description: 'Grounded context retrieval flow',
    keywords: ['rag', 'retrieval', 'rerank', 'grounding', 'context', 'chunk'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'embeddings',
    title: 'Embeddings',
    subtitle: 'Chunk · Encoder',
    shortLabel: 'Embeddings',
    category: 'ai',
    icon: 'embed',
    tone: 'cyan',
    description: 'Converts text/media to vectors',
    keywords: ['embeddings', 'vectorize', 'chunking', 'tokenizer', 'encoder'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'vector-db',
    title: 'Vector DB',
    subtitle: 'pgvector · Pinecone',
    shortLabel: 'Vector DB',
    category: 'ai',
    icon: 'vector',
    tone: 'emerald',
    description: 'Approximate nearest-neighbor store',
    keywords: ['pgvector', 'pinecone', 'qdrant', 'weaviate', 'chroma', 'milvus', 'hnsw'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'model-router',
    title: 'AI Gateway',
    subtitle: 'Router · Fallback',
    shortLabel: 'AI Gateway',
    category: 'ai',
    icon: 'lb',
    tone: 'violet',
    description: 'Model routing, quota & failover',
    keywords: ['litellm', 'openrouter', 'fallback', 'token', 'rate limit', 'cache'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'guardrails',
    title: 'Guardrails / Eval',
    subtitle: 'Safety · Scoring',
    shortLabel: 'Guardrails',
    category: 'ai',
    icon: 'waf',
    tone: 'rose',
    description: 'Moderation, PII filter & evals',
    keywords: ['eval', 'guardrails', 'safety', 'pii', 'moderation', 'hallucination'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'gpu-inference',
    title: 'GPU Inference',
    subtitle: 'vLLM · Triton',
    shortLabel: 'GPU Server',
    category: 'ai',
    icon: 'gpu',
    tone: 'amber',
    description: 'Self-hosted model serving cluster',
    keywords: ['gpu', 'vllm', 'triton', 'tgi', 'cuda', 'tensorrt', 'ollama', 'inference'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'ml-pipeline',
    title: 'ML Pipeline',
    subtitle: 'Train · Fine-tune',
    shortLabel: 'ML Pipeline',
    category: 'ai',
    icon: 'worker',
    tone: 'orange',
    description: 'Training, fine-tuning & registry',
    keywords: ['pytorch', 'tensorflow', 'lora', 'fine-tune', 'mlops', 'mlflow', 'ray'],
    kind: 'card',
    width: 192,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'mcp-tools',
    title: 'MCP / Tools',
    subtitle: 'Function Calling',
    shortLabel: 'MCP / Tools',
    category: 'ai',
    icon: 'tools',
    tone: 'teal',
    description: 'External tool & context server',
    keywords: ['mcp', 'tools', 'function calling', 'plugin', 'connector', 'api'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'prompt-mgr',
    title: 'Prompt Mgmt',
    subtitle: 'System · Templates',
    shortLabel: 'Prompts',
    category: 'ai',
    icon: 'prompt',
    tone: 'violet',
    description: 'Versioned prompts & context assembly',
    keywords: ['prompt', 'system prompt', 'template', 'context window', 'promptfoo', 'hub'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'agent-memory',
    title: 'Agent Memory',
    subtitle: 'Short · Long-Term',
    shortLabel: 'AI Memory',
    category: 'ai',
    icon: 'memory',
    tone: 'indigo',
    description: 'Session, episodic & semantic memory',
    keywords: ['memory', 'mem0', 'zep', 'history', 'state', 'context', 'chat history'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'doc-ingest',
    title: 'Doc Ingestion',
    subtitle: 'Parse · OCR · Chunk',
    shortLabel: 'Doc Ingest',
    category: 'ai',
    icon: 'docling',
    tone: 'blue',
    description: 'PDF/HTML parsing, OCR & chunking',
    keywords: ['pdf', 'ocr', 'chunk', 'unstructured', 'docling', 'etl', 'split', 'ingest'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'reranker',
    title: 'Reranker',
    subtitle: 'Cross-Encoder',
    shortLabel: 'Reranker',
    category: 'ai',
    icon: 'rag',
    tone: 'amber',
    description: 'Re-scores retrieved chunks by relevance',
    keywords: ['rerank', 'cohere', 'bge', 'cross encoder', 'hybrid search', 'bm25'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'knowledge-graph',
    title: 'Knowledge Graph',
    subtitle: 'Neo4j · GraphRAG',
    shortLabel: 'GraphRAG',
    category: 'ai',
    icon: 'graph',
    tone: 'emerald',
    description: 'Entity & relationship graph store',
    keywords: ['neo4j', 'graph', 'graphrag', 'ontology', 'entities', 'triples'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'semantic-cache',
    title: 'Semantic Cache',
    subtitle: 'Prompt · Similarity',
    shortLabel: 'AI Cache',
    category: 'ai',
    icon: 'cache',
    tone: 'rose',
    description: 'Caches similar LLM queries to cut cost',
    keywords: ['semantic cache', 'gptcache', 'redis', 'kv cache', 'token cost', 'latency'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'llm-tracing',
    title: 'LLM Eval & Trace',
    subtitle: 'Langfuse · Cost',
    shortLabel: 'LLM Tracing',
    category: 'ai',
    icon: 'metrics',
    tone: 'fuchsia',
    description: 'Traces, token usage, latency & evals',
    keywords: ['langfuse', 'langsmith', 'phoenix', 'eval', 'traces', 'tokens', 'latency', 'llmops'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'feature-store',
    title: 'Feature Store',
    subtitle: 'Feast · Online/Off',
    shortLabel: 'Feature Store',
    category: 'ai',
    icon: 'warehouse',
    tone: 'cyan',
    description: 'ML feature computation & serving',
    keywords: ['feast', 'tecton', 'feature store', 'ml', 'online', 'offline', 'batch'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'model-registry',
    title: 'Model Registry',
    subtitle: 'MLflow · Weights',
    shortLabel: 'Model Reg.',
    category: 'ai',
    icon: 'registry',
    tone: 'orange',
    description: 'Versioned checkpoints, LoRA & artifacts',
    keywords: ['mlflow', 'huggingface', 'weights', 'lora', 'checkpoint', 'registry', 'wandb'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'speech-ai',
    title: 'Speech / Audio',
    subtitle: 'STT · TTS · Whisper',
    shortLabel: 'Speech / AI',
    category: 'ai',
    icon: 'audio',
    tone: 'cyan',
    description: 'Voice transcription & synthesis',
    keywords: ['whisper', 'stt', 'tts', 'voice', 'audio', 'deepgram', 'elevenlabs', 'realtime'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'vision-vlm',
    title: 'Vision / VLM',
    subtitle: 'Image · Video AI',
    shortLabel: 'Vision / VLM',
    category: 'ai',
    icon: 'vision',
    tone: 'blue',
    description: 'Multimodal image & video analysis',
    keywords: ['vision', 'vlm', 'ocr', 'yolo', 'clip', 'image', 'video', 'multimodal', 'diffusion'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'human-review',
    title: 'Human Review',
    subtitle: 'HITL · Feedback',
    shortLabel: 'HITL / Review',
    category: 'ai',
    icon: 'hitl',
    tone: 'slate',
    description: 'Approval gate, labeling & RLHF loop',
    keywords: ['hitl', 'human in the loop', 'rlhf', 'feedback', 'annotation', 'approval'],
    kind: 'card',
    width: 192,
    height: 62,
    strokeStyle: 'dashed'
  },

  // Data & Storage
  {
    id: 'sql-db',
    title: 'SQL Database',
    subtitle: 'Postgres · MySQL',
    shortLabel: 'SQL DB',
    category: 'data',
    icon: 'sql',
    tone: 'emerald',
    description: 'Relational ACID database',
    keywords: ['postgres', 'postgresql', 'mysql', 'rds', 'sql', 'supabase', 'neon', 'acid'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'nosql-db',
    title: 'NoSQL DB',
    subtitle: 'Mongo · DynamoDB',
    shortLabel: 'NoSQL DB',
    category: 'data',
    icon: 'nosql',
    tone: 'emerald',
    description: 'Document / wide-column / KV store',
    keywords: ['mongo', 'mongodb', 'dynamodb', 'cassandra', 'firestore', 'redisjson', 'nosql'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'cache',
    title: 'Redis Cache',
    subtitle: 'In-Memory · TTL',
    shortLabel: 'Redis Cache',
    category: 'data',
    icon: 'cache',
    tone: 'rose',
    description: 'Low-latency in-memory cache',
    keywords: ['redis', 'memcached', 'valkey', 'upstash', 'ttl', 'hot data', 'cache'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'object-storage',
    title: 'Object Storage',
    subtitle: 'S3 · R2 · Blob',
    shortLabel: 'Object Store',
    category: 'data',
    icon: 'storage',
    tone: 'emerald',
    description: 'Media, files & backups',
    keywords: ['s3', 'r2', 'gcs', 'blob', 'minio', 'files', 'media', 'bucket'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'search-index',
    title: 'Search Index',
    subtitle: 'OpenSearch · ES',
    shortLabel: 'Search Index',
    category: 'data',
    icon: 'search',
    tone: 'amber',
    description: 'Full-text & faceted search',
    keywords: ['elasticsearch', 'opensearch', 'meilisearch', 'algolia', 'typesense', 'index'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'timeseries-db',
    title: 'Time-Series DB',
    subtitle: 'Timescale · Influx',
    shortLabel: 'Time-Series',
    category: 'data',
    icon: 'timeseries',
    tone: 'cyan',
    description: 'Metrics, IoT & telemetry store',
    keywords: ['timescaledb', 'influxdb', 'clickhouse', 'prometheus', 'iot', 'telemetry'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'data-warehouse',
    title: 'Data Warehouse',
    subtitle: 'BigQuery · Snow',
    shortLabel: 'Warehouse',
    category: 'data',
    icon: 'warehouse',
    tone: 'indigo',
    description: 'OLAP analytics & BI storage',
    keywords: ['bigquery', 'snowflake', 'redshift', 'duckdb', 'clickhouse', 'olap', 'dbt'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'read-replica',
    title: 'Read Replica',
    subtitle: 'RO Scale · Failover',
    shortLabel: 'Read Replica',
    category: 'data',
    icon: 'sql',
    tone: 'teal',
    description: 'Read-scaling database follower',
    keywords: ['replica', 'standby', 'failover', 'read scaling', 'sharding', 'sql'],
    kind: 'card',
    width: 192,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'graph-db',
    title: 'Graph DB',
    subtitle: 'Neo4j · Neptune',
    shortLabel: 'Graph DB',
    category: 'data',
    icon: 'graph',
    tone: 'violet',
    description: 'Relationships, fraud & recommendation graphs',
    keywords: ['neo4j', 'neptune', 'arangodb', 'cypher', 'graph', 'social graph', 'fraud'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'data-lake',
    title: 'Data Lakehouse',
    subtitle: 'Iceberg · Delta · S3',
    shortLabel: 'Data Lake',
    category: 'data',
    icon: 'storage',
    tone: 'cyan',
    description: 'Parquet raw & curated lakehouse storage',
    keywords: ['iceberg', 'delta lake', 'hudi', 'parquet', 'databricks', 'lakehouse', 's3'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'olap-db',
    title: 'Columnar OLAP',
    subtitle: 'ClickHouse · Druid',
    shortLabel: 'OLAP / Click',
    category: 'data',
    icon: 'warehouse',
    tone: 'blue',
    description: 'Sub-second analytical aggregations',
    keywords: ['clickhouse', 'druid', 'pinot', 'starrocks', 'olap', 'columnar', 'analytics'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'etl-pipeline',
    title: 'ETL / ELT Pipe',
    subtitle: 'dbt · Airflow · Airbyte',
    shortLabel: 'ETL / dbt',
    category: 'data',
    icon: 'cicd',
    tone: 'orange',
    description: 'Batch data ingestion & SQL transformations',
    keywords: ['etl', 'elt', 'dbt', 'airflow', 'dagster', 'airbyte', 'fivetran', 'batch'],
    kind: 'card',
    width: 198,
    height: 62
  },
  {
    id: 'stream-proc',
    title: 'Stream Engine',
    subtitle: 'Flink · Spark Stream',
    shortLabel: 'Flink / Spark',
    category: 'data',
    icon: 'sync',
    tone: 'fuchsia',
    description: 'Real-time event windowing & joins',
    keywords: ['flink', 'spark', 'kafka streams', 'beam', 'streaming', 'aggregation'],
    kind: 'card',
    width: 196,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'db-pooler',
    title: 'Conn. Pooler',
    subtitle: 'PgBouncer · Proxy',
    shortLabel: 'Conn. Pooler',
    category: 'data',
    icon: 'proxy',
    tone: 'slate',
    description: 'Connection multiplexing & read/write split',
    keywords: ['pgbouncer', 'proxysql', 'rds proxy', 'supabase pooler', 'connections'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'db-shard',
    title: 'Shard / Partition',
    subtitle: 'Consistent Hash',
    shortLabel: 'DB Shard',
    category: 'data',
    icon: 'k8s',
    tone: 'emerald',
    description: 'Horizontal data sharding across nodes',
    keywords: ['shard', 'partition', 'vitess', 'citus', 'consistent hash', 'horizontal'],
    kind: 'card',
    width: 196,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'kv-config',
    title: 'KV / Config',
    subtitle: 'etcd · Consul · ZK',
    shortLabel: 'etcd / KV',
    category: 'data',
    icon: 'registry',
    tone: 'indigo',
    description: 'Distributed locks, config & leader election',
    keywords: ['etcd', 'consul', 'zookeeper', 'raft', 'paxos', 'config', 'locks', 'kv'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'db-backup',
    title: 'Backup / DR',
    subtitle: 'Snapshots · PITR',
    shortLabel: 'Backup / DR',
    category: 'data',
    icon: 'vault',
    tone: 'amber',
    description: 'Point-in-time recovery & cold archive',
    keywords: ['backup', 'pitr', 'snapshot', 'glacier', 'disaster recovery', 'archive', 'wal'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'bi-dashboard',
    title: 'BI / Reporting',
    subtitle: 'Looker · Metabase',
    shortLabel: 'BI / Charts',
    category: 'data',
    icon: 'metrics',
    tone: 'rose',
    description: 'Dashboards, SQL reporting & metrics',
    keywords: ['bi', 'metabase', 'looker', 'superset', 'tableau', 'powerbi', 'dashboard'],
    kind: 'card',
    width: 196,
    height: 62
  },

  // Messaging & Streaming
  {
    id: 'queue',
    title: 'Message Queue',
    subtitle: 'SQS · RabbitMQ',
    shortLabel: 'Queue',
    category: 'messaging',
    icon: 'queue',
    tone: 'orange',
    description: 'Point-to-point async buffer',
    keywords: ['sqs', 'rabbitmq', 'activemq', 'nats', 'queue', 'async'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'event-bus',
    title: 'Event Bus',
    subtitle: 'Kafka · Redpanda',
    shortLabel: 'Event Bus',
    category: 'messaging',
    icon: 'bus',
    tone: 'orange',
    description: 'Partitioned event stream log',
    keywords: ['kafka', 'redpanda', 'kinesis', 'eventbridge', 'stream', 'topic'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'pubsub',
    title: 'Pub / Sub',
    subtitle: 'SNS · Fan-out',
    shortLabel: 'Pub / Sub',
    category: 'messaging',
    icon: 'pubsub',
    tone: 'amber',
    description: 'Broadcast event fan-out',
    keywords: ['sns', 'pubsub', 'google pubsub', 'fanout', 'broadcast'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'dlq',
    title: 'Dead Letter Q',
    subtitle: 'Retries · Errors',
    shortLabel: 'DLQ',
    category: 'messaging',
    icon: 'dlq',
    tone: 'rose',
    description: 'Failed message quarantine',
    keywords: ['dlq', 'retry', 'poison', 'error', 'backoff'],
    kind: 'card',
    width: 192,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'webhook',
    title: 'Webhook',
    subtitle: 'HTTP Callback',
    shortLabel: 'Webhook',
    category: 'messaging',
    icon: 'webhook',
    tone: 'violet',
    description: 'Signed outbound HTTP event',
    keywords: ['webhook', 'callback', 'svix', 'stripe', 'hmac', 'event'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'cdc-stream',
    title: 'CDC Stream',
    subtitle: 'Debezium · WAL',
    shortLabel: 'CDC Stream',
    category: 'messaging',
    icon: 'cdc',
    tone: 'teal',
    description: 'Database change-data capture',
    keywords: ['cdc', 'debezium', 'wal', 'replication', 'etl', 'sync'],
    kind: 'card',
    width: 192,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'priority-queue',
    title: 'Priority / Delay Q',
    subtitle: 'Urgent · Scheduled',
    shortLabel: 'Priority / Delay',
    category: 'messaging',
    icon: 'queue',
    tone: 'amber',
    description: 'Priority lanes & delayed message delivery',
    keywords: ['priority queue', 'delay queue', 'visibility timeout', 'fifo', 'sqs', 'bullmq'],
    kind: 'card',
    width: 198,
    height: 62
  },
  {
    id: 'schema-registry',
    title: 'Schema Registry',
    subtitle: 'Avro · Protobuf',
    shortLabel: 'Schema Reg.',
    category: 'messaging',
    icon: 'docling',
    tone: 'indigo',
    description: 'Event contract versioning & compatibility',
    keywords: ['avro', 'protobuf', 'json schema', 'confluent', 'schema registry', 'contract'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'outbox-pattern',
    title: 'Outbox Relay',
    subtitle: 'Tx Outbox · Inbox',
    shortLabel: 'Outbox Pattern',
    category: 'messaging',
    icon: 'sql',
    tone: 'emerald',
    description: 'Atomic DB write + reliable event publish',
    keywords: ['outbox', 'inbox', 'transactional', 'saga', 'at least once', 'relay'],
    kind: 'card',
    width: 196,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'consumer-group',
    title: 'Consumer Group',
    subtitle: 'Partitions · Offset',
    shortLabel: 'Consumers',
    category: 'messaging',
    icon: 'k8s',
    tone: 'blue',
    description: 'Horizontal consumers & offset lag tracking',
    keywords: ['consumer', 'partition', 'offset', 'rebalance', 'lag', 'kafka', 'worker'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'mqtt-broker',
    title: 'MQTT / IoT Broker',
    subtitle: 'EMQX · QoS 0/1/2',
    shortLabel: 'MQTT / IoT',
    category: 'messaging',
    icon: 'pubsub',
    tone: 'cyan',
    description: 'Lightweight device & IoT pub/sub broker',
    keywords: ['mqtt', 'emqx', 'mosquitto', 'iot', 'qos', 'edge', 'telemetry'],
    kind: 'card',
    width: 198,
    height: 62
  },
  {
    id: 'event-store',
    title: 'Event Store',
    subtitle: 'CQRS · Replay Log',
    shortLabel: 'Event Store',
    category: 'messaging',
    icon: 'registry',
    tone: 'violet',
    description: 'Append-only immutable log for replay',
    keywords: ['event sourcing', 'cqrs', 'append only', 'replay', 'immutable', 'eventstoredb'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'dedup-store',
    title: 'Dedup / Idemp.',
    subtitle: 'Dedup Key · TTL',
    shortLabel: 'Dedup / Key',
    category: 'messaging',
    icon: 'auth',
    tone: 'slate',
    description: 'Prevents duplicate consumer side effects',
    keywords: ['idempotency', 'dedup', 'exactly once', 'redis', 'message id', 'ttl'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'retry-topic',
    title: 'Retry / Backoff',
    subtitle: 'Exp. Retry Topic',
    shortLabel: 'Retry Topic',
    category: 'messaging',
    icon: 'sync',
    tone: 'rose',
    description: 'Exponential backoff retry pipeline before DLQ',
    keywords: ['retry', 'backoff', 'jitter', 'poison', 'dlq', 'backpressure'],
    kind: 'card',
    width: 196,
    height: 62,
    strokeStyle: 'dashed'
  },

  // Cloud, Security & Ops
  {
    id: 'k8s',
    title: 'K8s / Pod',
    subtitle: 'Cluster · Helm',
    shortLabel: 'K8s / Pod',
    category: 'ops',
    icon: 'k8s',
    tone: 'indigo',
    description: 'Kubernetes orchestration',
    keywords: ['kubernetes', 'k8s', 'eks', 'gke', 'helm', 'pod', 'container'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'docker',
    title: 'Docker / Image',
    subtitle: 'Container · ECR',
    shortLabel: 'Docker',
    category: 'ops',
    icon: 'docker',
    tone: 'blue',
    description: 'Container build & registry',
    keywords: ['docker', 'container', 'ecr', 'ghcr', 'oci', 'image'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cicd',
    title: 'CI / CD',
    subtitle: 'GitHub Actions',
    shortLabel: 'CI / CD',
    category: 'ops',
    icon: 'cicd',
    tone: 'emerald',
    description: 'Build, test & deploy pipeline',
    keywords: ['cicd', 'github actions', 'gitlab', 'jenkins', 'argocd', 'deploy', 'terraform'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'auth',
    title: 'Auth / IAM',
    subtitle: 'OAuth · JWT · SSO',
    shortLabel: 'Auth / IAM',
    category: 'ops',
    icon: 'auth',
    tone: 'violet',
    description: 'Identity, RBAC & sessions',
    keywords: ['oauth', 'oidc', 'jwt', 'sso', 'iam', 'auth0', 'clerk', 'keycloak'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'waf',
    title: 'WAF / Firewall',
    subtitle: 'DDoS · Edge TLS',
    shortLabel: 'WAF',
    category: 'ops',
    icon: 'waf',
    tone: 'rose',
    description: 'Edge firewall & DDoS shield',
    keywords: ['firewall', 'waf', 'ddos', 'tls', 'ssl', 'security', 'cloudflare'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'secrets-vault',
    title: 'Secrets Vault',
    subtitle: 'KMS · Env Keys',
    shortLabel: 'Vault / KMS',
    category: 'ops',
    icon: 'vault',
    tone: 'amber',
    description: 'API keys, certs & encryption',
    keywords: ['vault', 'kms', 'secrets', 'doppler', 'env', 'encryption', 'certificates'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'dns',
    title: 'DNS / Routing',
    subtitle: 'Route53 · Anycast',
    shortLabel: 'DNS',
    category: 'ops',
    icon: 'dns',
    tone: 'cyan',
    description: 'Domain resolution & failover',
    keywords: ['dns', 'route53', 'cloudflare', 'anycast', 'cname', 'geo'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'monitoring',
    title: 'Observability',
    subtitle: 'OTel · Grafana',
    shortLabel: 'Monitoring',
    category: 'ops',
    icon: 'metrics',
    tone: 'violet',
    description: 'Traces, logs, metrics & alerts',
    keywords: ['opentelemetry', 'otel', 'grafana', 'prometheus', 'datadog', 'sentry', 'logs'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'external-api',
    title: 'External API',
    subtitle: 'Stripe · Twilio',
    shortLabel: 'External API',
    category: 'ops',
    icon: 'external',
    tone: 'slate',
    description: '3rd-party SaaS / vendor API',
    keywords: ['stripe', 'twilio', 'sendgrid', 'resend', 'maps', 'partner', 'saas', 'payment'],
    kind: 'card',
    width: 192,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'feature-flags',
    title: 'Feature Flags',
    subtitle: 'Rollout · A/B',
    shortLabel: 'Flags / A-B',
    category: 'ops',
    icon: 'flag',
    tone: 'orange',
    description: 'Gradual rollouts & experiments',
    keywords: ['feature flag', 'launchdarkly', 'posthog', 'canary', 'ab test', 'rollout'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'iac-terraform',
    title: 'IaC / Terraform',
    subtitle: 'Pulumi · Ansible',
    shortLabel: 'Terraform',
    category: 'ops',
    icon: 'docling',
    tone: 'violet',
    description: 'Declarative cloud provisioning & state',
    keywords: ['terraform', 'opentofu', 'pulumi', 'cdk', 'cloudformation', 'ansible', 'iac'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'gitops-argo',
    title: 'GitOps Sync',
    subtitle: 'ArgoCD · Flux',
    shortLabel: 'GitOps / Argo',
    category: 'ops',
    icon: 'cicd',
    tone: 'teal',
    description: 'Continuous reconciliation & safe rollbacks',
    keywords: ['argocd', 'flux', 'gitops', 'helm', 'kustomize', 'rollback'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'log-pipeline',
    title: 'Log Pipeline',
    subtitle: 'Loki · ELK · Vector',
    shortLabel: 'Logs / ELK',
    category: 'ops',
    icon: 'storage',
    tone: 'amber',
    description: 'Structured log shipping & retention',
    keywords: ['loki', 'elk', 'fluentd', 'fluentbit', 'vector', 'kibana', 'splunk', 'logs'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'apm-tracing',
    title: 'Tracing / APM',
    subtitle: 'Jaeger · Datadog',
    shortLabel: 'Tracing / APM',
    category: 'ops',
    icon: 'metrics',
    tone: 'indigo',
    description: 'Distributed traces, spans & bottleneck view',
    keywords: ['jaeger', 'tempo', 'zipkin', 'datadog', 'new relic', 'apm', 'trace', 'otel'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'alerting-oncall',
    title: 'Alerting / OnCall',
    subtitle: 'PagerDuty · Slack',
    shortLabel: 'Alerting',
    category: 'ops',
    icon: 'bell',
    tone: 'rose',
    description: 'SLO burn alerts, paging & escalation',
    keywords: ['pagerduty', 'opsgenie', 'alertmanager', 'slack', 'slo', 'oncall', 'incident'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'nat-sg',
    title: 'NAT / Security Grp',
    subtitle: 'Subnets · ACL · Peering',
    shortLabel: 'NAT / ACL',
    category: 'ops',
    icon: 'waf',
    tone: 'slate',
    description: 'Private egress, subnet ACLs & VPC peering',
    keywords: ['nat', 'security group', 'nacl', 'subnet', 'vpc peering', 'transit gateway'],
    kind: 'card',
    width: 198,
    height: 62
  },
  {
    id: 'vpn-bastion',
    title: 'VPN / Bastion',
    subtitle: 'WireGuard · Zero-Trust',
    shortLabel: 'VPN / Bastion',
    category: 'ops',
    icon: 'auth',
    tone: 'blue',
    description: 'Secure admin access & private mesh tunnel',
    keywords: ['vpn', 'wireguard', 'tailscale', 'bastion', 'ssh', 'zero trust', 'cloudflare tunnel'],
    kind: 'card',
    width: 198,
    height: 62,
    strokeStyle: 'dashed'
  },
  {
    id: 'auto-scaler',
    title: 'Auto-Scaler',
    subtitle: 'HPA · Karpenter',
    shortLabel: 'Auto-Scaler',
    category: 'ops',
    icon: 'sync',
    tone: 'emerald',
    description: 'Elastic pod & node scaling by load',
    keywords: ['hpa', 'vpa', 'keda', 'karpenter', 'asg', 'autoscaling', 'scale'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cert-manager',
    title: 'TLS / Cert Mgr',
    subtitle: "Let's Encrypt · mTLS",
    shortLabel: 'TLS / Certs',
    category: 'ops',
    icon: 'vault',
    tone: 'cyan',
    description: 'Automated SSL/TLS cert issuance & rotation',
    keywords: ['tls', 'ssl', 'cert-manager', 'lets encrypt', 'acm', 'pki', 'mtls', 'https'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'container-reg',
    title: 'Image Registry',
    subtitle: 'ECR · GHCR · Scan',
    shortLabel: 'Registry',
    category: 'ops',
    icon: 'docker',
    tone: 'blue',
    description: 'Artifact storage, vulnerability scan & signing',
    keywords: ['ecr', 'gcr', 'ghcr', 'harbor', 'docker hub', 'trivy', 'cosign', 'registry'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'siem-audit',
    title: 'SIEM / Audit Log',
    subtitle: 'SOC · Compliance',
    shortLabel: 'SIEM / Audit',
    category: 'ops',
    icon: 'registry',
    tone: 'fuchsia',
    description: 'Immutable security audit & compliance trails',
    keywords: ['siem', 'audit', 'soc2', 'cloudtrail', 'gdpr', 'compliance', 'security'],
    kind: 'card',
    width: 196,
    height: 62
  },

  // Layout & Annotations
  {
    id: 'vpc-group',
    title: 'PRIVATE NETWORK / VPC',
    subtitle: '',
    shortLabel: 'VPC Zone',
    category: 'layout',
    icon: 'zone',
    tone: 'slate',
    description: 'Dashed VPC / cloud region boundary',
    keywords: ['vpc', 'region', 'subnet', 'aws', 'gcp', 'azure', 'boundary', 'group'],
    kind: 'zone',
    width: 460,
    height: 270,
    strokeStyle: 'dashed'
  },
  {
    id: 'cluster-zone',
    title: 'SERVICE CLUSTER',
    subtitle: '',
    shortLabel: 'Cluster Zone',
    category: 'layout',
    icon: 'zone',
    tone: 'indigo',
    description: 'Tinted service group boundary',
    keywords: ['cluster', 'namespace', 'group', 'zone', 'services', 'boundary'],
    kind: 'zone',
    width: 380,
    height: 230,
    strokeStyle: 'dashed'
  },
  {
    id: 'decision',
    title: 'Cache\nHit?',
    subtitle: '',
    shortLabel: 'Decision',
    category: 'layout',
    icon: 'decision',
    tone: 'amber',
    description: 'Branch condition diamond',
    keywords: ['if', 'branch', 'check', 'hit', 'miss', 'condition', 'diamond'],
    kind: 'decision',
    width: 152,
    height: 108
  },
  {
    id: 'step-badge',
    title: '1',
    subtitle: '',
    shortLabel: 'Step Badge',
    category: 'layout',
    icon: 'step',
    tone: 'indigo',
    description: 'Auto-numbered flow marker',
    keywords: ['number', 'step', 'flow', 'sequence', 'marker'],
    kind: 'step',
    width: 34,
    height: 34
  },
  {
    id: 'note-card',
    title: 'DESIGN NOTE',
    subtitle: '• Latency SLA (p99):\n• Single point of failure:\n• Trade-off / mitigation:',
    shortLabel: 'Note Card',
    category: 'layout',
    icon: 'note',
    tone: 'amber',
    description: 'Clean callout / trade-off card',
    keywords: ['note', 'callout', 'tradeoff', 'assumption', 'comment'],
    kind: 'note',
    width: 248,
    height: 112
  },
  {
    id: 'api-spec-note',
    title: 'API CONTRACT',
    subtitle: 'POST /v1/resource\n• Auth: Bearer JWT\n• Resp: 201 Created',
    shortLabel: 'API Spec',
    category: 'layout',
    icon: 'api',
    tone: 'blue',
    description: 'Compact endpoint contract note',
    keywords: ['api', 'contract', 'endpoint', 'schema', 'payload', 'spec'],
    kind: 'note',
    width: 248,
    height: 112
  },
  {
    id: 'cloud-region',
    title: 'CLOUD REGION · MULTI-AZ',
    subtitle: '',
    shortLabel: 'Cloud Region',
    category: 'layout',
    icon: 'zone',
    tone: 'blue',
    description: 'Wide outer cloud region boundary',
    keywords: ['region', 'aws', 'gcp', 'azure', 'multi-az', 'cloud', 'zone'],
    kind: 'zone',
    width: 640,
    height: 360,
    strokeStyle: 'dashed'
  },
  {
    id: 'az-subnet',
    title: 'AVAILABILITY ZONE',
    subtitle: '',
    shortLabel: 'AZ / Subnet',
    category: 'layout',
    icon: 'zone',
    tone: 'cyan',
    description: 'Availability zone or private subnet box',
    keywords: ['az', 'subnet', 'private', 'public', 'zone', 'failover'],
    kind: 'zone',
    width: 340,
    height: 220,
    strokeStyle: 'dashed'
  },
  {
    id: 'edge-zone',
    title: 'PUBLIC / EDGE ZONE',
    subtitle: '',
    shortLabel: 'Edge Zone',
    category: 'layout',
    icon: 'zone',
    tone: 'orange',
    description: 'Boundary for DNS, CDN, WAF & ingress',
    keywords: ['edge', 'dmz', 'public', 'ingress', 'cdn', 'waf', 'zone'],
    kind: 'zone',
    width: 360,
    height: 220,
    strokeStyle: 'dashed'
  },
  {
    id: 'data-zone',
    title: 'DATA LAYER · PRIVATE',
    subtitle: '',
    shortLabel: 'Data Zone',
    category: 'layout',
    icon: 'zone',
    tone: 'emerald',
    description: 'Boundary for DBs, caches & storage',
    keywords: ['data', 'database', 'storage', 'private', 'tier', 'zone'],
    kind: 'zone',
    width: 380,
    height: 220,
    strokeStyle: 'dashed'
  },
  {
    id: 'client-zone',
    title: 'CLIENT LAYER',
    subtitle: '',
    shortLabel: 'Client Zone',
    category: 'layout',
    icon: 'zone',
    tone: 'violet',
    description: 'Boundary for web, mobile & external users',
    keywords: ['client', 'frontend', 'mobile', 'users', 'tier', 'zone'],
    kind: 'zone',
    width: 300,
    height: 220,
    strokeStyle: 'dashed'
  },
  {
    id: 'swimlane-row',
    title: 'LAYER / SWIMLANE',
    subtitle: '',
    shortLabel: 'Swimlane',
    category: 'layout',
    icon: 'zone',
    tone: 'slate',
    description: 'Wide horizontal layer container',
    keywords: ['swimlane', 'row', 'layer', 'tier', 'section', 'divider'],
    kind: 'zone',
    width: 720,
    height: 140,
    strokeStyle: 'dashed'
  },
  {
    id: 'section-header',
    title: 'ARCHITECTURE SECTION',
    subtitle: 'Scope, owner & high-level summary',
    shortLabel: 'Section Head',
    category: 'layout',
    icon: 'note',
    tone: 'indigo',
    description: 'Clean section title banner card',
    keywords: ['title', 'header', 'heading', 'section', 'banner', 'label'],
    kind: 'note',
    width: 300,
    height: 68
  },
  {
    id: 'capacity-card',
    title: 'CAPACITY & SLA',
    subtitle: '• DAU / MAU:\n• Peak QPS (R/W ratio):\n• Storage (5 yr) / p99:',
    shortLabel: 'Capacity Math',
    category: 'layout',
    icon: 'metrics',
    tone: 'cyan',
    description: 'Back-of-the-envelope scale & SLA card',
    keywords: ['capacity', 'scale', 'qps', 'dau', 'sla', 'latency', 'storage', 'math'],
    kind: 'note',
    width: 248,
    height: 112
  },
  {
    id: 'tradeoff-card',
    title: 'TRADE-OFFS & RISKS',
    subtitle: '• Pros / Why chosen:\n• Cons / Limitations:\n• SPOF & mitigation:',
    shortLabel: 'Trade-offs',
    category: 'layout',
    icon: 'waf',
    tone: 'rose',
    description: 'Architecture decisions, risks & mitigations',
    keywords: ['tradeoff', 'pros', 'cons', 'risk', 'spof', 'adr', 'rfc', 'decision'],
    kind: 'note',
    width: 248,
    height: 112
  },
  {
    id: 'legend-card',
    title: 'LEGEND',
    subtitle: '──  Sync call (HTTP / gRPC)\n- - -  Async / Replication\n[Dashed]  Optional / Worker',
    shortLabel: 'Legend',
    category: 'layout',
    icon: 'ui',
    tone: 'slate',
    description: 'Arrow & border style legend box',
    keywords: ['legend', 'key', 'arrow', 'sync', 'async', 'dashed', 'reference'],
    kind: 'note',
    width: 248,
    height: 112
  },

  // AWS
  {
    id: 'aws-ec2',
    title: 'AWS EC2',
    subtitle: 'Virtual Compute',
    shortLabel: 'EC2',
    category: 'aws',
    icon: 'server',
    tone: 'orange',
    description: 'Amazon Elastic Compute Cloud instances',
    keywords: ['aws', 'ec2', 'vm', 'compute', 'auto scaling', 'ami'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'aws-lambda',
    title: 'AWS Lambda',
    subtitle: 'Serverless Fn',
    shortLabel: 'Lambda',
    category: 'aws',
    icon: 'serverless',
    tone: 'orange',
    description: 'Event-driven serverless compute',
    keywords: ['aws', 'lambda', 'serverless', 'faas', 'function'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'aws-ecs',
    title: 'ECS / Fargate',
    subtitle: 'Containers',
    shortLabel: 'ECS / Fargate',
    category: 'aws',
    icon: 'docker',
    tone: 'orange',
    description: 'Managed Docker container orchestration',
    keywords: ['aws', 'ecs', 'fargate', 'docker', 'container'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-eks',
    title: 'AWS EKS',
    subtitle: 'Managed K8s',
    shortLabel: 'EKS',
    category: 'aws',
    icon: 'k8s',
    tone: 'orange',
    description: 'Amazon Elastic Kubernetes Service',
    keywords: ['aws', 'eks', 'kubernetes', 'k8s', 'cluster'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'aws-step-fn',
    title: 'Step Functions',
    subtitle: 'State Workflow',
    shortLabel: 'Step Fn',
    category: 'aws',
    icon: 'sync',
    tone: 'orange',
    description: 'Visual serverless workflow orchestration',
    keywords: ['aws', 'step functions', 'workflow', 'saga', 'state machine'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-s3',
    title: 'Amazon S3',
    subtitle: 'Object Storage',
    shortLabel: 'S3',
    category: 'aws',
    icon: 'storage',
    tone: 'emerald',
    description: 'Durable object storage buckets',
    keywords: ['aws', 's3', 'bucket', 'blob', 'files', 'glacier'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'aws-rds',
    title: 'RDS / Aurora',
    subtitle: 'Postgres · MySQL',
    shortLabel: 'RDS / Aurora',
    category: 'aws',
    icon: 'sql',
    tone: 'blue',
    description: 'Managed relational database service',
    keywords: ['aws', 'rds', 'aurora', 'postgres', 'mysql', 'sql'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-dynamodb',
    title: 'DynamoDB',
    subtitle: 'NoSQL · Serverless',
    shortLabel: 'DynamoDB',
    category: 'aws',
    icon: 'nosql',
    tone: 'blue',
    description: 'Single-digit ms managed NoSQL DB',
    keywords: ['aws', 'dynamodb', 'nosql', 'key value', 'dax'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-elasticache',
    title: 'ElastiCache',
    subtitle: 'Redis · Valkey',
    shortLabel: 'ElastiCache',
    category: 'aws',
    icon: 'cache',
    tone: 'rose',
    description: 'Managed in-memory cache cluster',
    keywords: ['aws', 'elasticache', 'redis', 'valkey', 'memcached', 'cache'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-ebs',
    title: 'EBS / EFS',
    subtitle: 'Block · File Vol',
    shortLabel: 'EBS / EFS',
    category: 'aws',
    icon: 'registry',
    tone: 'emerald',
    description: 'Attached block & shared NFS storage',
    keywords: ['aws', 'ebs', 'efs', 'volume', 'disk', 'nfs'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'aws-sqs',
    title: 'Amazon SQS',
    subtitle: 'FIFO · Standard Q',
    shortLabel: 'SQS',
    category: 'aws',
    icon: 'queue',
    tone: 'amber',
    description: 'Managed distributed message queue',
    keywords: ['aws', 'sqs', 'queue', 'fifo', 'dlq', 'async'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'aws-sns',
    title: 'Amazon SNS',
    subtitle: 'Pub / Sub Fan-out',
    shortLabel: 'SNS',
    category: 'aws',
    icon: 'pubsub',
    tone: 'amber',
    description: 'Managed pub/sub messaging & SMS',
    keywords: ['aws', 'sns', 'pubsub', 'fanout', 'topic'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'aws-eventbridge',
    title: 'EventBridge',
    subtitle: 'Event Router',
    shortLabel: 'EventBridge',
    category: 'aws',
    icon: 'bus',
    tone: 'fuchsia',
    description: 'Serverless event bus & rule routing',
    keywords: ['aws', 'eventbridge', 'event bus', 'rules', 'cron'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-kinesis',
    title: 'Kinesis / MSK',
    subtitle: 'Data Streaming',
    shortLabel: 'Kinesis / MSK',
    category: 'aws',
    icon: 'bus',
    tone: 'indigo',
    description: 'Real-time streaming & managed Kafka',
    keywords: ['aws', 'kinesis', 'msk', 'kafka', 'firehose', 'stream'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-cloudfront',
    title: 'CloudFront',
    subtitle: 'Global CDN · Edge',
    shortLabel: 'CloudFront',
    category: 'aws',
    icon: 'cdn',
    tone: 'violet',
    description: 'AWS content delivery & edge functions',
    keywords: ['aws', 'cloudfront', 'cdn', 'edge', 'static', 'oac'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-alb',
    title: 'ALB / NLB',
    subtitle: 'Load Balancing',
    shortLabel: 'ALB / NLB',
    category: 'aws',
    icon: 'lb',
    tone: 'violet',
    description: 'Elastic L7 / L4 load balancers',
    keywords: ['aws', 'alb', 'nlb', 'elb', 'load balancer', 'tls'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'aws-route53',
    title: 'Route 53',
    subtitle: 'DNS · Failover',
    shortLabel: 'Route 53',
    category: 'aws',
    icon: 'dns',
    tone: 'violet',
    description: 'Managed DNS & health-check routing',
    keywords: ['aws', 'route53', 'dns', 'domain', 'routing'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'aws-cognito',
    title: 'IAM / Cognito',
    subtitle: 'Auth · User Pools',
    shortLabel: 'Cognito / IAM',
    category: 'aws',
    icon: 'auth',
    tone: 'rose',
    description: 'AWS permissions & user authentication',
    keywords: ['aws', 'iam', 'cognito', 'oauth', 'oidc', 'auth', 'sso'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-cloudwatch',
    title: 'CloudWatch',
    subtitle: 'Logs · Metrics',
    shortLabel: 'CloudWatch',
    category: 'aws',
    icon: 'metrics',
    tone: 'fuchsia',
    description: 'AWS monitoring, alarms & X-Ray traces',
    keywords: ['aws', 'cloudwatch', 'xray', 'logs', 'metrics', 'alarms'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'aws-bedrock',
    title: 'AWS Bedrock',
    subtitle: 'SageMaker · AI',
    shortLabel: 'Bedrock / AI',
    category: 'aws',
    icon: 'ai',
    tone: 'teal',
    description: 'Managed foundation models & ML hosting',
    keywords: ['aws', 'bedrock', 'sagemaker', 'ai', 'llm', 'ml'],
    kind: 'card',
    width: 192,
    height: 62
  },

  // GCP
  {
    id: 'gcp-cloud-run',
    title: 'Cloud Run',
    subtitle: 'Serverless Ctnr',
    shortLabel: 'Cloud Run',
    category: 'gcp',
    icon: 'docker',
    tone: 'blue',
    description: 'Scale-to-zero container hosting',
    keywords: ['gcp', 'google cloud', 'cloud run', 'container', 'serverless'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'gcp-gke',
    title: 'GCP GKE',
    subtitle: 'Managed K8s',
    shortLabel: 'GKE',
    category: 'gcp',
    icon: 'k8s',
    tone: 'blue',
    description: 'Google Kubernetes Engine cluster',
    keywords: ['gcp', 'gke', 'kubernetes', 'k8s', 'autopilot'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'gcp-functions',
    title: 'Cloud Functions',
    subtitle: 'Event Compute',
    shortLabel: 'Cloud Fn',
    category: 'gcp',
    icon: 'serverless',
    tone: 'blue',
    description: 'Serverless functions on GCP',
    keywords: ['gcp', 'cloud functions', 'faas', 'serverless'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'gcp-gcs',
    title: 'Cloud Storage',
    subtitle: 'GCS Buckets',
    shortLabel: 'GCS',
    category: 'gcp',
    icon: 'storage',
    tone: 'emerald',
    description: 'Google Cloud object storage',
    keywords: ['gcp', 'gcs', 'cloud storage', 'bucket', 'blob'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'gcp-cloud-sql',
    title: 'Cloud SQL',
    subtitle: 'Postgres · MySQL',
    shortLabel: 'Cloud SQL',
    category: 'gcp',
    icon: 'sql',
    tone: 'blue',
    description: 'Managed relational DB on GCP',
    keywords: ['gcp', 'cloud sql', 'postgres', 'mysql', 'alloydb'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'gcp-firestore',
    title: 'Firestore',
    subtitle: 'NoSQL Realtime',
    shortLabel: 'Firestore',
    category: 'gcp',
    icon: 'nosql',
    tone: 'amber',
    description: 'Serverless document database',
    keywords: ['gcp', 'firestore', 'firebase', 'nosql', 'realtime'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'gcp-spanner',
    title: 'Cloud Spanner',
    subtitle: 'Global SQL DB',
    shortLabel: 'Spanner',
    category: 'gcp',
    icon: 'sql',
    tone: 'indigo',
    description: 'Globally consistent distributed SQL',
    keywords: ['gcp', 'spanner', 'distributed sql', 'global', 'acid'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'gcp-bigquery',
    title: 'BigQuery',
    subtitle: 'Data Warehouse',
    shortLabel: 'BigQuery',
    category: 'gcp',
    icon: 'warehouse',
    tone: 'cyan',
    description: 'Serverless petabyte-scale OLAP',
    keywords: ['gcp', 'bigquery', 'warehouse', 'olap', 'analytics', 'sql'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'gcp-pubsub',
    title: 'Cloud Pub/Sub',
    subtitle: 'Async Messaging',
    shortLabel: 'Pub/Sub',
    category: 'gcp',
    icon: 'pubsub',
    tone: 'orange',
    description: 'Global event ingestion & fan-out',
    keywords: ['gcp', 'pubsub', 'queue', 'stream', 'events'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'gcp-vertex',
    title: 'Vertex AI',
    subtitle: 'Gemini · MLOps',
    shortLabel: 'Vertex AI',
    category: 'gcp',
    icon: 'ai',
    tone: 'fuchsia',
    description: 'Managed Gemini models & ML platform',
    keywords: ['gcp', 'vertex', 'gemini', 'ai', 'ml', 'tpu'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'gcp-armor',
    title: 'Cloud Armor',
    subtitle: 'WAF · DDoS',
    shortLabel: 'Cloud Armor',
    category: 'gcp',
    icon: 'waf',
    tone: 'rose',
    description: 'Edge security & DDoS protection',
    keywords: ['gcp', 'cloud armor', 'waf', 'ddos', 'security'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'gcp-cdn',
    title: 'Cloud CDN',
    subtitle: 'Edge Caching',
    shortLabel: 'Cloud CDN',
    category: 'gcp',
    icon: 'cdn',
    tone: 'cyan',
    description: 'Global edge caching via Google network',
    keywords: ['gcp', 'cloud cdn', 'cdn', 'cache', 'edge'],
    kind: 'card',
    width: 188,
    height: 62
  },

  // Azure
  {
    id: 'az-app-service',
    title: 'App Service',
    subtitle: 'Managed Web API',
    shortLabel: 'App Service',
    category: 'azure',
    icon: 'server',
    tone: 'cyan',
    description: 'PaaS web app & API hosting on Azure',
    keywords: ['azure', 'app service', 'paas', 'dotnet', 'web'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'az-aks',
    title: 'Azure AKS',
    subtitle: 'Managed K8s',
    shortLabel: 'AKS',
    category: 'azure',
    icon: 'k8s',
    tone: 'cyan',
    description: 'Azure Kubernetes Service',
    keywords: ['azure', 'aks', 'kubernetes', 'k8s', 'cluster'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'az-functions',
    title: 'Azure Functions',
    subtitle: 'Serverless Fn',
    shortLabel: 'Azure Fn',
    category: 'azure',
    icon: 'serverless',
    tone: 'blue',
    description: 'Event-driven serverless functions',
    keywords: ['azure', 'functions', 'serverless', 'faas'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'az-cosmos',
    title: 'Cosmos DB',
    subtitle: 'Global NoSQL',
    shortLabel: 'Cosmos DB',
    category: 'azure',
    icon: 'nosql',
    tone: 'indigo',
    description: 'Multi-region distributed database',
    keywords: ['azure', 'cosmos', 'nosql', 'mongo', 'global'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'az-blob',
    title: 'Blob Storage',
    subtitle: 'Object Store',
    shortLabel: 'Blob Store',
    category: 'azure',
    icon: 'storage',
    tone: 'emerald',
    description: 'Azure scalable object & lake storage',
    keywords: ['azure', 'blob', 'adls', 'storage', 'files'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'az-service-bus',
    title: 'Service Bus',
    subtitle: 'Enterprise Queue',
    shortLabel: 'Service Bus',
    category: 'azure',
    icon: 'queue',
    tone: 'orange',
    description: 'Reliable queues, topics & DLQ',
    keywords: ['azure', 'service bus', 'queue', 'topics', 'dlq'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'az-event-hubs',
    title: 'Event Hubs',
    subtitle: 'Stream Ingest',
    shortLabel: 'Event Hubs',
    category: 'azure',
    icon: 'bus',
    tone: 'violet',
    description: 'High-throughput telemetry streaming',
    keywords: ['azure', 'event hubs', 'kafka', 'stream', 'events'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'az-front-door',
    title: 'Front Door',
    subtitle: 'CDN · WAF · LB',
    shortLabel: 'Front Door',
    category: 'azure',
    icon: 'cdn',
    tone: 'cyan',
    description: 'Global edge routing, CDN & WAF',
    keywords: ['azure', 'front door', 'cdn', 'waf', 'load balancer'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'az-entra',
    title: 'Entra / Vault',
    subtitle: 'IAM · Key Vault',
    shortLabel: 'Entra / Vault',
    category: 'azure',
    icon: 'auth',
    tone: 'rose',
    description: 'Azure AD / Entra ID & secrets vault',
    keywords: ['azure', 'entra', 'azure ad', 'key vault', 'iam', 'sso'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'az-openai',
    title: 'Azure OpenAI',
    subtitle: 'Managed LLMs',
    shortLabel: 'Azure OpenAI',
    category: 'azure',
    icon: 'ai',
    tone: 'fuchsia',
    description: 'Private enterprise OpenAI deployments',
    keywords: ['azure', 'openai', 'gpt', 'ai', 'llm', 'ai search'],
    kind: 'card',
    width: 192,
    height: 62
  },

  // Cloudflare (full suite) + Render + Modern PaaS Platforms
  {
    id: 'cf-dns',
    title: 'CF DNS / Proxy',
    subtitle: 'Anycast · Orange',
    shortLabel: 'CF DNS',
    category: 'platforms',
    icon: 'dns',
    tone: 'orange',
    description: 'Cloudflare authoritative DNS & reverse proxy',
    keywords: ['cloudflare', 'cf', 'dns', 'proxy', 'anycast', 'ssl'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cf-cdn',
    title: 'CF CDN / Cache',
    subtitle: 'Global Edge PoP',
    shortLabel: 'CF CDN',
    category: 'platforms',
    icon: 'cdn',
    tone: 'orange',
    description: 'Cloudflare global edge cache & tiered caching',
    keywords: ['cloudflare', 'cf', 'cdn', 'cache', 'edge', 'argo'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cf-waf',
    title: 'CF WAF / DDoS',
    subtitle: 'Bot · Rate Limit',
    shortLabel: 'CF WAF',
    category: 'platforms',
    icon: 'waf',
    tone: 'rose',
    description: 'Cloudflare WAF, Turnstile, DDoS & bot rules',
    keywords: ['cloudflare', 'cf', 'waf', 'ddos', 'turnstile', 'bot', 'firewall'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cf-zero-trust',
    title: 'CF Zero Trust',
    subtitle: 'Tunnel · Access',
    shortLabel: 'CF Tunnel',
    category: 'platforms',
    icon: 'auth',
    tone: 'orange',
    description: 'Cloudflare Tunnel (cloudflared) & Access SSO',
    keywords: ['cloudflare', 'zero trust', 'tunnel', 'cloudflared', 'access', 'warp'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cf-workers',
    title: 'CF Workers',
    subtitle: 'Edge JS / WASM',
    shortLabel: 'CF Workers',
    category: 'platforms',
    icon: 'serverless',
    tone: 'orange',
    description: 'Ultra-low-latency serverless compute at edge',
    keywords: ['cloudflare', 'workers', 'edge', 'serverless', 'hono', 'wasm'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cf-pages',
    title: 'CF Pages',
    subtitle: 'Static · SSR Edge',
    shortLabel: 'CF Pages',
    category: 'platforms',
    icon: 'web',
    tone: 'orange',
    description: 'Frontend & full-stack edge deploys',
    keywords: ['cloudflare', 'pages', 'hosting', 'ssr', 'static', 'deploy'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'cf-r2',
    title: 'Cloudflare R2',
    subtitle: 'S3 · Zero Egress',
    shortLabel: 'CF R2',
    category: 'platforms',
    icon: 'storage',
    tone: 'amber',
    description: 'S3-compatible object storage without egress fees',
    keywords: ['cloudflare', 'r2', 's3', 'storage', 'bucket', 'egress'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cf-d1',
    title: 'Cloudflare D1',
    subtitle: 'Edge SQLite DB',
    shortLabel: 'CF D1',
    category: 'platforms',
    icon: 'sql',
    tone: 'amber',
    description: 'Serverless distributed SQLite database',
    keywords: ['cloudflare', 'd1', 'sqlite', 'sql', 'edge', 'drizzle'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'cf-kv',
    title: 'Workers KV',
    subtitle: 'Global Edge KV',
    shortLabel: 'CF KV',
    category: 'platforms',
    icon: 'cache',
    tone: 'amber',
    description: 'Eventually consistent global key-value store',
    keywords: ['cloudflare', 'kv', 'key value', 'cache', 'edge'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'cf-durable-obj',
    title: 'Durable Objects',
    subtitle: 'Stateful Edge',
    shortLabel: 'CF Durable Obj',
    category: 'platforms',
    icon: 'state',
    tone: 'orange',
    description: 'Coordinated stateful actors & WebSockets',
    keywords: ['cloudflare', 'durable objects', 'actors', 'websocket', 'stateful'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'cf-queues',
    title: 'CF Queues',
    subtitle: 'Edge Async Bus',
    shortLabel: 'CF Queues',
    category: 'platforms',
    icon: 'queue',
    tone: 'amber',
    description: 'Guaranteed-delivery message queues at edge',
    keywords: ['cloudflare', 'queues', 'async', 'worker', 'buffer'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'cf-vectorize',
    title: 'CF Vectorize',
    subtitle: 'Edge Vector DB',
    shortLabel: 'CF Vectorize',
    category: 'platforms',
    icon: 'vector',
    tone: 'orange',
    description: 'Globally distributed vector index for RAG',
    keywords: ['cloudflare', 'vectorize', 'vector', 'rag', 'embeddings'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'cf-workers-ai',
    title: 'CF Workers AI',
    subtitle: 'Edge LLM Infer.',
    shortLabel: 'CF Workers AI',
    category: 'platforms',
    icon: 'ai',
    tone: 'fuchsia',
    description: 'GPU inference & AI Gateway at Cloudflare edge',
    keywords: ['cloudflare', 'workers ai', 'ai gateway', 'llm', 'inference'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'cf-hyperdrive',
    title: 'CF Hyperdrive',
    subtitle: 'Global DB Pooler',
    shortLabel: 'CF Hyperdrive',
    category: 'platforms',
    icon: 'proxy',
    tone: 'cyan',
    description: 'Accelerates Postgres queries from Workers',
    keywords: ['cloudflare', 'hyperdrive', 'postgres', 'pooler', 'cache'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'cf-stream',
    title: 'CF Stream / Img',
    subtitle: 'Video · Images',
    shortLabel: 'CF Stream',
    category: 'platforms',
    icon: 'vision',
    tone: 'orange',
    description: 'Managed HLS video streaming & image resize',
    keywords: ['cloudflare', 'stream', 'images', 'video', 'hls', 'resize'],
    kind: 'card',
    width: 196,
    height: 62
  },
  {
    id: 'render-paas',
    title: 'Render',
    subtitle: 'Web · Worker · DB',
    shortLabel: 'Render',
    category: 'platforms',
    icon: 'server',
    tone: 'teal',
    description: 'Render web services, workers, cron & Postgres',
    keywords: ['render', 'render.com', 'paas', 'docker', 'postgres', 'redis', 'cron', 'hosting'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'vercel-paas',
    title: 'Vercel',
    subtitle: 'Next.js · Edge',
    shortLabel: 'Vercel',
    category: 'platforms',
    icon: 'ssr',
    tone: 'slate',
    description: 'Frontend cloud, Serverless & Edge Functions',
    keywords: ['vercel', 'nextjs', 'edge', 'blob', 'kv', 'hosting'],
    kind: 'card',
    width: 184,
    height: 62
  },
  {
    id: 'netlify-paas',
    title: 'Netlify',
    subtitle: 'Sites · Edge Fn',
    shortLabel: 'Netlify',
    category: 'platforms',
    icon: 'web',
    tone: 'cyan',
    description: 'JAMstack hosting, forms & edge functions',
    keywords: ['netlify', 'jamstack', 'edge functions', 'hosting', 'cdn'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'supabase-paas',
    title: 'Supabase',
    subtitle: 'Postgres · Auth',
    shortLabel: 'Supabase',
    category: 'platforms',
    icon: 'sql',
    tone: 'emerald',
    description: 'Open-source Postgres, Auth, Storage & Realtime',
    keywords: ['supabase', 'postgres', 'auth', 'storage', 'realtime', 'edge functions'],
    kind: 'card',
    width: 192,
    height: 62
  },
  {
    id: 'firebase-paas',
    title: 'Firebase',
    subtitle: 'Auth · Firestore',
    shortLabel: 'Firebase',
    category: 'platforms',
    icon: 'nosql',
    tone: 'amber',
    description: 'Google BaaS: Auth, Firestore, FCM & Hosting',
    keywords: ['firebase', 'firestore', 'fcm', 'auth', 'hosting', 'google'],
    kind: 'card',
    width: 188,
    height: 62
  },
  {
    id: 'fly-railway',
    title: 'Fly.io / Railway',
    subtitle: 'Global Containers',
    shortLabel: 'Fly / Railway',
    category: 'platforms',
    icon: 'docker',
    tone: 'indigo',
    description: 'Fast container hosting across regions',
    keywords: ['fly.io', 'fly', 'railway', 'docker', 'paas', 'containers'],
    kind: 'card',
    width: 196,
    height: 62
  }
]

type ExtraBlockTuple = [
  id: string,
  title: string,
  subtitle: string,
  shortLabel: string,
  group: IconGroup,
  icon: SystemDesignIconKey,
  tone: ToneKey,
  description: string,
  keywords: string[],
  strokeStyle?: 'solid' | 'dashed' | 'dotted'
]

function expandBlocks(rows: ExtraBlockTuple[]): SystemDesignBlock[] {
  return rows.map(
    ([id, title, subtitle, shortLabel, group, icon, tone, description, keywords, strokeStyle]) => ({
      id,
      title,
      subtitle,
      shortLabel,
      category: 'icons',
      group,
      icon,
      tone,
      description,
      keywords: keywords.includes(group) ? keywords : [...keywords, group],
      kind: 'card',
      width: Math.max(188, Math.min(220, Math.round(Math.max(title.length * 8.2, subtitle.length * 6.4) + 72))),
      height: 62,
      ...(strokeStyle ? { strokeStyle } : {})
    })
  )
}

const EXTRA_SYSTEM_DESIGN_BLOCKS: ExtraBlockTuple[] = [
  // Coding & DevTools (36)
  ['lang-ts', 'TypeScript', 'Typed JS · Runtime', 'TypeScript', 'coding', 'code', 'blue', 'Statically typed JavaScript layer', ['ts', 'typescript', 'javascript', 'types', 'coding']],
  ['lang-js', 'JavaScript', 'ES2024 · Browser/Node', 'JavaScript', 'coding', 'brackets', 'amber', 'Dynamic scripting runtime for web & server', ['js', 'javascript', 'ecmascript', 'node', 'coding']],
  ['lang-python', 'Python', '3.x · FastAPI · ML', 'Python', 'coding', 'filecode', 'teal', 'General-purpose scripting, API & data language', ['python', 'py', 'django', 'fastapi', 'ml']],
  ['lang-rust', 'Rust', 'Safe · Zero-Cost', 'Rust', 'coding', 'circuit', 'orange', 'Memory-safe systems programming language', ['rust', 'cargo', 'systems', 'wasm', 'performance']],
  ['lang-go', 'Go', 'Goroutines · Cloud', 'Go / Golang', 'coding', 'binary', 'cyan', 'Fast compiled language for backend services', ['go', 'golang', 'goroutine', 'cloud', 'backend']],
  ['lang-java', 'Java / JVM', 'Spring · Enterprise', 'Java / JVM', 'coding', 'layers3', 'rose', 'JVM runtime and enterprise backend ecosystem', ['java', 'jvm', 'spring', 'kotlin', 'scala']],
  ['lang-csharp', 'C# / .NET', 'ASP.NET · Native', 'C# / .NET', 'coding', 'code', 'violet', 'Microsoft .NET runtime and C# services', ['csharp', 'dotnet', 'aspnet', 'windows', 'api']],
  ['lang-cpp', 'C / C++', 'Native · Embedded', 'C / C++', 'coding', 'ram', 'slate', 'Low-level systems and native library code', ['c', 'cpp', 'c++', 'native', 'embedded', 'cmake']],
  ['lang-php', 'PHP / Laravel', 'Web · CMS · API', 'PHP / Laravel', 'coding', 'filecode', 'indigo', 'Server-side web scripting and Laravel apps', ['php', 'laravel', 'symfony', 'wordpress', 'web']],
  ['lang-ruby', 'Ruby / Rails', 'MVC · Rapid Web', 'Ruby / Rails', 'coding', 'code', 'rose', 'Convention-over-configuration web framework', ['ruby', 'rails', 'ror', 'gem', 'web']],
  ['node-runtime', 'Node.js', 'V8 · Event Loop', 'Node.js', 'coding', 'terminal', 'emerald', 'Asynchronous server-side JavaScript runtime', ['node', 'nodejs', 'v8', 'npm', 'runtime']],
  ['bun-deno', 'Bun / Deno', 'Fast JS Runtime', 'Bun / Deno', 'coding', 'rocket', 'amber', 'Modern TypeScript-first JS runtimes', ['bun', 'deno', 'runtime', 'typescript', 'fast']],
  ['cli-tool', 'CLI Tool', 'Flags · Pipes · TTY', 'CLI Tool', 'coding', 'terminal', 'slate', 'Command-line interface binary or script', ['cli', 'shell', 'bash', 'zsh', 'terminal', 'command']],
  ['shell-script', 'Shell Script', 'Bash · PowerShell', 'Shell Script', 'coding', 'terminal', 'emerald', 'Automation scripts for POSIX or Windows shells', ['bash', 'sh', 'zsh', 'powershell', 'script', 'automation']],
  ['compiler', 'Compiler', 'Parse · Type · Emit', 'Compiler', 'coding', 'hammer', 'indigo', 'Transforms source code into bytecode or binary', ['compiler', 'tsc', 'llvm', 'gcc', 'rustc', 'transpiler']],
  ['ast-parser', 'AST / Parser', 'Lexer · Syntax Tree', 'AST / Parser', 'coding', 'func', 'violet', 'Parses source text into structured syntax trees', ['ast', 'parser', 'lexer', 'babel', 'swc', 'tree-sitter']],
  ['regex-engine', 'Regex Engine', 'Patterns · Match', 'Regex', 'coding', 'regex', 'fuchsia', 'Regular expression matching and extraction', ['regex', 'regexp', 'pattern', 'match', 'parse']],
  ['linter', 'Linter', 'ESLint · Ruff · Clippy', 'Linter', 'coding', 'filter', 'amber', 'Static code quality and style rule checker', ['lint', 'eslint', 'ruff', 'clippy', 'biome', 'static']],
  ['formatter', 'Formatter', 'Prettier · Black · Gofmt', 'Formatter', 'coding', 'sliders', 'cyan', 'Consistent automated source code formatting', ['prettier', 'black', 'gofmt', 'rustfmt', 'format']],
  ['type-checker', 'Type Checker', 'tsc · Mypy · Pyright', 'Type Checker', 'coding', 'checkcircle', 'blue', 'Static type verification before runtime', ['types', 'tsc', 'mypy', 'pyright', 'soundness']],
  ['debugger', 'Debugger', 'Breakpoints · Stack', 'Debugger', 'coding', 'bug', 'rose', 'Interactive stepping, watches & stack inspection', ['debug', 'breakpoint', 'gdb', 'lldb', 'dap', 'devtools']],
  ['ide-editor', 'IDE / Editor', 'VS Code · Neovim', 'IDE / Editor', 'coding', 'monitor', 'blue', 'Primary developer code editing environment', ['ide', 'vscode', 'neovim', 'intellij', 'cursor', 'editor']],
  ['sdk-lib', 'SDK / Library', 'Typed Public API', 'SDK / Library', 'coding', 'pkg', 'teal', 'Reusable client or domain software package', ['sdk', 'library', 'package', 'npm', 'pip', 'crate']],
  ['pkg-manager', 'Pkg Manager', 'pnpm · uv · Cargo', 'Pkg Manager', 'coding', 'pkg', 'orange', 'Dependency resolution, lockfiles & scripts', ['npm', 'pnpm', 'yarn', 'pip', 'uv', 'cargo', 'maven']],
  ['monorepo', 'Monorepo', 'Workspaces · Turbo', 'Monorepo', 'coding', 'layers3', 'indigo', 'Multi-package repo with cached builds', ['monorepo', 'turborepo', 'nx', 'bazel', 'workspaces']],
  ['plugin-system', 'Plugin Host', 'Hooks · Extensions', 'Plugin Host', 'coding', 'puzzle', 'violet', 'Extensible architecture via third-party plugins', ['plugin', 'extension', 'addon', 'hooks', 'sdk'], 'dashed'],
  ['design-pattern', 'Design Pattern', 'Factory · Adapter', 'Patterns', 'coding', 'puzzle', 'slate', 'Reusable software architecture pattern module', ['pattern', 'solid', 'factory', 'strategy', 'observer', 'cqrs']],
  ['algorithm', 'Algorithm', 'Sort · Search · DP', 'Algorithm', 'coding', 'func', 'cyan', 'Core computational logic or optimization step', ['algo', 'algorithm', 'sort', 'search', 'dp', 'complexity']],
  ['data-structure', 'Data Structure', 'Tree · Map · Heap', 'Data Struct', 'coding', 'binary', 'emerald', 'In-memory collection, graph, or index structure', ['tree', 'heap', 'trie', 'hashmap', 'queue', 'stack']],
  ['concurrency', 'Thread Pool', 'Async · Mutex · Lock', 'Concurrency', 'coding', 'repeat', 'orange', 'Parallel task execution and synchronization', ['thread', 'async', 'mutex', 'lock', 'worker', 'parallel']],
  ['config-env', 'Config / Env', '.env · YAML · TOML', 'Config / Env', 'coding', 'settings', 'slate', 'Environment variables and typed config loading', ['env', 'config', 'yaml', 'toml', 'dotenv', 'json']],
  ['feature-code', 'Core Module', 'Domain Business Logic', 'Core Module', 'coding', 'code', 'blue', 'Pure domain logic decoupled from I/O', ['domain', 'module', 'clean', 'hexagonal', 'service']],
  ['desktop-app', 'Desktop App', 'Electron · Tauri', 'Desktop App', 'coding', 'laptop', 'indigo', 'Cross-platform native desktop client', ['electron', 'tauri', 'desktop', 'windows', 'mac', 'linux']],
  ['usb-peripheral', 'USB / Serial', 'Device · Driver I/O', 'USB / Serial', 'coding', 'usb', 'slate', 'Hardware port, serial, or peripheral interface', ['usb', 'serial', 'hid', 'driver', 'hardware', 'port']],
  ['keyboard-input', 'Keybindings', 'Shortcuts · Commands', 'Keybindings', 'coding', 'keyboard', 'teal', 'Keyboard navigation, hotkeys & command palette', ['keyboard', 'shortcut', 'hotkey', 'command', 'vim', 'a11y']],
  ['firmware-mcu', 'Firmware / MCU', 'RTOS · Arduino · ESP', 'Firmware', 'coding', 'circuit', 'amber', 'Embedded microcontroller firmware and drivers', ['firmware', 'mcu', 'esp32', 'arduino', 'rtos', 'iot'], 'dashed'],

  // Git & CI/CD (32)
  ['git-repo', 'Git Repository', 'Source of Truth', 'Git Repo', 'gitci', 'folder', 'slate', 'Version-controlled code repository', ['git', 'github', 'gitlab', 'bitbucket', 'repo', 'vcs']],
  ['git-commit', 'Commit', 'Snapshot · SHA', 'Commit', 'gitci', 'gitcommit', 'blue', 'Atomic tracked change with SHA hash', ['git', 'commit', 'sha', 'snapshot', 'diff']],
  ['git-branch', 'Branch', 'Feature · Main · Dev', 'Branch', 'gitci', 'cicd', 'indigo', 'Isolated line of development in Git', ['git', 'branch', 'main', 'feature', 'develop']],
  ['git-pr', 'Pull Request', 'Review · Checks', 'Pull Request', 'gitci', 'gitpr', 'emerald', 'Proposed code change with review and CI checks', ['pr', 'pull request', 'mr', 'merge request', 'review']],
  ['git-merge', 'Merge / Rebase', 'Squash · Fast-Fwd', 'Merge / Rebase', 'gitci', 'gitmerge', 'violet', 'Integrates branch changes into target branch', ['merge', 'rebase', 'squash', 'cherry-pick', 'git']],
  ['git-diff', 'Code Diff', 'Patch · Compare', 'Code Diff', 'gitci', 'gitcompare', 'amber', 'Line-by-line delta between two revisions', ['diff', 'patch', 'compare', 'delta', 'review']],
  ['git-stash', 'Stash / WIP', 'Temp Patch Stack', 'Stash / WIP', 'gitci', 'archive', 'slate', 'Temporarily saves uncommitted local edits', ['stash', 'wip', 'patch', 'local'], 'dashed'],
  ['git-tag', 'Release Tag', 'SemVer · v1.x.y', 'Release Tag', 'gitci', 'tag', 'teal', 'Immutable version marker in repository history', ['tag', 'semver', 'version', 'release', 'git']],
  ['git-history', 'Git History', 'Log · Blame · Bisect', 'Git History', 'gitci', 'history', 'slate', 'Chronological revision log and bisect tools', ['history', 'log', 'blame', 'bisect', 'reflog']],
  ['code-review', 'Code Review', 'Approve · Changes', 'Code Review', 'gitci', 'checkcircle', 'emerald', 'Peer inspection for correctness and style', ['review', 'approve', 'nit', 'codeowners', 'pr']],
  ['codeowners', 'CODEOWNERS', 'Ownership Rules', 'CODEOWNERS', 'gitci', 'users', 'indigo', 'Routes reviews automatically to file owners', ['codeowners', 'ownership', 'review', 'team', 'rules']],
  ['issue-tracker', 'Issue Tracker', 'Bugs · Features', 'Issues', 'gitci', 'ticket', 'orange', 'Tracked work items, bugs & feature requests', ['issue', 'jira', 'linear', 'github issues', 'bug']],
  ['changelog', 'Changelog', 'Release Notes', 'Changelog', 'gitci', 'book', 'blue', 'Generated summary of user-facing changes', ['changelog', 'release notes', 'conventional commits']],
  ['ci-pipeline', 'CI Pipeline', 'Lint · Test · Build', 'CI Pipeline', 'gitci', 'play', 'blue', 'Automated continuous integration workflow', ['ci', 'github actions', 'gitlab ci', 'jenkins', 'build']],
  ['ci-runner', 'CI Runner', 'Self-Hosted · Cloud', 'CI Runner', 'gitci', 'monitor', 'cyan', 'Compute worker executing pipeline jobs', ['runner', 'agent', 'worker', 'github actions', 'ci']],
  ['build-step', 'Build Step', 'Compile · Bundle', 'Build Step', 'gitci', 'hammer', 'indigo', 'Compiles assets, binaries, or images', ['build', 'compile', 'bundle', 'package', 'artifact']],
  ['build-cache', 'Build Cache', 'Turbo · Layer Cache', 'Build Cache', 'gitci', 'ram', 'amber', 'Speeds up CI with reused build artifacts', ['cache', 'turborepo', 'docker layer', 'nx', 'ccache']],
  ['matrix-build', 'Matrix Build', 'OS · Node Versions', 'Matrix Build', 'gitci', 'layers3', 'violet', 'Runs parallel jobs across OS/runtime combos', ['matrix', 'parallel', 'cross-platform', 'ci']],
  ['artifact-store', 'Build Artifact', 'Exe · Wheel · Tar', 'Artifact', 'gitci', 'archive', 'teal', 'Versioned deployable output from CI', ['artifact', 'binary', 'bundle', 'installer', 'tarball']],
  ['gitci-oci-signing', 'OCI Signing', 'Cosign · Sigstore', 'OCI Signing', 'gitci', 'pkg', 'cyan', 'Cryptographically signs container images in CI', ['cosign', 'sigstore', 'oci', 'registry', 'supply chain']],
  ['npm-registry', 'Package Reg.', 'npm · PyPI · Crates', 'Pkg Registry', 'gitci', 'pkg', 'orange', 'Publishes internal or public code packages', ['npm', 'pypi', 'crates', 'nuget', 'verdaccio']],
  ['deploy-gate', 'Deploy Gate', 'Manual Approval', 'Deploy Gate', 'gitci', 'shieldcheck', 'amber', 'Checks or sign-off required before shipping', ['gate', 'approval', 'promotion', 'environment', 'cd']],
  ['env-dev', 'Dev / Local', 'Sandbox Environment', 'Dev Env', 'gitci', 'laptop', 'slate', 'Local or shared developer sandbox environment', ['dev', 'local', 'sandbox', 'environment']],
  ['env-staging', 'Staging Env', 'Pre-Prod Mirror', 'Staging Env', 'gitci', 'layers3', 'amber', 'Production-like testing environment', ['staging', 'preprod', 'qa', 'preview', 'env']],
  ['env-prod', 'Production', 'Live User Traffic', 'Production', 'gitci', 'rocket', 'emerald', 'Live production environment serving customers', ['prod', 'production', 'live', 'release']],
  ['preview-env', 'Preview Deploy', 'Per-PR Live URL', 'Preview URL', 'gitci', 'rocket', 'cyan', 'Ephemeral deploy created for every pull request', ['preview', 'ephemeral', 'pr', 'vercel', 'netlify'], 'dashed'],
  ['canary-deploy', 'Canary Deploy', '5% → 25% → 100%', 'Canary', 'gitci', 'gauge', 'teal', 'Gradual traffic ramp to limit blast radius', ['canary', 'rollout', 'progressive', 'argo', 'deploy']],
  ['blue-green', 'Blue / Green', 'Zero-Downtime Swap', 'Blue / Green', 'gitci', 'repeat', 'indigo', 'Dual environments switched atomically on release', ['blue green', 'zero downtime', 'swap', 'deploy']],
  ['rollback', 'Rollback', 'Revert Last Release', 'Rollback', 'gitci', 'rollback', 'rose', 'Instant recovery to last known-good version', ['rollback', 'revert', 'hotfix', 'incident', 'cd']],
  ['hotfix', 'Hotfix Release', 'Urgent Patch', 'Hotfix', 'gitci', 'siren', 'rose', 'Fast-track patch straight to production', ['hotfix', 'patch', 'urgent', 'production', 'bug']],
  ['nightly-job', 'Nightly Build', 'Scheduled Full Run', 'Nightly Build', 'gitci', 'timer', 'slate', 'Scheduled overnight builds, scans, and suites', ['nightly', 'cron', 'schedule', 'ci', 'build']],
  ['release-train', 'Release Train', 'Cadence · Cutover', 'Release', 'gitci', 'rocket', 'emerald', 'Coordinated production release milestone', ['release', 'launch', 'train', 'cutover', 'deploy']],

  // Testing & QA (30)
  ['unit-test', 'Unit Test', 'Fast · Isolated', 'Unit Test', 'testing', 'testtube', 'emerald', 'Verifies single functions or modules in isolation', ['unit', 'jest', 'vitest', 'pytest', 'junit', 'test']],
  ['integration-test', 'Integration Test', 'DB · API · Services', 'Integration', 'testing', 'flask', 'blue', 'Validates interaction between real components', ['integration', 'test', 'api', 'database', 'docker']],
  ['e2e-test', 'E2E Test', 'Playwright · Cypress', 'E2E Test', 'testing', 'monitor', 'indigo', 'Simulates real user flows across full stack', ['e2e', 'playwright', 'cypress', 'selenium', 'browser']],
  ['contract-test', 'Contract Test', 'Pact · OpenAPI', 'Contract Test', 'testing', 'handshake', 'cyan', 'Checks producer/consumer API compatibility', ['contract', 'pact', 'schema', 'openapi', 'cdc']],
  ['snapshot-test', 'Snapshot Test', 'UI / Output Lock', 'Snapshot', 'testing', 'pin', 'violet', 'Detects unintended changes to serialized output', ['snapshot', 'jest', 'vitest', 'golden', 'test']],
  ['visual-diff', 'Visual Diff', 'Pixel Compare', 'Visual Diff', 'testing', 'scan', 'fuchsia', 'Flags UI layout or styling regressions visually', ['visual', 'chromatic', 'percy', 'screenshot', 'diff']],
  ['load-test', 'Load Test', 'k6 · Locust · JMeter', 'Load Test', 'testing', 'gauge', 'amber', 'Measures throughput & latency under expected load', ['load', 'k6', 'locust', 'jmeter', 'perf', 'rps']],
  ['stress-test', 'Stress Test', 'Breaking Point', 'Stress Test', 'testing', 'siren', 'orange', 'Pushes system past limits to find failure modes', ['stress', 'spike', 'soak', 'capacity', 'perf']],
  ['soak-test', 'Soak Test', 'Memory Leaks · 24h', 'Soak Test', 'testing', 'hourglass', 'amber', 'Long-duration test for leaks and drift', ['soak', 'endurance', 'leak', 'stability', 'perf']],
  ['chaos-test', 'Chaos Test', 'Fault Injection', 'Chaos Test', 'testing', 'crosshair', 'rose', 'Injects outages to test resilience & failover', ['chaos', 'litmus', 'gremlin', 'resilience', 'fault'], 'dashed'],
  ['fuzz-test', 'Fuzz Test', 'Random Inputs', 'Fuzz Test', 'testing', 'bug', 'orange', 'Feeds malformed inputs to uncover crashes', ['fuzz', 'afl', 'libfuzzer', 'security', 'edge case']],
  ['mutation-test', 'Mutation Test', 'Test Strength', 'Mutation', 'testing', 'microscope', 'violet', 'Mutates code to verify tests catch real bugs', ['mutation', 'stryker', 'pitest', 'coverage', 'qa']],
  ['property-test', 'Property Test', 'Invariant Checks', 'Property Test', 'testing', 'sliders', 'teal', 'Tests invariants across generated input sets', ['property', 'hypothesis', 'fast-check', 'quickcheck']],
  ['a11y-audit', 'A11y Audit', 'WCAG · Screen Reader', 'A11y Audit', 'testing', 'checkcircle', 'emerald', 'Checks contrast, keyboard nav, and ARIA roles', ['a11y', 'accessibility', 'wcag', 'axe', 'aria']],
  ['lighthouse', 'Perf Audit', 'Lighthouse · CWV', 'Lighthouse', 'testing', 'gauge', 'cyan', 'Scores performance, SEO, and Core Web Vitals', ['lighthouse', 'cwv', 'lcp', 'cls', 'inp', 'speed']],
  ['benchmark', 'Benchmark', 'p50 · p95 · p99', 'Benchmark', 'testing', 'linechart', 'indigo', 'Tracks repeatable micro or macro perf numbers', ['benchmark', 'hyperfine', 'latency', 'p99', 'perf']],
  ['coverage-gate', 'Coverage Gate', 'Line · Branch %', 'Coverage', 'testing', 'piechart', 'emerald', 'Enforces minimum test coverage threshold in CI', ['coverage', 'istanbul', 'c8', 'codecov', 'sonar']],
  ['mock-server', 'Mock Server', 'MSW · WireMock', 'Mock Server', 'testing', 'puzzle', 'slate', 'Stubs external HTTP/gRPC APIs in test runs', ['mock', 'msw', 'wiremock', 'stub', 'fake'], 'dashed'],
  ['test-fixture', 'Test Fixtures', 'Seeds · Factories', 'Fixtures', 'testing', 'table', 'teal', 'Deterministic seed data and factory builders', ['fixture', 'seed', 'factory', 'faker', 'dataset']],
  ['smoke-test', 'Smoke Test', 'Post-Deploy Sanity', 'Smoke Test', 'testing', 'play', 'emerald', 'Fast critical-path check after every deploy', ['smoke', 'sanity', 'deploy', 'health', 'verify']],
  ['regression-suite', 'Regression', 'Full Release Suite', 'Regression', 'testing', 'repeat', 'blue', 'Ensures previously fixed bugs stay fixed', ['regression', 'suite', 'nightly', 'qa', 'verify']],
  ['bug-report', 'Bug Report', 'Repro · Severity', 'Bug Report', 'testing', 'bug', 'rose', 'Logged defect with steps, expected & actual', ['bug', 'defect', 'repro', 'severity', 'triage']],
  ['flaky-quarantine', 'Flaky Tests', 'Retry · Quarantine', 'Flaky Tests', 'testing', 'alert', 'amber', 'Tracks and isolates non-deterministic tests', ['flaky', 'retry', 'quarantine', 'ci', 'stability']],
  ['qa-manual', 'Manual QA', 'Exploratory Check', 'Manual QA', 'testing', 'checklist', 'indigo', 'Human exploratory testing and edge-case hunt', ['qa', 'manual', 'exploratory', 'uat', 'verify']],
  ['uat-env', 'UAT Sign-Off', 'User Acceptance', 'UAT Sign-Off', 'testing', 'thumbsup', 'emerald', 'Stakeholder validation before production launch', ['uat', 'acceptance', 'signoff', 'qa', 'release']],
  ['test-matrix', 'Test Matrix', 'OS · Browser · Device', 'Test Matrix', 'testing', 'table', 'cyan', 'Coverage grid across target environments', ['matrix', 'browserstack', 'safari', 'chrome', 'mobile']],
  ['profiler', 'CPU Profiler', 'Hotpaths · Flame', 'Profiler', 'testing', 'microscope', 'orange', 'Pinpoints CPU bottlenecks and allocations', ['profiler', 'flamegraph', 'pprof', 'perf', 'cpu']],
  ['static-analysis', 'Static Analysis', 'Sonar · CodeQL', 'Static Check', 'testing', 'scan', 'violet', 'Finds bugs and smells without running code', ['sonar', 'codeql', 'semgrep', 'static', 'lint']],
  ['test-report', 'Test Report', 'JUnit · HTML Dash', 'Test Report', 'testing', 'info', 'blue', 'Aggregated pass/fail metrics and failure logs', ['report', 'junit', 'allure', 'html', 'ci']],
  ['qa-blocker', 'Release Blocker', 'Fail · Stop Ship', 'Blocker', 'testing', 'xcircle', 'rose', 'Critical failure halting release promotion', ['blocker', 'fail', 'p0', 'stop', 'qa']],

  // Security & Auth (32)
  ['iam-policy', 'IAM Policy', 'Least Privilege', 'IAM Policy', 'security', 'shieldcheck', 'indigo', 'Identity and permission boundaries across resources', ['iam', 'policy', 'least privilege', 'permissions', 'aws']],
  ['sso-saml', 'SSO / SAML', 'Enterprise Login', 'SSO / SAML', 'security', 'key', 'blue', 'Federated enterprise single sign-on integration', ['sso', 'saml', 'okta', 'entra', 'enterprise', 'login']],
  ['oidc-oauth', 'OIDC / OAuth 2', 'PKCE · Tokens', 'OIDC / OAuth', 'security', 'fingerprint', 'violet', 'Delegated authorization and identity token flow', ['oidc', 'oauth', 'oauth2', 'pkce', 'token', 'auth']],
  ['rbac-abac', 'RBAC / ABAC', 'Roles · Attributes', 'RBAC / ABAC', 'security', 'users', 'indigo', 'Role- and attribute-based access control engine', ['rbac', 'abac', 'opa', 'casbin', 'roles', 'policy']],
  ['mfa-totp', 'MFA / TOTP', '2FA · Authenticator', 'MFA / 2FA', 'security', 'fingerprint', 'emerald', 'Second-factor verification for sensitive logins', ['mfa', '2fa', 'totp', 'sms', 'auth', 'security']],
  ['passkey-webauthn', 'Passkeys', 'WebAuthn · FIDO2', 'Passkeys', 'security', 'key', 'cyan', 'Phishing-resistant passwordless hardware auth', ['passkey', 'webauthn', 'fido2', 'biometric', 'login']],
  ['jwt-service', 'JWT / JWE', 'Sign · Verify · JWKS', 'JWT / JWKS', 'security', 'key', 'amber', 'Signed or encrypted stateless access tokens', ['jwt', 'jwe', 'jwks', 'rs256', 'token', 'auth']],
  ['api-key-mgr', 'API Keys', 'Scoped · Rotated', 'API Keys', 'security', 'key', 'orange', 'Programmatic service credentials and quotas', ['api key', 'secret', 'token', 'scope', 'rotation']],
  ['tls-ssl', 'TLS / SSL Cert', 'HTTPS · ACME · HSTS', 'TLS / Cert', 'security', 'shieldcheck', 'emerald', 'Transport encryption and certificate renewal', ['tls', 'ssl', 'https', 'letsencrypt', 'acme', 'hsts']],
  ['mtls', 'mTLS Mesh', 'Mutual Cert Auth', 'mTLS', 'security', 'shieldcheck', 'teal', 'Zero-trust mutual certificate service auth', ['mtls', 'istio', 'linkerd', 'mesh', 'cert', 'zero trust']],
  ['kms-encrypt', 'KMS', 'Envelope Encryption', 'KMS', 'security', 'lockopen', 'violet', 'Managed cryptographic key lifecycle service', ['kms', 'encrypt', 'decrypt', 'cmk', 'aes', 'keys']],
  ['hsm', 'HSM', 'Hardware Root Key', 'HSM', 'security', 'circuit', 'slate', 'Tamper-resistant hardware cryptographic module', ['hsm', 'fips', 'root', 'signing', 'hardware']],
  ['secret-rotation', 'Secret Rotation', 'Auto Renew · Lease', 'Secret Rotate', 'security', 'repeat', 'amber', 'Automated periodic credential rotation', ['rotation', 'vault', 'secrets', 'lease', 'ttl']],
  ['zero-trust', 'Zero Trust', 'Verify Every Call', 'Zero Trust', 'security', 'shieldalert', 'indigo', 'Never trust implicitly by network location', ['zero trust', 'ztna', 'beyondcorp', 'identity'], 'dashed'],
  ['firewall', 'Firewall', 'L3/L4 Allow · Deny', 'Firewall', 'security', 'shieldban', 'rose', 'Stateful packet filtering and ACL rules', ['firewall', 'acl', 'iptables', 'nacl', 'security group']],
  ['ddos-shield', 'DDoS Shield', 'Rate · Scrub · Anycast', 'DDoS Shield', 'security', 'shieldalert', 'orange', 'Volumetric and L7 flood mitigation layer', ['ddos', 'cloudflare', 'shield', 'mitigation', 'edge']],
  ['ids-ips', 'IDS / IPS', 'Intrusion Detect', 'IDS / IPS', 'security', 'radar', 'rose', 'Monitors and blocks suspicious traffic patterns', ['ids', 'ips', 'suricata', 'snort', 'anomaly']],
  ['siem', 'SIEM', 'Correlate · Threat', 'SIEM', 'security', 'scan', 'violet', 'Central security event aggregation & alerts', ['siem', 'splunk', 'sentinel', 'wazuh', 'logs']],
  ['soc-team', 'SOC / SecOps', '24/7 Response', 'SOC / SecOps', 'security', 'siren', 'rose', 'Security operations triage and incident team', ['soc', 'secops', 'triage', 'response', 'incident']],
  ['sec-audit-log', 'Audit Log', 'Immutable · Signed', 'Audit Log', 'security', 'book', 'slate', 'Tamper-evident record of sensitive actions', ['audit', 'compliance', 'soc2', 'immutable', 'trail']],
  ['sast-scan', 'SAST Scan', 'Code Vuln Check', 'SAST', 'security', 'scan', 'amber', 'Static application security code scanning', ['sast', 'semgrep', 'codeql', 'bandit', 'appsec']],
  ['dast-scan', 'DAST Scan', 'Live Probe · OWASP', 'DAST', 'security', 'crosshair', 'orange', 'Dynamic testing against running web endpoints', ['dast', 'zap', 'burp', 'owasp', 'pentest']],
  ['sca-deps', 'SCA / Deps Scan', 'CVE · Lockfile Check', 'SCA / CVE', 'security', 'alert', 'amber', 'Detects vulnerable open-source dependencies', ['sca', 'cve', 'dependabot', 'snyk', 'trivy', 'renovate']],
  ['sbom', 'SBOM', 'SPDX · CycloneDX', 'SBOM', 'security', 'checklist', 'teal', 'Software bill of materials for supply chain', ['sbom', 'spdx', 'cyclonedx', 'supply chain', 'slsa']],
  ['secret-scanner', 'Secret Scanner', 'Pre-Commit · Leaks', 'Secret Scan', 'security', 'fingerprint', 'rose', 'Catches leaked tokens and keys before commit', ['gitleaks', 'trufflehog', 'secret', 'leak', 'pre-commit']],
  ['pen-test', 'Pen Test', 'Red Team · Report', 'Pen Test', 'security', 'target', 'rose', 'Authorized simulated attack assessment', ['pentest', 'red team', 'exploit', 'owasp', 'security']],
  ['bug-bounty', 'Bug Bounty', 'HackerOne · Triage', 'Bug Bounty', 'security', 'trophy', 'violet', 'External researcher vulnerability disclosure', ['bounty', 'hackerone', 'bugcrowd', 'cvss', 'disclosure']],
  ['threat-model', 'Threat Model', 'STRIDE · Attack Path', 'Threat Model', 'security', 'shieldalert', 'indigo', 'Design-time analysis of risks and mitigations', ['stride', 'threat', 'risk', 'attack tree', 'appsec']],
  ['encrypt-rest', 'Encrypt at Rest', 'AES-256 · Disk/DB', 'Enc at Rest', 'security', 'lockopen', 'emerald', 'Protects stored disks, backups, and rows', ['aes', 'tde', 'encryption', 'at rest', 'disk', 'db']],
  ['pii-masking', 'PII Masking', 'Redact · Tokenize', 'PII Masking', 'security', 'shieldban', 'teal', 'Anonymizes or redacts sensitive user fields', ['pii', 'redact', 'tokenize', 'gdpr', 'privacy', 'dlp']],
  ['sec-adaptive-throttle', 'Adaptive Throttle', 'Quota · Burst · WAF', 'Throttle', 'security', 'gauge', 'amber', 'Dynamic per-tenant throttling against abusive spikes', ['rate limit', 'throttle', 'quota', 'burst', 'abuse', 'waf']],
  ['bot-protection', 'Bot Defense', 'Turnstile · CAPTCHA', 'Bot Defense', 'security', 'shieldcheck', 'cyan', 'Prevents scraping, stuffing, and automated abuse', ['captcha', 'turnstile', 'recaptcha', 'bot', 'waf']],

  // Networking & Protocols (30)
  ['net-router', 'Router', 'L3 Packet Forwarding', 'Router', 'network', 'router', 'blue', 'Routes IP packets across networks and VPCs', ['router', 'l3', 'ip', 'gateway', 'network']],
  ['net-switch', 'Switch', 'L2 · VLAN · Trunk', 'Switch / L2', 'network', 'cable', 'slate', 'Forwards Ethernet frames inside a LAN segment', ['switch', 'l2', 'ethernet', 'vlan', 'lan']],
  ['vpc-net', 'VPC Network', 'Isolated Cloud Net', 'VPC', 'network', 'map', 'indigo', 'Logically isolated virtual private cloud', ['vpc', 'vnet', 'network', 'cidr', 'private'], 'dashed'],
  ['subnet-pub', 'Public Subnet', 'IGW · External IP', 'Public Subnet', 'network', 'wifi', 'cyan', 'Subnet with direct internet gateway routing', ['subnet', 'public', 'igw', 'cidr', 'dmz'], 'dashed'],
  ['subnet-priv', 'Private Subnet', 'Internal · No Ingress', 'Private Net', 'network', 'shieldcheck', 'emerald', 'Isolated subnet for databases and internal apps', ['subnet', 'private', 'internal', 'nat', 'db'], 'dashed'],
  ['vlan', 'VLAN', 'Segmented Broadcast', 'VLAN', 'network', 'layers3', 'slate', 'Tagged virtual LAN segmentation', ['vlan', '802.1q', 'segment', 'lan', 'office']],
  ['nat-gw', 'NAT Gateway', 'Outbound Egress Only', 'NAT Gateway', 'network', 'router', 'teal', 'Allows private nodes outbound internet access', ['nat', 'egress', 'gateway', 'outbound', 'ip']],
  ['vpn-tunnel', 'VPN Tunnel', 'IPsec · Site-to-Site', 'VPN Tunnel', 'network', 'shieldcheck', 'violet', 'Encrypted tunnel connecting remote networks', ['vpn', 'ipsec', 'openvpn', 'tunnel', 'site-to-site']],
  ['wireguard', 'WireGuard', 'Fast Mesh · Tailscale', 'WireGuard', 'network', 'wifi', 'emerald', 'Modern lightweight encrypted mesh VPN', ['wireguard', 'tailscale', 'headscale', 'mesh', 'vpn']],
  ['ssh-bastion', 'SSH Bastion', 'Jump Host · Audit', 'SSH Bastion', 'network', 'ssh', 'amber', 'Hardened jump server for remote admin access', ['ssh', 'bastion', 'jump host', 'ssm', 'admin']],
  ['http3-quic', 'HTTP/3 / QUIC', 'UDP · 0-RTT · Fast', 'HTTP/3 QUIC', 'network', 'rocket', 'cyan', 'Multiplexed low-latency transport over UDP', ['http3', 'quic', 'udp', 'tls', 'web']],
  ['tcp-conn', 'TCP Stream', 'Ordered · Reliable', 'TCP', 'network', 'cable', 'blue', 'Connection-oriented reliable byte stream', ['tcp', 'tls', 'socket', 'keepalive', 'transport']],
  ['udp-dgram', 'UDP Datagram', 'Low-Latency · Lossy', 'UDP', 'network', 'wifi', 'orange', 'Connectionless fast datagrams for media/games', ['udp', 'voip', 'dns', 'gaming', 'streaming']],
  ['ws-hub', 'WebSocket Hub', 'Full-Duplex · Fanout', 'WS Hub', 'network', 'repeat', 'indigo', 'Stateful persistent socket broker for live apps', ['websocket', 'ws', 'realtime', 'chat', 'socketio']],
  ['net-long-polling', 'Long Polling', 'HTTP Keep-Alive', 'Long Polling', 'network', 'send', 'teal', 'Fallback real-time HTTP polling when WS unavailable', ['long polling', 'http', 'keepalive', 'realtime', 'fallback']],
  ['cors-policy', 'CORS Policy', 'Origins · Preflight', 'CORS Policy', 'network', 'shieldcheck', 'amber', 'Controls cross-origin browser request access', ['cors', 'origin', 'preflight', 'options', 'header']],
  ['rev-tunnel', 'Reverse Tunnel', 'ngrok · Cloudflare', 'Tunnel', 'network', 'cable', 'violet', 'Exposes local services safely via outbound tunnel', ['ngrok', 'cloudflared', 'tunnel', 'localhost', 'webhook']],
  ['dns-zone', 'DNS Zone', 'A · AAAA · CNAME · TXT', 'DNS Zone', 'network', 'compass', 'blue', 'Authoritative domain records and TTL config', ['dns', 'cname', 'mx', 'txt', 'spf', 'dkim']],
  ['geodns', 'GeoDNS', 'Nearest Region', 'GeoDNS', 'network', 'map', 'cyan', 'Routes clients to lowest-latency regional PoP', ['geodns', 'latency', 'route53', 'region', 'routing']],
  ['anycast', 'Anycast IP', 'Global BGP Edge', 'Anycast', 'network', 'radar', 'indigo', 'Single IP announced from many global locations', ['anycast', 'bgp', 'edge', 'cdn', 'ddos']],
  ['bgp-peer', 'BGP Peering', 'IXP · Autonomous Sys', 'BGP Peer', 'network', 'router', 'slate', 'Border gateway routing between networks/ISPs', ['bgp', 'asn', 'ixp', 'peering', 'transit']],
  ['port-fwd', 'Port Forward', 'TCP/UDP Mapping', 'Port Forward', 'network', 'sliders', 'slate', 'Maps external port traffic to internal host', ['port', 'forward', 'nat', 'docker', 'expose']],
  ['conn-pool', 'Socket Pool', 'Keep-Alive · Reuse', 'Socket Pool', 'network', 'layers3', 'emerald', 'Reuses persistent sockets to cut handshake cost', ['pool', 'pgbouncer', 'keepalive', 'http', 'connections']],
  ['net-load-shedding', 'Load Shedding', 'Queue Cap · 503', 'Load Shed', 'network', 'pause', 'rose', 'Drops excess low-priority requests to keep core healthy', ['load shedding', 'backpressure', '503', 'resilience', 'overload']],
  ['retry-backoff', 'Retry / Backoff', 'Jitter · Idempotent', 'Retry Backoff', 'network', 'repeat', 'amber', 'Retries transient errors with exponential delay', ['retry', 'backoff', 'jitter', 'idempotent', 'resilience']],
  ['bulkhead', 'Bulkhead', 'Isolated Pools', 'Bulkhead', 'network', 'building', 'indigo', 'Contains failure inside separate resource pools', ['bulkhead', 'isolation', 'resilience', 'pool']],
  ['smtp-server', 'SMTP Relay', 'Outbound Email', 'SMTP Relay', 'network', 'mail', 'blue', 'Sends transactional and notification emails', ['smtp', 'ses', 'resend', 'postmark', 'sendgrid', 'email']],
  ['imap-pop', 'IMAP / POP3', 'Inbound Mail Sync', 'IMAP / Mail', 'network', 'inbox', 'cyan', 'Fetches and syncs mailbox folders on clients', ['imap', 'pop3', 'email', 'mailbox', 'sync']],
  ['sftp-scp', 'SFTP / SCP', 'Encrypted File Xfer', 'SFTP / SCP', 'network', 'folder', 'teal', 'Secure batch file exchange over SSH', ['sftp', 'scp', 'ftp', 'batch', 'transfer']],
  ['mqtt-iot', 'MQTT Broker', 'IoT · Lightweight', 'MQTT Broker', 'network', 'wifi', 'emerald', 'Low-bandwidth pub/sub protocol for IoT devices', ['mqtt', 'iot', 'emqx', 'mosquitto', 'telemetry']],

  // Observability & Reliability (30)
  ['log-collector', 'Log Collector', 'Fluent Bit · Vector', 'Log Collector', 'observe', 'inbox', 'slate', 'Ships logs from hosts and containers to store', ['logs', 'fluentbit', 'vector', 'promtail', 'logstash']],
  ['structured-logs', 'Structured Logs', 'JSON · Trace ID', 'JSON Logs', 'observe', 'filecode', 'blue', 'Searchable JSON logs correlated by trace ID', ['logs', 'json', 'pino', 'zap', 'serilog', 'correlation']],
  ['metrics-scrape', 'Metrics Scraper', 'Prometheus · Pull', 'Metrics Pull', 'observe', 'linechart', 'orange', 'Periodically scrapes counters and histograms', ['prometheus', 'metrics', 'scrape', 'exporter', 'promql']],
  ['dist-trace', 'Dist. Tracing', 'Spans · Waterfall', 'Dist. Tracing', 'observe', 'compass', 'violet', 'Follows a request end-to-end across services', ['trace', 'jaeger', 'tempo', 'zipkin', 'spans']],
  ['otel-collector', 'OpenTelemetry', 'Traces · Metrics · Logs', 'OpenTelemetry', 'observe', 'radar', 'indigo', 'Vendor-neutral telemetry collection pipeline', ['otel', 'opentelemetry', 'collector', 'otlp', 'telemetry']],
  ['obs-dashboard', 'Dashboards', 'Grafana · Golden Sig', 'Dashboards', 'observe', 'piechart', 'emerald', 'Visualizes latency, traffic, errors & saturation', ['grafana', 'dashboard', 'kibana', 'golden signals', 'charts']],
  ['alert-manager', 'Alert Manager', 'Group · Route · Silence', 'Alert Manager', 'observe', 'siren', 'amber', 'Deduplicates and routes firing alert rules', ['alertmanager', 'alert', 'threshold', 'rule', 'ops']],
  ['on-call', 'On-Call / Page', 'PagerDuty · Opsgenie', 'On-Call', 'observe', 'phone', 'rose', 'Wakes responders with escalation schedules', ['oncall', 'pagerduty', 'opsgenie', 'incident', 'page']],
  ['war-room', 'War Room', 'Incident Bridge', 'War Room', 'observe', 'video', 'rose', 'Live coordination bridge during P0 outages', ['incident', 'war room', 'bridge', 'sev1', 'mitigate']],
  ['status-page', 'Status Page', 'Public Uptime', 'Status Page', 'observe', 'heartpulse', 'emerald', 'Communicates outages and maintenance externally', ['status', 'uptime', 'statuspage', 'betterstack', 'outage']],
  ['uptime-probe', 'Uptime Probe', 'HTTP · Ping · Multi-Reg', 'Uptime Probe', 'observe', 'heartpulse', 'teal', 'External availability checks every minute', ['uptime', 'ping', 'probe', 'check', 'monitoring']],
  ['synthetic-mon', 'Synthetic Test', 'Scheduled User Flow', 'Synthetic', 'observe', 'play', 'cyan', 'Headless browser checks running continuously', ['synthetic', 'canary', 'checkly', 'datadog', 'monitor']],
  ['slo-sli', 'SLO / SLI', '99.9% Target', 'SLO / SLI', 'observe', 'target', 'indigo', 'Formal reliability objective and measured ratio', ['slo', 'sli', 'sla', 'availability', 'reliability']],
  ['error-budget', 'Error Budget', 'Burn Rate Policy', 'Error Budget', 'observe', 'gauge', 'amber', 'Allowable downtime guiding release velocity', ['error budget', 'burn rate', 'slo', 'sre', 'reliability']],
  ['apm-agent', 'APM Agent', 'Datadog · New Relic', 'APM Agent', 'observe', 'microscope', 'violet', 'In-process runtime tracing and slow-query capture', ['apm', 'datadog', 'new relic', 'dynatrace', 'sentry']],
  ['flamegraph', 'Flamegraph', 'Stack · CPU Time', 'Flamegraph', 'observe', 'linechart', 'orange', 'Visual call-stack breakdown of CPU/wall time', ['flamegraph', 'pyroscope', 'parca', 'profile', 'cpu']],
  ['heap-dump', 'Heap Snapshot', 'RAM · Leak Analysis', 'Heap Dump', 'observe', 'ram', 'amber', 'Captures live memory graph to debug OOM leaks', ['heap', 'memory', 'oom', 'leak', 'snapshot']],
  ['gc-monitor', 'GC Telemetry', 'Pauses · Alloc Rate', 'GC Monitor', 'observe', 'repeat', 'slate', 'Tracks garbage collection pause duration', ['gc', 'jvm', 'v8', 'pause', 'memory']],
  ['crash-dump', 'Crash Dump', 'Core · Stacktrace', 'Crash Dump', 'observe', 'bug', 'rose', 'Symbolicated native or app crash diagnostics', ['crash', 'sentry', 'dump', 'stacktrace', 'sourcemap']],
  ['runbook', 'Runbook', 'Playbook · Mitigate', 'Runbook', 'observe', 'book', 'blue', 'Step-by-step guide for resolving known alerts', ['runbook', 'playbook', 'sop', 'oncall', 'ops']],
  ['postmortem', 'Postmortem', 'Blameless Review', 'Postmortem', 'observe', 'pen', 'violet', 'Timeline, impact & action items after outage', ['postmortem', 'coe', 'rca', 'blameless', 'incident']],
  ['rca-node', 'Root Cause', '5 Whys · Analysis', 'Root Cause', 'observe', 'microscope', 'rose', 'Verified underlying trigger of an incident', ['rca', 'root cause', '5 whys', 'bug', 'incident']],
  ['anomaly-detect', 'Anomaly Detect', 'Baseline · Spike', 'Anomaly', 'observe', 'radar', 'fuchsia', 'ML or seasonal drift alerts on metric spikes', ['anomaly', 'ml', 'outlier', 'spike', 'drift']],
  ['log-retention', 'Log Retention', 'Hot · Warm · Cold', 'Log Archive', 'observe', 'archive', 'slate', 'Lifecycle tiering for compliance & cost control', ['retention', 's3', 'glacier', 'archive', 'logs']],
  ['audit-export', 'SIEM / Export', 'Parquet · Stream', 'Audit Export', 'observe', 'send', 'teal', 'Streams telemetry to long-term analytics lakes', ['export', 'parquet', 'bigquery', 'snowflake', 'siem']],
  ['finops-cost', 'Cost Monitor', 'FinOps · Spend Alert', 'Cost / FinOps', 'observe', 'dollar', 'emerald', 'Tracks cloud unit cost and budget anomalies', ['finops', 'cost', 'billing', 'budget', 'cloud']],
  ['health-check', 'Health Check', '/healthz · Liveness', 'Health Check', 'observe', 'checkcircle', 'emerald', 'Fast endpoint confirming process liveness', ['health', 'healthz', 'liveness', 'k8s', 'probe']],
  ['readiness-probe', 'Readiness', '/readyz · Traffic Gate', 'Readiness', 'observe', 'play', 'cyan', 'Signals when instance is ready for live traffic', ['readyz', 'readiness', 'warmup', 'k8s', 'probe']],
  ['heartbeat', 'Heartbeat', 'Lease · Keepalive', 'Heartbeat', 'observe', 'heartpulse', 'rose', 'Periodic worker/node alive pulse', ['heartbeat', 'keepalive', 'lease', 'leader', 'cron']],
  ['telemetry-sink', 'Telemetry Sink', 'ClickHouse · Loki', 'Telemetry DB', 'observe', 'layers3', 'indigo', 'High-ingest store for traces, logs & events', ['clickhouse', 'loki', 'tempo', 'mimir', 'victoriametrics']],

  // Normal Workflow & Productivity (44)
  ['wf-idea', 'Idea / Spark', 'Concept · Opportunity', 'Idea / Spark', 'workflow', 'lightbulb', 'amber', 'Initial concept or hypothesis to explore', ['idea', 'brainstorm', 'spark', 'concept', 'innovation']],
  ['wf-brainstorm', 'Brainstorm', 'Diverge · Cluster', 'Brainstorm', 'workflow', 'brain', 'fuchsia', 'Collaborative ideation and sticky clustering', ['brainstorm', 'workshop', 'ideate', 'sticky', 'miro']],
  ['wf-discovery', 'Discovery', 'Research · Interviews', 'Discovery', 'workflow', 'compass', 'cyan', 'User interviews, problem framing & evidence', ['discovery', 'research', 'ux', 'interview', 'problem']],
  ['wf-problem', 'Problem Brief', 'Pain · Scope · Impact', 'Problem Brief', 'workflow', 'alert', 'orange', 'Clearly scoped problem statement and stakes', ['problem', 'brief', 'pain', 'scope', 'context']],
  ['wf-prd', 'PRD / Spec', 'Goals · Non-Goals', 'PRD / Spec', 'workflow', 'book', 'blue', 'Product requirements document and user flows', ['prd', 'spec', 'requirements', 'product', 'doc']],
  ['wf-rfc', 'RFC / ADR', 'Design Decision Doc', 'RFC / ADR', 'workflow', 'pen', 'indigo', 'Technical proposal and architecture record', ['rfc', 'adr', 'design doc', 'proposal', 'architecture']],
  ['wf-wireframe', 'Wireframe', 'Low-Fi Layout', 'Wireframe', 'workflow', 'table', 'slate', 'Quick skeletal UI flow before visual polish', ['wireframe', 'sketch', 'ux', 'layout', 'figma']],
  ['wf-prototype', 'Prototype', 'Clickable Demo', 'Prototype', 'workflow', 'play', 'violet', 'Interactive mockup for testing user flows', ['prototype', 'figma', 'demo', 'mvp', 'poc']],
  ['wf-epic', 'Epic', 'Large Initiative', 'Epic', 'workflow', 'layers3', 'indigo', 'Multi-sprint theme grouping related stories', ['epic', 'initiative', 'project', 'roadmap', 'agile']],
  ['wf-story', 'User Story', 'As a user…', 'User Story', 'workflow', 'bookmark', 'blue', 'Deliverable slice written from user perspective', ['story', 'agile', 'jira', 'acceptance', 'criteria']],
  ['wf-task', 'Task', 'Actionable Item', 'Task', 'workflow', 'checklist', 'emerald', 'Concrete unit of work assigned to an owner', ['task', 'todo', 'action', 'ticket', 'work']],
  ['wf-subtask', 'Subtask', 'Small Step · Owner', 'Subtask', 'workflow', 'checklist', 'teal', 'Breakdown step inside a parent task', ['subtask', 'step', 'breakdown', 'todo']],
  ['wf-checklist', 'Checklist', 'Pre-Flight · DoD', 'Checklist', 'workflow', 'checkcircle', 'emerald', 'Definition of done or launch verification list', ['checklist', 'dod', 'verify', 'qa', 'launch']],
  ['wf-backlog', 'Backlog', 'Prioritized Queue', 'Backlog', 'workflow', 'inbox', 'slate', 'Ranked list of upcoming tasks and ideas', ['backlog', 'grooming', 'triage', 'queue', 'agile']],
  ['wf-sprint', 'Sprint', '1–2 Week Cycle', 'Sprint', 'workflow', 'repeat', 'blue', 'Time-boxed delivery iteration with sprint goal', ['sprint', 'scrum', 'iteration', 'agile', 'cycle']],
  ['wf-kanban', 'Kanban Board', 'To Do · Doing · Done', 'Kanban', 'workflow', 'kanban', 'indigo', 'Visual workflow columns with WIP limits', ['kanban', 'board', 'wip', 'columns', 'trello', 'linear']],
  ['wf-roadmap', 'Roadmap', 'Now · Next · Later', 'Roadmap', 'workflow', 'map', 'violet', 'High-level strategic timeline across quarters', ['roadmap', 'timeline', 'quarters', 'strategy', 'plan']],
  ['wf-milestone', 'Milestone', 'Key Checkpoint', 'Milestone', 'workflow', 'trophy', 'amber', 'Major delivery date or phase completion gate', ['milestone', 'checkpoint', 'target', 'launch', 'phase']],
  ['wf-goal', 'Goal / OKR', 'Objective · Key Result', 'Goal / OKR', 'workflow', 'target', 'emerald', 'Measurable outcome aligned across team', ['goal', 'okr', 'kpi', 'objective', 'outcome']],
  ['wf-calendar', 'Calendar', 'Events · Bookings', 'Calendar', 'workflow', 'calendar', 'blue', 'Scheduled dates, milestones, and time blocks', ['calendar', 'date', 'event', 'schedule', 'booking']],
  ['wf-deadline', 'Deadline', 'Due Date · Cut-Off', 'Deadline', 'workflow', 'hourglass', 'rose', 'Hard completion target or submission cutoff', ['deadline', 'due', 'cutoff', 'urgent', 'target']],
  ['wf-timer', 'Timer / Focus', 'Pomodoro · SLA', 'Timer', 'workflow', 'timer', 'orange', 'Time-boxed focus session or wait interval', ['timer', 'pomodoro', 'duration', 'wait', 'sla']],
  ['wf-recurring', 'Recurring', 'Daily · Weekly · Mo', 'Recurring', 'workflow', 'repeat', 'teal', 'Repeatable cadence task or ceremony', ['recurring', 'weekly', 'daily', 'monthly', 'routine']],
  ['wf-standup', 'Daily Standup', 'Yesterday · Today', 'Standup', 'workflow', 'users', 'cyan', 'Short sync covering progress and blockers', ['standup', 'scrum', 'sync', 'daily', 'huddle']],
  ['wf-planning', 'Planning', 'Estimate · Scope', 'Planning', 'workflow', 'calendar', 'indigo', 'Breaks down work, capacity, and owners', ['planning', 'estimation', 'poker', 'sprint', 'scope']],
  ['wf-review', 'Design Review', 'Critique · Iterate', 'Review', 'workflow', 'info', 'blue', 'Structured walkthrough for feedback and alignment', ['review', 'critique', 'design', 'sync', 'feedback']],
  ['wf-approval', 'Approval', 'Gate · Authorized', 'Approval', 'workflow', 'stamp', 'emerald', 'Formal yes/no approval step in a workflow', ['approval', 'approve', 'signoff', 'gate', 'manager']],
  ['wf-signoff', 'Sign-Off', 'Final Acceptance', 'Sign-Off', 'workflow', 'thumbsup', 'emerald', 'Recorded final acceptance before moving forward', ['signoff', 'accept', 'complete', 'approved', 'done']],
  ['wf-handoff', 'Handoff', 'Owner Transition', 'Handoff', 'workflow', 'handshake', 'amber', 'Clean transfer from one team or phase to next', ['handoff', 'transfer', 'design', 'dev', 'qa']],
  ['wf-blocker', 'Blocker', 'Stopped · Needs Fix', 'Blocker', 'workflow', 'xcircle', 'rose', 'Impediment preventing downstream progress', ['blocker', 'blocked', 'impediment', 'risk', 'stop']],
  ['wf-risk', 'Risk Item', 'Impact · Likelihood', 'Risk', 'workflow', 'alert', 'orange', 'Tracked uncertainty with mitigation plan', ['risk', 'mitigation', 'raid', 'issue', 'plan']],
  ['wf-dependency', 'Dependency', 'Waits On Upstream', 'Dependency', 'workflow', 'pin', 'violet', 'Cross-team or external prerequisite link', ['dependency', 'blocked', 'upstream', 'link', 'plan'], 'dashed'],
  ['wf-question', 'Open Question', 'Needs Clarification', 'Open Question', 'workflow', 'help', 'amber', 'Unresolved item requiring a decision or answer', ['question', 'tbd', 'unknown', 'clarify', 'faq'], 'dashed'],
  ['wf-retro', 'Retrospective', 'Keep · Stop · Try', 'Retro', 'workflow', 'repeat', 'fuchsia', 'Post-cycle reflection to improve team process', ['retro', 'retrospective', 'lessons', 'improve', 'agile']],
  ['wf-launch', 'Launch / Go-Live', 'Ship · Announce', 'Go-Live', 'workflow', 'rocket', 'emerald', 'Coordinated release to end users', ['launch', 'golive', 'ship', 'gtm', 'release']],
  ['wf-wiki', 'Wiki / Docs', 'Notion · Confluence', 'Wiki / Docs', 'workflow', 'book', 'blue', 'Living team knowledge base and handbooks', ['wiki', 'docs', 'notion', 'confluence', 'handbook']],
  ['wf-template', 'Template', 'Reusable Blueprint', 'Template', 'workflow', 'table', 'teal', 'Standardized starting structure for repeated work', ['template', 'blueprint', 'sop', 'boilerplate', 'reuse']],
  ['wf-folder', 'Folder / Space', 'Project Container', 'Folder', 'workflow', 'folder', 'amber', 'Organizes related documents and assets', ['folder', 'directory', 'space', 'drive', 'project']],
  ['wf-attachment', 'Attachment', 'PDF · Assets · Files', 'Attachment', 'workflow', 'paperclip', 'slate', 'Supporting file attached to a card or message', ['attachment', 'file', 'upload', 'pdf', 'asset']],
  ['wf-archive', 'Archive', 'Closed · Read-Only', 'Archive', 'workflow', 'archive', 'slate', 'Retained historical record no longer active', ['archive', 'closed', 'deprecated', 'history', 'cold'], 'dashed'],
  ['wf-favorite', 'Priority / Star', 'Key Focus Item', 'Starred', 'workflow', 'star', 'amber', 'Highlighted high-value or pinned work item', ['star', 'favorite', 'priority', 'important', 'p1']],
  ['wf-pause', 'On Hold', 'Paused · Deferred', 'On Hold', 'workflow', 'pause', 'slate', 'Work temporarily paused pending resources', ['hold', 'pause', 'defer', 'icebox', 'parked'], 'dashed'],
  ['wf-complete', 'Done / Shipped', 'Outcome Achieved', 'Done', 'workflow', 'checkcircle', 'emerald', 'Completed workflow item or milestone', ['done', 'complete', 'closed', 'shipped', 'finished']],
  ['wf-bookmark', 'Reference', 'Saved Link · Source', 'Reference', 'workflow', 'bookmark', 'cyan', 'Helpful reference doc, spec, or external link', ['bookmark', 'reference', 'source', 'link', 'citation']],

  // Business, People & Operations (40)
  ['biz-team', 'Team / Squad', 'Cross-Functional', 'Team / Squad', 'business', 'users', 'blue', 'Group of collaborators owning a product area', ['team', 'squad', 'pod', 'people', 'group']],
  ['biz-stakeholder', 'Stakeholder', 'Sponsor · Exec', 'Stakeholder', 'business', 'briefcase', 'indigo', 'Decision maker or sponsor invested in outcome', ['stakeholder', 'exec', 'sponsor', 'leadership', 'vp']],
  ['biz-customer', 'Customer', 'Buyer · End User', 'Customer', 'business', 'star', 'emerald', 'Paying account or organization using product', ['customer', 'buyer', 'client', 'account', 'user']],
  ['biz-partner', 'Partner', 'Integration · Channel', 'Partner', 'business', 'handshake', 'teal', 'External alliance or co-delivery organization', ['partner', 'alliance', 'channel', 'reseller', 'vendor']],
  ['biz-vendor', 'Vendor / 3rd Pty', 'SaaS · Supplier', 'Vendor', 'business', 'building', 'slate', 'External software or service supplier', ['vendor', 'supplier', 'saas', 'third party', 'procure']],
  ['biz-org', 'Organization', 'Company · Dept', 'Organization', 'business', 'building', 'indigo', 'Top-level company, business unit, or department', ['company', 'org', 'department', 'enterprise', 'hq']],
  ['biz-hiring', 'Hiring / Role', 'Open Req · Sourcing', 'Hiring', 'business', 'userplus', 'blue', 'Recruiting pipeline and candidate sourcing', ['hiring', 'recruiting', 'hr', 'talent', 'candidate']],
  ['biz-interview', 'Interview', 'Screen · Panel · Offer', 'Interview', 'business', 'chat', 'cyan', 'Structured candidate evaluation step', ['interview', 'hr', 'screen', 'offer', 'hiring']],
  ['biz-onboarding', 'Onboarding', 'Day 1 · Setup · Guide', 'Onboarding', 'business', 'graduation', 'emerald', 'New employee or customer activation flow', ['onboarding', 'activation', 'welcome', 'setup', 'day1']],
  ['biz-training', 'Training / LMS', 'Workshop · Course', 'Training', 'business', 'graduation', 'violet', 'Skill enablement, courses & certifications', ['training', 'workshop', 'course', 'lms', 'learn']],
  ['biz-presentation', 'Presentation', 'Slide Deck · Demo', 'Presentation', 'business', 'presentation', 'fuchsia', 'Executive readout, pitch deck, or town hall', ['slides', 'deck', 'presentation', 'demo', 'pitch']],
  ['biz-meeting', 'Meeting', 'Agenda · Notes', 'Meeting', 'business', 'calendar', 'blue', 'Scheduled sync with agenda and action items', ['meeting', 'agenda', 'notes', 'sync', 'call']],
  ['biz-video-call', 'Video Call', 'Zoom · Meet · Teams', 'Video Call', 'business', 'video', 'cyan', 'Remote video conferencing or screen share', ['zoom', 'meet', 'teams', 'video', 'call', 'remote']],
  ['biz-phone-call', 'Phone Call', 'Voice · Hotline', 'Phone Call', 'business', 'phone', 'teal', 'Direct voice call or escalation line', ['phone', 'voice', 'call', 'sales', 'support']],
  ['biz-email', 'Email', 'Notice · Thread', 'Email', 'business', 'mail', 'blue', 'Written email communication or campaign', ['email', 'mail', 'thread', 'newsletter', 'outreach']],
  ['biz-inbox', 'Shared Inbox', 'Triage · Queue', 'Shared Inbox', 'business', 'inbox', 'slate', 'Centralized incoming mail or request queue', ['inbox', 'triage', 'requests', 'intake', 'mail']],
  ['biz-send', 'Campaign Send', 'Broadcast · Drip', 'Broadcast', 'business', 'send', 'orange', 'Scheduled outreach, newsletter, or drip flow', ['campaign', 'drip', 'send', 'marketing', 'email']],
  ['biz-chat', 'Team Chat', 'Slack · Discord · DM', 'Team Chat', 'business', 'chat', 'violet', 'Real-time workspace messaging channels', ['slack', 'discord', 'teams', 'chat', 'dm']],
  ['biz-announce', 'Announcement', 'Launch · All-Hands', 'Announce', 'business', 'megaphone', 'amber', 'Wide broadcast to customers or internal org', ['announcement', 'megaphone', 'changelog', 'comms', 'pr']],
  ['biz-feedback', 'Feedback', 'Input · Sentiment', 'Feedback', 'business', 'thumbsup', 'teal', 'Customer or peer feedback collected for review', ['feedback', 'comment', 'review', 'voice', 'ux']],
  ['biz-survey', 'Survey / NPS', 'Score · Responses', 'Survey / NPS', 'business', 'checklist', 'indigo', 'Structured questionnaire for quantitative insight', ['survey', 'nps', 'csat', 'form', 'typeform']],
  ['biz-support', 'Support Agent', 'Helpdesk · Tier 1/2', 'Support', 'business', 'lifebuoy', 'emerald', 'Customer support desk and issue resolution', ['support', 'helpdesk', 'zendesk', 'intercom', 'cs']],
  ['biz-ticket', 'Support Ticket', 'Case · Priority', 'Ticket', 'business', 'ticket', 'orange', 'Tracked customer request or incident case', ['ticket', 'case', 'zendesk', 'freshdesk', 'support']],
  ['biz-escalation', 'Escalation', 'Tier 3 · Exec Path', 'Escalation', 'business', 'alert', 'rose', 'Elevates unresolved issues to senior owners', ['escalation', 'urgent', 'tier3', 'sla', 'support']],
  ['biz-crm', 'CRM / Accounts', 'HubSpot · Salesforce', 'CRM', 'business', 'briefcase', 'blue', 'System of record for leads and customer accounts', ['crm', 'salesforce', 'hubspot', 'leads', 'pipeline']],
  ['biz-funnel', 'Sales Funnel', 'Lead → SQL → Closed', 'Sales Funnel', 'business', 'filter', 'violet', 'Conversion stages from visitor to paying buyer', ['funnel', 'conversion', 'leads', 'mql', 'sql', 'growth']],
  ['biz-pricing', 'Pricing / Plan', 'Tier · Seat · Usage', 'Pricing', 'business', 'tag', 'amber', 'Subscription plans, tiers, and metering rules', ['pricing', 'tier', 'subscription', 'saas', 'usage']],
  ['biz-checkout', 'Checkout / Pay', 'Stripe · Card · ACH', 'Payment', 'business', 'card', 'emerald', 'Card, bank, or wallet payment capture flow', ['payment', 'stripe', 'checkout', 'card', 'billing']],
  ['biz-wallet', 'Wallet / Balance', 'Credits · Ledger', 'Wallet', 'business', 'wallet', 'teal', 'Customer credits, payouts, or account balance', ['wallet', 'credits', 'payout', 'ledger', 'balance']],
  ['biz-invoice', 'Invoice', 'Bill · Net-30 · Tax', 'Invoice', 'business', 'receipt', 'blue', 'Generated invoice with tax and payment terms', ['invoice', 'billing', 'ar', 'tax', 'pdf']],
  ['biz-receipt', 'Receipt', 'Paid · Proof', 'Receipt', 'business', 'receipt', 'emerald', 'Confirmation of completed financial transaction', ['receipt', 'paid', 'confirmation', 'expense']],
  ['biz-budget', 'Budget / Plan', 'CapEx · OpEx · Q4', 'Budget', 'business', 'calculator', 'slate', 'Department spend allocation and forecasting', ['budget', 'finance', 'forecast', 'opex', 'capex']],
  ['biz-revenue', 'Revenue / ARR', 'MRR · Churn · LTV', 'Revenue / ARR', 'business', 'linechart', 'emerald', 'Recurring revenue, growth, and retention KPIs', ['revenue', 'arr', 'mrr', 'churn', 'ltv', 'cac']],
  ['biz-kpi', 'KPI Report', 'Scorecard · Metrics', 'KPI Report', 'business', 'piechart', 'indigo', 'Executive business performance summary', ['kpi', 'metrics', 'scorecard', 'bi', 'report']],
  ['biz-contract', 'Contract / MSA', 'Redline · eSign', 'Contract', 'business', 'stamp', 'slate', 'Customer or vendor agreement awaiting signature', ['contract', 'msa', 'docusign', 'nda', 'sow']],
  ['biz-legal', 'Legal Review', 'Terms · IP · Liability', 'Legal Review', 'business', 'scale', 'violet', 'Counsel review for terms, IP, and exposure', ['legal', 'counsel', 'tos', 'ip', 'privacy']],
  ['biz-compliance', 'Compliance', 'SOC2 · ISO · GDPR', 'Compliance', 'business', 'shieldcheck', 'emerald', 'Regulatory readiness and control attestation', ['compliance', 'soc2', 'iso27001', 'gdpr', 'hipaa']],
  ['biz-qr-check', 'QR / Check-In', 'Scan · Pass · ID', 'QR / Scan', 'business', 'qrcode', 'cyan', 'Physical-to-digital scan, badge, or check-in', ['qr', 'barcode', 'checkin', 'badge', 'ticket']],
  ['biz-expense', 'Expense / Cost', 'Approve · Reimburse', 'Expense', 'business', 'dollar', 'orange', 'Team spend submission and reimbursement flow', ['expense', 'cost', 'reimburse', 'finance', 'receipt']],
  ['biz-archive-rec', 'Record Retention', 'Tax · Legal Hold', 'Records', 'business', 'folder', 'slate', 'Long-term business record retention policy', ['retention', 'records', 'tax', 'legal hold', 'archive'], 'dashed']
]

SYSTEM_DESIGN_BLOCKS.push(...expandBlocks(EXTRA_SYSTEM_DESIGN_BLOCKS))

/**
 * Draws a crisp, compact Eraser-style vector glyph inside a 34×34 icon tile.
 */
function buildIconPrimitives(
  icon: SystemDesignIconKey,
  prefix: string,
  tx: number,
  ty: number,
  color: string,
  groupIds: string[]
): SystemDesignSkeleton[] {
  const ln = (
    suffix: string,
    pts: [number, number][],
    sw = 1.6,
    offsetX = 0,
    offsetY = 0
  ): SkeletonLine => {
    const xs = pts.map((p) => p[0])
    const ys = pts.map((p) => p[1])
    return {
      id: `${prefix}-ico-${suffix}`,
      type: 'line',
      x: tx + offsetX,
      y: ty + offsetY,
      width: Math.max(...xs) - Math.min(...xs),
      height: Math.max(...ys) - Math.min(...ys),
      points: pts,
      strokeColor: color,
      strokeWidth: sw,
      roughness: 0,
      roundness: null,
      groupIds
    }
  }

  const rc = (
    suffix: string,
    ox: number,
    oy: number,
    w: number,
    h: number,
    fill = 'transparent',
    sw = 1.5,
    round = false
  ): SkeletonShape => ({
    id: `${prefix}-ico-${suffix}`,
    type: 'rectangle',
    x: tx + ox,
    y: ty + oy,
    width: w,
    height: h,
    strokeColor: color,
    backgroundColor: fill,
    fillStyle: 'solid',
    strokeWidth: sw,
    roughness: 0,
    roundness: round ? { type: 3 } : null,
    groupIds
  })

  const el = (
    suffix: string,
    ox: number,
    oy: number,
    w: number,
    h: number,
    fill = 'transparent',
    sw = 1.5
  ): SkeletonShape => ({
    id: `${prefix}-ico-${suffix}`,
    type: 'ellipse',
    x: tx + ox,
    y: ty + oy,
    width: w,
    height: h,
    strokeColor: color,
    backgroundColor: fill,
    fillStyle: 'solid',
    strokeWidth: sw,
    roughness: 0,
    groupIds
  })

  switch (icon) {
    case 'user':
      return [
        el('h', 12, 8, 10, 10),
        ln('b', [[0, 6], [2, 0], [14, 0], [16, 6]], 1.6, 9, 20)
      ]
    case 'web':
    case 'spa':
    case 'ssr':
      return [
        rc('f', 8, 9, 18, 16, 'transparent', 1.5, true),
        ln('bar', [[0, 0], [18, 0]], 1.4, 8, 14),
        ...(icon === 'ssr' ? [ln('s', [[0, 0], [4, 4], [0, 8]], 1.4, 15, 15.5)] : [])
      ]
    case 'state':
      return [
        el('c', 9, 9, 16, 16),
        el('d', 14.5, 14.5, 5, 5, color, 1)
      ]
    case 'ui':
    case 'k8s':
      return [
        rc('b1', 9, 9, 7, 7, 'transparent', 1.4),
        rc('b2', 18, 9, 7, 7, 'transparent', 1.4),
        rc('b3', 9, 18, 7, 7, 'transparent', 1.4),
        rc('b4', 18, 18, 7, 7, 'transparent', 1.4)
      ]
    case 'cdn':
      return [
        el('g', 8, 8, 18, 18),
        el('m', 13, 8, 8, 18, 'transparent', 1.3),
        ln('eq', [[0, 0], [18, 0]], 1.3, 8, 17)
      ]
    case 'pwa':
      return [
        rc('f', 8, 10, 18, 14, 'transparent', 1.5, true),
        ln('b', [[4, 0], [0, 5], [4, 5], [2, 9]], 1.5, 15, 12.5)
      ]
    case 'mobile':
    case 'apple':
    case 'android':
      return [
        rc('p', 11, 7, 12, 20, 'transparent', 1.5, true),
        ln('h', [[0, 0], [4, 0]], 1.6, 15, 23.5)
      ]
    case 'bell':
      return [
        ln('b', [[0, 10], [2, 2], [7, 0], [12, 2], [14, 10], [0, 10]], 1.5, 10, 10),
        ln('c', [[0, 0], [4, 0]], 1.8, 15, 23)
      ]
    case 'sync':
    case 'cicd':
      return [
        ln('t', [[0, 4], [4, 0], [12, 0], [15, 3]], 1.5, 9.5, 10),
        ln('b', [[15, 0], [11, 4], [3, 4], [0, 1]], 1.5, 9.5, 19),
        el('d1', 9, 13, 3, 3, color, 1),
        el('d2', 22, 18, 3, 3, color, 1)
      ]
    case 'link':
      return [
        rc('l', 8, 13, 10, 8, 'transparent', 1.5, true),
        rc('r', 16, 13, 10, 8, 'transparent', 1.5, true)
      ]
    case 'lb':
      return [
        ln('in', [[0, 0], [6, 0]], 1.6, 7, 17),
        ln('top', [[0, 0], [4, -6], [10, -6]], 1.5, 13, 17),
        ln('mid', [[0, 0], [10, 0]], 1.5, 13, 17),
        ln('bot', [[0, 0], [4, 6], [10, 6]], 1.5, 13, 17)
      ]
    case 'nginx':
      return [
        ln('hex', [[8, 0], [16, 4.5], [16, 13.5], [8, 18], [0, 13.5], [0, 4.5], [8, 0]], 1.4, 9, 8),
        ln('n', [[0, 7], [0, 0], [6, 7], [6, 0]], 1.6, 14, 13.5)
      ]
    case 'proxy':
      return [
        rc('m', 14, 9, 6, 16, 'transparent', 1.5, true),
        ln('in', [[0, 0], [6, 0]], 1.6, 7, 17),
        ln('out', [[0, 0], [6, 0]], 1.6, 20, 17),
        ln('ah', [[0, -2.5], [3, 0], [0, 2.5]], 1.4, 24, 17)
      ]
    case 'gateway':
      return [
        rc('l', 8, 9, 5, 16, 'transparent', 1.5),
        rc('r', 21, 9, 5, 16, 'transparent', 1.5),
        ln('c', [[0, 0], [8, 0]], 1.6, 13, 17)
      ]
    case 'server':
    case 'service':
      return [
        rc('s1', 8, 9, 18, 7, 'transparent', 1.4, true),
        rc('s2', 8, 18, 18, 7, 'transparent', 1.4, true),
        el('d1', 11, 11.5, 2, 2, color, 1),
        el('d2', 11, 20.5, 2, 2, color, 1)
      ]
    case 'api':
      return [
        ln('l', [[4, 0], [0, 0], [0, 14], [4, 14]], 1.6, 10, 10),
        ln('r', [[0, 0], [4, 0], [4, 14], [0, 14]], 1.6, 20, 10),
        ln('m', [[0, 8], [4, 0]], 1.4, 15, 13)
      ]
    case 'graphql':
      return [
        ln('h', [[7, 0], [14, 4], [14, 12], [7, 16], [0, 12], [0, 4], [7, 0]], 1.5, 10, 9),
        el('c', 15, 15, 4, 4, color, 1)
      ]
    case 'grpc':
    case 'realtime':
      return [
        ln('t', [[0, 0], [16, 0]], 1.6, 9, 13),
        ln('ta', [[0, 0], [4, -3]], 1.5, 21, 13),
        ln('b', [[16, 0], [0, 0]], 1.6, 9, 21),
        ln('ba', [[4, 0], [0, 3]], 1.5, 9, 21)
      ]
    case 'worker':
    case 'serverless':
      return [
        rc('b', 9, 9, 16, 16, 'transparent', 1.5, true),
        ln('bolt', [[4, 0], [0, 5], [4, 5], [2, 10]], 1.6, 14, 12)
      ]
    case 'clock':
      return [
        el('c', 8, 8, 18, 18),
        ln('h', [[0, 0], [0, 6], [4, 8]], 1.6, 17, 12)
      ]
    case 'ai':
      return [
        ln('s', [
          [9, 0],
          [11.5, 6.5],
          [18, 9],
          [11.5, 11.5],
          [9, 18],
          [6.5, 11.5],
          [0, 9],
          [6.5, 6.5],
          [9, 0]
        ], 1.5, 8, 8)
      ]
    case 'agent':
      return [
        rc('h', 9, 12, 16, 13, 'transparent', 1.5, true),
        ln('a', [[0, 0], [0, 4]], 1.5, 17, 8),
        el('e1', 12.5, 16.5, 2.5, 2.5, color, 1),
        el('e2', 19, 16.5, 2.5, 2.5, color, 1)
      ]
    case 'rag':
    case 'embed':
      return [
        ln('b1', [[0, 0], [16, 0]], 1.6, 9, 11),
        ln('b2', [[0, 0], [11, 0]], 1.6, 9, 16),
        ln('b3', [[0, 0], [14, 0]], 1.6, 9, 21),
        el('d', 21.5, 14.5, 4, 4, color, 1)
      ]
    case 'vector':
      return [
        ln('l1', [[0, 10], [8, 0], [16, 8]], 1.3, 9, 10),
        ln('l2', [[0, 0], [16, 2]], 1.3, 9, 20),
        el('n1', 7, 18, 4.5, 4.5, color, 1),
        el('n2', 15, 8, 4.5, 4.5, color, 1),
        el('n3', 23, 16, 4.5, 4.5, color, 1)
      ]
    case 'gpu':
      return [
        rc('c', 10, 10, 14, 14, 'transparent', 1.5, true),
        rc('i', 14, 14, 6, 6, color, 1),
        ln('p1', [[0, 0], [0, 3]], 1.4, 14, 7),
        ln('p2', [[0, 0], [0, 3]], 1.4, 20, 7),
        ln('p3', [[0, 0], [0, 3]], 1.4, 14, 24),
        ln('p4', [[0, 0], [0, 3]], 1.4, 20, 24)
      ]
    case 'tools':
      return [
        rc('a', 9, 9, 7, 7, 'transparent', 1.5, true),
        ln('l', [[0, 0], [9, 9]], 1.7, 15, 15),
        el('d', 20, 20, 5, 5, color, 1)
      ]
    case 'prompt':
      return [
        rc('b', 8, 9, 18, 13, 'transparent', 1.5, true),
        ln('t', [[0, 0], [3, 4], [7, 0]], 1.4, 11, 22),
        ln('l1', [[0, 0], [10, 0]], 1.4, 12, 13.5),
        ln('l2', [[0, 0], [7, 0]], 1.4, 12, 17.5)
      ]
    case 'memory':
      return [
        rc('m', 10, 9, 14, 16, 'transparent', 1.5, true),
        ln('s1', [[0, 0], [8, 0]], 1.4, 13, 14),
        ln('s2', [[0, 0], [8, 0]], 1.4, 13, 18),
        ln('s3', [[0, 0], [5, 0]], 1.4, 13, 22)
      ]
    case 'docling':
      return [
        rc('p', 10, 8, 14, 18, 'transparent', 1.5, true),
        ln('l1', [[0, 0], [8, 0]], 1.4, 13, 13),
        ln('l2', [[0, 0], [8, 0]], 1.4, 13, 17),
        ln('l3', [[0, 0], [5, 0]], 1.4, 13, 21)
      ]
    case 'graph':
      return [
        ln('e1', [[0, 10], [8, 0]], 1.4, 10, 11),
        ln('e2', [[8, 0], [14, 11]], 1.4, 10, 11),
        ln('e3', [[0, 10], [14, 11]], 1.4, 10, 11),
        el('a', 7.5, 19, 5, 5, color, 1),
        el('b', 15.5, 8, 5, 5, color, 1),
        el('c', 21.5, 19, 5, 5, color, 1)
      ]
    case 'audio':
      return [
        ln('w1', [[0, 4], [0, 0]], 1.8, 10, 15),
        ln('w2', [[0, 12], [0, 0]], 1.8, 14.5, 11),
        ln('w3', [[0, 8], [0, 0]], 1.8, 19, 13),
        ln('w4', [[0, 14], [0, 0]], 1.8, 23.5, 10)
      ]
    case 'vision':
      return [
        ln('e', [[0, 6], [4.5, 1], [13.5, 1], [18, 6], [13.5, 11], [4.5, 11], [0, 6]], 1.5, 8, 11),
        el('p', 14.5, 14.5, 5, 5, color, 1)
      ]
    case 'registry':
      return [
        rc('r1', 9, 9, 16, 7, 'transparent', 1.4, true),
        rc('r2', 9, 18, 16, 7, 'transparent', 1.4, true),
        ln('t1', [[0, 0], [6, 0]], 1.4, 13, 12.5),
        ln('t2', [[0, 0], [4, 0]], 1.4, 13, 21.5)
      ]
    case 'hitl':
      return [
        el('h', 10, 8, 8, 8),
        ln('b', [[0, 5], [2, 0], [10, 0], [12, 5]], 1.5, 8, 19),
        ln('ck', [[0, 3], [2.5, 6], [7, 0]], 1.7, 19, 14)
      ]
    case 'sql':
    case 'nosql':
      return [
        ln('l', [[0, 0], [0, 12]], 1.5, 9, 11),
        ln('r', [[0, 0], [0, 12]], 1.5, 25, 11),
        ln('b', [[0, 0], [4, 2.5], [12, 2.5], [16, 0]], 1.5, 9, 22),
        el('top', 9, 8, 16, 6, '#ffffff', 1.5)
      ]
    case 'cache':
      return [
        ln('z', [[6, 0], [0, 9], [5, 9], [3, 17], [10, 7], [5, 7], [6, 0]], 1.6, 12, 8.5)
      ]
    case 'storage':
    case 'warehouse':
      return [
        ln('l1', [[0, 3], [8, 0], [16, 3], [8, 6], [0, 3]], 1.5, 9, 9),
        ln('l2', [[0, 0], [8, 3], [16, 0]], 1.5, 9, 17),
        ln('l3', [[0, 0], [8, 3], [16, 0]], 1.5, 9, 22)
      ]
    case 'search':
      return [
        el('c', 9, 9, 12, 12),
        ln('h', [[0, 0], [5, 5]], 1.8, 19.5, 19.5)
      ]
    case 'timeseries':
      return [
        ln('ax', [[0, 0], [0, 16], [17, 16]], 1.4, 9, 9),
        ln('w', [[0, 10], [4, 5], [8, 9], [13, 1], [16, 4]], 1.6, 10, 11)
      ]
    case 'queue':
      return [
        rc('q', 8, 11, 18, 12, 'transparent', 1.5, true),
        ln('v1', [[0, 0], [0, 12]], 1.4, 14, 11),
        ln('v2', [[0, 0], [0, 12]], 1.4, 20, 11)
      ]
    case 'bus':
    case 'cdc':
      return [
        ln('p1', [[0, 0], [18, 0]], 1.6, 8, 12),
        ln('p2', [[0, 0], [18, 0]], 1.6, 8, 17),
        ln('p3', [[0, 0], [18, 0]], 1.6, 8, 22)
      ]
    case 'pubsub':
      return [
        el('c', 9, 14, 6, 6, color, 1),
        ln('t', [[0, 0], [9, -5]], 1.5, 15, 15),
        ln('m', [[0, 0], [9, 0]], 1.5, 15, 17),
        ln('b', [[0, 0], [9, 5]], 1.5, 15, 19)
      ]
    case 'dlq':
      return [
        rc('q', 8, 11, 18, 12, 'transparent', 1.5, true),
        ln('x1', [[0, 0], [6, 6]], 1.6, 14, 14),
        ln('x2', [[6, 0], [0, 6]], 1.6, 14, 14)
      ]
    case 'webhook':
      return [
        el('a', 9, 17, 6, 6),
        el('b', 19, 17, 6, 6),
        ln('h', [[0, 8], [5, 0], [10, 8]], 1.5, 12, 9)
      ]
    case 'docker':
      return [
        rc('b1', 9, 15, 5, 5, 'transparent', 1.3),
        rc('b2', 15, 15, 5, 5, 'transparent', 1.3),
        rc('b3', 15, 9, 5, 5, 'transparent', 1.3),
        ln('base', [[0, 0], [18, 0], [15, 5], [3, 5], [0, 0]], 1.4, 8, 20)
      ]
    case 'auth':
    case 'vault':
      return [
        rc('b', 10, 16, 14, 10, 'transparent', 1.5, true),
        ln('sh', [[0, 6], [0, 2], [2, 0], [6, 0], [8, 2], [8, 6]], 1.5, 13, 10)
      ]
    case 'waf':
      return [
        ln('sh', [[8, 0], [16, 3], [15, 11], [8, 16], [1, 11], [0, 3], [8, 0]], 1.6, 9, 9)
      ]
    case 'dns':
      return [
        el('r', 8, 8, 18, 18),
        ln('v', [[0, 0], [0, 18]], 1.3, 17, 8),
        ln('h', [[0, 0], [18, 0]], 1.3, 8, 17)
      ]
    case 'metrics':
      return [
        ln('b1', [[0, 6], [0, 0]], 2.2, 11, 18),
        ln('b2', [[0, 11], [0, 0]], 2.2, 17, 13),
        ln('b3', [[0, 15], [0, 0]], 2.2, 23, 9)
      ]
    case 'external':
      return [
        rc('f', 9, 10, 15, 15, 'transparent', 1.4, true),
        ln('a', [[0, 7], [7, 0]], 1.6, 17, 9),
        ln('ah', [[0, 0], [4, 0], [4, 4]], 1.6, 20, 9)
      ]
    case 'flag':
      return [
        ln('p', [[0, 0], [0, 18]], 1.6, 11, 8),
        ln('f', [[0, 0], [13, 2], [10, 6], [13, 10], [0, 10]], 1.5, 11, 8)
      ]
    case 'code':
    case 'brackets':
      return [
        ln('l', [[5, 0], [0, 6], [5, 12]], 1.6, 8, 11),
        ln('r', [[0, 0], [5, 6], [0, 12]], 1.6, 21, 11),
        ln('s', [[3, 0], [0, 12]], 1.4, 15.5, 11)
      ]
    case 'terminal':
    case 'ssh':
      return [
        rc('f', 8, 9, 18, 16, 'transparent', 1.4, true),
        ln('p', [[0, 0], [4, 3.5], [0, 7]], 1.6, 12, 13.5),
        ln('u', [[0, 0], [5, 0]], 1.6, 18, 20.5)
      ]
    case 'filecode':
    case 'book':
      return [
        rc('p', 9, 8, 16, 18, 'transparent', 1.4, true),
        ln('l1', [[0, 0], [9, 0]], 1.4, 12.5, 13),
        ln('l2', [[0, 0], [9, 0]], 1.4, 12.5, 17),
        ln('l3', [[0, 0], [6, 0]], 1.4, 12.5, 21)
      ]
    case 'binary':
      return [
        el('a', 9, 9, 6, 8),
        ln('b', [[0, 0], [0, 8]], 1.6, 21, 9),
        ln('c', [[0, 0], [0, 8]], 1.6, 12, 18),
        el('d', 18, 18, 6, 8)
      ]
    case 'regex':
      return [
        el('d', 9, 19, 4, 4, color, 1),
        ln('a1', [[0, 5], [10, 5]], 1.5, 15, 10),
        ln('a2', [[5, 0], [5, 10]], 1.5, 15, 10),
        ln('a3', [[1.5, 1.5], [8.5, 8.5]], 1.4, 15, 10)
      ]
    case 'bug':
      return [
        el('b', 11, 11, 12, 14),
        ln('h', [[0, 0], [8, 0]], 1.5, 13, 11),
        ln('l1', [[0, 0], [3, 0]], 1.4, 8, 16),
        ln('l2', [[0, 0], [3, 0]], 1.4, 23, 16),
        ln('l3', [[0, 0], [3, 0]], 1.4, 8, 21),
        ln('l4', [[0, 0], [3, 0]], 1.4, 23, 21)
      ]
    case 'func':
      return [
        ln('f', [[6, 0], [3, 0], [2, 16], [0, 16]], 1.7, 13, 9),
        ln('b', [[0, 0], [8, 0]], 1.6, 12, 16)
      ]
    case 'pkg':
    case 'archive':
      return [
        rc('b', 9, 12, 16, 13, 'transparent', 1.4, true),
        rc('t', 8, 8, 18, 5, 'transparent', 1.4, true),
        ln('h', [[0, 0], [6, 0]], 1.5, 14, 17.5)
      ]
    case 'hammer':
      return [
        rc('hd', 10, 8, 13, 6, 'transparent', 1.4, true),
        ln('st', [[0, 0], [0, 13]], 1.9, 16.5, 14)
      ]
    case 'settings':
      return [
        el('o', 9, 9, 16, 16),
        el('i', 14, 14, 6, 6)
      ]
    case 'sliders':
      return [
        ln('l1', [[0, 0], [16, 0]], 1.4, 9, 11),
        ln('l2', [[0, 0], [16, 0]], 1.4, 9, 17),
        ln('l3', [[0, 0], [16, 0]], 1.4, 9, 23),
        el('k1', 12, 9, 4, 4, color, 1),
        el('k2', 19, 15, 4, 4, color, 1),
        el('k3', 14, 21, 4, 4, color, 1)
      ]
    case 'layers3':
      return [
        ln('t', [[8, 0], [16, 4], [8, 8], [0, 4], [8, 0]], 1.4, 9, 8),
        ln('m', [[0, 0], [8, 4], [16, 0]], 1.4, 9, 16),
        ln('b', [[0, 0], [8, 4], [16, 0]], 1.4, 9, 21)
      ]
    case 'puzzle':
      return [
        rc('a', 9, 9, 9, 9, 'transparent', 1.4),
        rc('b', 16, 16, 9, 9, 'transparent', 1.4)
      ]
    case 'keyboard':
      return [
        rc('f', 7, 11, 20, 12, 'transparent', 1.4, true),
        ln('r1', [[0, 0], [12, 0]], 1.6, 11, 15),
        ln('r2', [[0, 0], [8, 0]], 1.6, 13, 19.5)
      ]
    case 'monitor':
    case 'presentation':
      return [
        rc('s', 8, 9, 18, 13, 'transparent', 1.4, true),
        ln('st', [[0, 0], [0, 3]], 1.5, 17, 22),
        ln('ba', [[0, 0], [10, 0]], 1.5, 12, 25)
      ]
    case 'laptop':
      return [
        rc('s', 9, 9, 16, 11, 'transparent', 1.4, true),
        ln('b', [[0, 0], [20, 0]], 1.8, 7, 23)
      ]
    case 'usb':
    case 'cable':
      return [
        rc('p', 12, 13, 10, 12, 'transparent', 1.4, true),
        ln('l', [[0, 0], [0, 5]], 1.6, 15, 8),
        ln('r', [[0, 0], [0, 5]], 1.6, 19, 8)
      ]
    case 'circuit':
    case 'ram':
      return [
        rc('c', 10, 10, 14, 14, 'transparent', 1.4, true),
        rc('i', 14, 14, 6, 6, 'transparent', 1.2),
        ln('p1', [[0, 0], [0, 3]], 1.4, 14, 7),
        ln('p2', [[0, 0], [0, 3]], 1.4, 20, 7),
        ln('p3', [[0, 0], [0, 3]], 1.4, 14, 24),
        ln('p4', [[0, 0], [0, 3]], 1.4, 20, 24)
      ]
    case 'gitcommit':
      return [
        ln('l', [[0, 0], [18, 0]], 1.6, 8, 17),
        el('c', 13, 13, 8, 8, '#ffffff', 1.6)
      ]
    case 'gitpr':
      return [
        el('a', 9, 9, 5, 5),
        el('b', 9, 20, 5, 5),
        el('c', 20, 20, 5, 5),
        ln('v', [[0, 0], [0, 6]], 1.4, 11.5, 14),
        ln('r', [[0, 0], [6, 0], [6, 8]], 1.4, 16, 12)
      ]
    case 'gitmerge':
      return [
        el('a', 9, 9, 5, 5),
        el('b', 9, 20, 5, 5),
        el('c', 20, 15, 5, 5),
        ln('v', [[0, 0], [0, 6]], 1.4, 11.5, 14),
        ln('m', [[0, 0], [6, 4]], 1.4, 14, 12)
      ]
    case 'gitcompare':
      return [
        ln('t', [[0, 0], [14, 0]], 1.6, 10, 13),
        ln('b', [[14, 0], [0, 0]], 1.6, 10, 21),
        el('d1', 9, 11, 4, 4, color, 1),
        el('d2', 21, 19, 4, 4, color, 1)
      ]
    case 'tag':
      return [
        ln('t', [[0, 7], [7, 0], [16, 0], [16, 9], [9, 16], [0, 7]], 1.5, 9, 9),
        el('h', 19, 12, 3, 3, color, 1)
      ]
    case 'history':
    case 'rollback':
    case 'repeat':
      return [
        el('c', 9, 9, 16, 16),
        ln('h', [[0, 0], [0, 5], [4, 7]], 1.5, 17, 13),
        ln('a', [[0, 0], [4, 0], [4, 4]], 1.4, 9, 9)
      ]
    case 'rocket':
      return [
        ln('b', [[7, 0], [13, 8], [13, 16], [1, 16], [1, 8], [7, 0]], 1.5, 10, 8),
        el('w', 15, 14, 4, 4)
      ]
    case 'filter':
      return [
        ln('f', [[0, 0], [18, 0], [11, 9], [11, 16], [7, 14], [7, 9], [0, 0]], 1.5, 8, 9)
      ]
    case 'testtube':
    case 'flask':
    case 'microscope':
      return [
        ln('t', [[0, 0], [8, 0]], 1.6, 13, 9),
        ln('b', [[2, 0], [2, 6], [0, 15], [12, 15], [10, 6], [10, 0]], 1.5, 11, 9),
        ln('l', [[0, 0], [9, 0]], 1.5, 12.5, 19)
      ]
    case 'gauge':
      return [
        ln('a', [[0, 10], [3, 3], [9, 0], [15, 3], [18, 10]], 1.6, 8, 11),
        ln('n', [[0, 7], [6, 0]], 1.7, 17, 14),
        el('c', 15, 19, 4, 4, color, 1)
      ]
    case 'shieldcheck':
    case 'shieldalert':
    case 'shieldban':
      return [
        ln('sh', [[8, 0], [16, 3], [15, 11], [8, 16], [1, 11], [0, 3], [8, 0]], 1.5, 9, 9),
        ln('in', icon === 'shieldcheck' ? [[0, 3], [2.5, 6], [7, 0]] : [[0, 0], [0, 6]], 1.6, icon === 'shieldcheck' ? 13.5 : 17, 13.5)
      ]
    case 'fingerprint':
    case 'scan':
      return [
        el('o', 9, 9, 16, 16),
        el('m', 12.5, 12.5, 9, 9),
        el('i', 15.5, 15.5, 3, 3, color, 1)
      ]
    case 'key':
      return [
        el('h', 8, 12, 9, 9),
        ln('s', [[0, 0], [9, 0], [9, 4]], 1.6, 17, 16.5),
        ln('t', [[0, 0], [0, 3]], 1.5, 22.5, 16.5)
      ]
    case 'router':
    case 'wifi':
      return [
        rc('b', 8, 17, 18, 7, 'transparent', 1.5, true),
        ln('w1', [[0, 4], [6, 0], [12, 4]], 1.4, 11, 9),
        ln('w2', [[0, 2], [3, 0], [6, 2]], 1.4, 14, 12.5),
        el('d', 11, 19.5, 2, 2, color, 1)
      ]
    case 'lockopen':
      return [
        rc('b', 10, 16, 14, 10, 'transparent', 1.5, true),
        ln('sh', [[0, 6], [0, 2], [2, 0], [6, 0], [8, 2]], 1.5, 13, 10)
      ]
    case 'siren':
      return [
        ln('d', [[0, 10], [2, 2], [10, 2], [12, 10], [0, 10]], 1.5, 11, 12),
        ln('r1', [[0, 3], [0, 0]], 1.5, 17, 8),
        ln('r2', [[0, 2], [3, 0]], 1.4, 22, 9),
        ln('r3', [[3, 2], [0, 0]], 1.4, 9, 9)
      ]
    case 'heartpulse':
      return [
        ln('w', [[0, 6], [4, 6], [7, 0], [10, 12], [13, 6], [18, 6]], 1.7, 8, 11)
      ]
    case 'target':
    case 'crosshair':
    case 'radar':
      return [
        el('o', 8, 8, 18, 18),
        el('m', 12, 12, 10, 10),
        el('i', 15.5, 15.5, 3, 3, color, 1)
      ]
    case 'lightbulb':
    case 'brain':
      return [
        el('b', 10, 8, 14, 13),
        ln('n', [[0, 0], [6, 0]], 1.6, 14, 24),
        ln('f', [[0, 0], [8, 0]], 1.4, 13, 21.5)
      ]
    case 'kanban':
      return [
        rc('c1', 8, 9, 5, 16, 'transparent', 1.4),
        rc('c2', 14.5, 9, 5, 11, 'transparent', 1.4),
        rc('c3', 21, 9, 5, 14, 'transparent', 1.4)
      ]
    case 'checklist':
    case 'checkcircle':
      return [
        el('c', 8, 8, 18, 18),
        ln('ck', [[0, 3.5], [3, 7], [8, 0]], 1.7, 13, 13.5)
      ]
    case 'calendar':
      return [
        rc('f', 8, 10, 18, 15, 'transparent', 1.4, true),
        ln('h', [[0, 0], [18, 0]], 1.4, 8, 15),
        ln('p1', [[0, 0], [0, 3]], 1.5, 13, 8),
        ln('p2', [[0, 0], [0, 3]], 1.5, 21, 8)
      ]
    case 'timer':
    case 'hourglass':
      return [
        el('c', 9, 10, 16, 16),
        ln('t', [[0, 0], [6, 0]], 1.6, 14, 8),
        ln('n', [[0, 0], [0, 5], [3.5, 7]], 1.5, 17, 14)
      ]
    case 'bookmark':
      return [
        ln('b', [[0, 0], [12, 0], [12, 17], [6, 12], [0, 17], [0, 0]], 1.5, 11, 8.5)
      ]
    case 'trophy':
      return [
        rc('c', 10, 9, 14, 9, 'transparent', 1.5, true),
        ln('s', [[0, 0], [0, 6]], 1.6, 17, 18),
        ln('b', [[0, 0], [10, 0]], 1.6, 12, 24)
      ]
    case 'pen':
      return [
        ln('p', [[0, 15], [3, 12], [13, 2], [16, 5], [6, 15], [0, 15]], 1.5, 9, 9)
      ]
    case 'mail':
    case 'inbox':
    case 'send':
      return [
        rc('e', 8, 11, 18, 13, 'transparent', 1.4, true),
        ln('v', [[0, 0], [9, 6.5], [18, 0]], 1.4, 8, 12)
      ]
    case 'chat':
      return [
        rc('b', 8, 9, 18, 13, 'transparent', 1.4, true),
        ln('t', [[0, 0], [3, 4], [7, 0]], 1.4, 11, 22)
      ]
    case 'phone':
      return [
        rc('p', 12, 8, 10, 18, 'transparent', 1.4, true),
        el('d', 16, 22.5, 2, 2, color, 1)
      ]
    case 'video':
      return [
        rc('c', 8, 11, 13, 12, 'transparent', 1.4, true),
        ln('l', [[0, 4], [5, 0], [5, 9], [0, 5]], 1.4, 21, 12.5)
      ]
    case 'users':
    case 'userplus':
      return [
        el('h1', 9, 9, 7, 7),
        el('h2', 18, 10, 6, 6),
        ln('b1', [[0, 5], [2, 0], [10, 0], [12, 5]], 1.5, 7, 19),
        ln('b2', [[0, 0], [7, 0], [8, 4]], 1.4, 18, 20)
      ]
    case 'briefcase':
    case 'wallet':
    case 'card':
      return [
        rc('b', 8, 12, 18, 13, 'transparent', 1.4, true),
        ln('h', [[0, 3], [0, 0], [8, 0], [8, 3]], 1.4, 13, 9),
        ln('s', [[0, 0], [18, 0]], 1.3, 8, 17.5)
      ]
    case 'building':
      return [
        rc('b', 10, 8, 14, 18, 'transparent', 1.4),
        ln('w1', [[0, 0], [2, 0]], 1.6, 13.5, 13),
        ln('w2', [[0, 0], [2, 0]], 1.6, 18.5, 13),
        ln('w3', [[0, 0], [2, 0]], 1.6, 13.5, 17.5),
        ln('w4', [[0, 0], [2, 0]], 1.6, 18.5, 17.5)
      ]
    case 'handshake':
    case 'lifebuoy':
      return [
        el('o', 8, 8, 18, 18),
        el('i', 13, 13, 8, 8),
        ln('l1', [[0, 0], [4, 4]], 1.3, 10, 10),
        ln('l2', [[0, 0], [4, 4]], 1.3, 20, 20)
      ]
    case 'receipt':
      return [
        rc('p', 10, 8, 14, 18, 'transparent', 1.4),
        ln('l1', [[0, 0], [8, 0]], 1.4, 13, 13),
        ln('l2', [[0, 0], [8, 0]], 1.4, 13, 17),
        ln('l3', [[0, 0], [5, 0]], 1.4, 13, 21)
      ]
    case 'dollar':
      return [
        ln('v', [[0, 0], [0, 18]], 1.5, 17, 8),
        ln('s', [[8, 2], [2, 0], [0, 4], [8, 8], [6, 12], [0, 10]], 1.5, 13, 11)
      ]
    case 'scale':
      return [
        ln('p', [[0, 0], [0, 16]], 1.5, 17, 9),
        ln('b', [[0, 0], [16, 0]], 1.5, 9, 12),
        ln('l', [[0, 0], [3, 6], [-3, 6], [0, 0]], 1.3, 10, 12),
        ln('r', [[0, 0], [3, 6], [-3, 6], [0, 0]], 1.3, 24, 12)
      ]
    case 'ticket':
      return [
        rc('t', 8, 12, 18, 10, 'transparent', 1.4, true),
        ln('p', [[0, 0], [0, 10]], 1.4, 19, 12)
      ]
    case 'megaphone':
      return [
        ln('m', [[0, 6], [12, 0], [12, 14], [0, 8], [0, 6]], 1.5, 10, 10),
        ln('h', [[0, 0], [0, 6]], 1.5, 13, 18)
      ]
    case 'thumbsup':
    case 'stamp':
      return [
        rc('t', 13, 14, 11, 10, 'transparent', 1.4, true),
        rc('s', 9, 14, 4, 10, 'transparent', 1.4),
        ln('th', [[0, 6], [3, 0], [5, 0], [5, 6]], 1.4, 14, 8)
      ]
    case 'star':
      return [
        ln('s', [[8, 0], [10.5, 5.5], [16, 6], [12, 10], [13, 16], [8, 13], [3, 16], [4, 10], [0, 6], [5.5, 5.5], [8, 0]], 1.4, 9, 9)
      ]
    case 'folder':
      return [
        ln('f', [[0, 3], [6, 3], [8, 0], [18, 0], [18, 14], [0, 14], [0, 3]], 1.5, 8, 10)
      ]
    case 'paperclip':
      return [
        rc('o', 12, 8, 10, 18, 'transparent', 1.4, true),
        rc('i', 14.5, 11, 5, 11, 'transparent', 1.3, true)
      ]
    case 'alert':
      return [
        ln('t', [[9, 0], [18, 16], [0, 16], [9, 0]], 1.5, 8, 9),
        ln('e', [[0, 0], [0, 6]], 1.7, 17, 14),
        el('d', 16, 21.5, 2, 2, color, 1)
      ]
    case 'info':
    case 'help':
      return [
        el('c', 8, 8, 18, 18),
        ln('i', [[0, 0], [0, 6]], 1.7, 17, 15.5),
        el('d', 16, 11.5, 2, 2, color, 1)
      ]
    case 'xcircle':
      return [
        el('c', 8, 8, 18, 18),
        ln('x1', [[0, 0], [7, 7]], 1.6, 13.5, 13.5),
        ln('x2', [[7, 0], [0, 7]], 1.6, 13.5, 13.5)
      ]
    case 'play':
      return [
        ln('p', [[0, 0], [12, 7.5], [0, 15], [0, 0]], 1.6, 12, 9.5)
      ]
    case 'pause':
      return [
        rc('l', 11, 9, 4, 16, 'transparent', 1.5),
        rc('r', 19, 9, 4, 16, 'transparent', 1.5)
      ]
    case 'compass':
    case 'map':
      return [
        el('c', 8, 8, 18, 18),
        ln('n', [[0, 8], [3, 3], [8, 0], [5, 5], [0, 8]], 1.4, 13, 13)
      ]
    case 'piechart':
      return [
        el('c', 8, 8, 18, 18),
        ln('r1', [[0, 0], [0, 9]], 1.4, 17, 8),
        ln('r2', [[0, 0], [8.5, 3]], 1.4, 17, 17)
      ]
    case 'linechart':
      return [
        ln('ax', [[0, 0], [0, 16], [17, 16]], 1.4, 9, 9),
        ln('l', [[0, 12], [5, 7], [10, 9], [16, 2]], 1.6, 10, 10)
      ]
    case 'table':
      return [
        rc('f', 8, 9, 18, 16, 'transparent', 1.4, true),
        ln('h', [[0, 0], [18, 0]], 1.4, 8, 14.5),
        ln('v', [[0, 0], [0, 10.5]], 1.4, 17, 14.5)
      ]
    case 'calculator':
      return [
        rc('f', 10, 8, 14, 18, 'transparent', 1.4, true),
        rc('s', 12.5, 10.5, 9, 4, 'transparent', 1.2),
        ln('d1', [[0, 0], [2, 0]], 1.6, 13, 18),
        ln('d2', [[0, 0], [2, 0]], 1.6, 19, 18),
        ln('d3', [[0, 0], [2, 0]], 1.6, 13, 22),
        ln('d4', [[0, 0], [2, 0]], 1.6, 19, 22)
      ]
    case 'qrcode':
      return [
        rc('a', 9, 9, 6, 6, 'transparent', 1.4),
        rc('b', 19, 9, 6, 6, 'transparent', 1.4),
        rc('c', 9, 19, 6, 6, 'transparent', 1.4),
        rc('d', 19, 19, 6, 6, color, 1)
      ]
    case 'graduation':
      return [
        ln('c', [[9, 0], [18, 4.5], [9, 9], [0, 4.5], [9, 0]], 1.5, 8, 10),
        ln('b', [[0, 0], [0, 5], [10, 5], [10, 0]], 1.4, 12, 17)
      ]
    case 'pin':
      return [
        el('h', 12, 8, 10, 10),
        ln('s', [[0, 0], [0, 8]], 1.7, 17, 18)
      ]
    default:
      return []
  }
}

function makeCard(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  subtitle: string,
  icon: SystemDesignIconKey,
  tone: ToneKey,
  fontFamily: number,
  opts: { strokeStyle?: 'solid' | 'dashed' | 'dotted'; groupId?: string } = {}
): SystemDesignSkeleton[] {
  const palette = SYSTEM_DESIGN_TONES[tone]
  const groupIds = [opts.groupId ?? `grp-${id}`]
  const tileSize = 34
  const tileX = x + 12
  const tileY = Math.round(y + (height - tileSize) / 2)
  const textX = tileX + tileSize + 11
  const textWidth = Math.max(60, width - (tileSize + 34))
  const hasSubtitle = subtitle.trim().length > 0

  const card: SkeletonShape = {
    id,
    type: 'rectangle',
    x,
    y,
    width,
    height,
    strokeColor: palette.border,
    backgroundColor: '#ffffff',
    fillStyle: 'solid',
    strokeWidth: 1.5,
    strokeStyle: opts.strokeStyle ?? 'solid',
    roughness: 0,
    roundness: { type: 3 },
    groupIds
  }

  const tile: SkeletonShape = {
    id: `${id}-tile`,
    type: 'rectangle',
    x: tileX,
    y: tileY,
    width: tileSize,
    height: tileSize,
    strokeColor: palette.border,
    backgroundColor: palette.softBg,
    fillStyle: 'solid',
    strokeWidth: 1,
    roughness: 0,
    roundness: { type: 3 },
    groupIds
  }

  const titleEl: SkeletonText = {
    id: `${id}-title`,
    type: 'text',
    x: textX,
    y: hasSubtitle ? Math.round(y + height / 2 - 16) : Math.round(y + height / 2 - 9),
    text: title,
    fontSize: 13.5,
    fontFamily,
    strokeColor: '#0f172a',
    textAlign: 'left',
    width: textWidth,
    groupIds
  }

  const items: SystemDesignSkeleton[] = [
    card,
    tile,
    ...buildIconPrimitives(icon, id, tileX, tileY, palette.accent, groupIds),
    titleEl
  ]

  if (hasSubtitle) {
    items.push({
      id: `${id}-sub`,
      type: 'text',
      x: textX,
      y: Math.round(y + height / 2 + 2),
      text: subtitle,
      fontSize: 11,
      fontFamily,
      strokeColor: '#64748b',
      textAlign: 'left',
      width: textWidth,
      groupIds
    })
  }

  return items
}

function makeZone(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  label: string,
  fontFamily: number,
  tone: ToneKey = 'slate'
): SystemDesignSkeleton[] {
  const palette = SYSTEM_DESIGN_TONES[tone]
  const pillW = Math.max(120, label.length * 7.2 + 22)
  return [
    {
      id,
      type: 'rectangle',
      x,
      y,
      width,
      height,
      strokeColor: palette.border,
      backgroundColor: palette.softBg,
      fillStyle: 'solid',
      strokeWidth: 1.25,
      strokeStyle: 'dashed',
      roughness: 0,
      roundness: { type: 3 },
      opacity: 90
    },
    {
      id: `${id}-pill`,
      type: 'rectangle',
      x: x + 14,
      y: y - 11,
      width: pillW,
      height: 22,
      strokeColor: palette.border,
      backgroundColor: '#ffffff',
      fillStyle: 'solid',
      strokeWidth: 1,
      roughness: 0,
      roundness: { type: 3 }
    },
    {
      id: `${id}-label`,
      type: 'text',
      x: x + 24,
      y: y - 6,
      text: label,
      fontSize: 10.5,
      fontFamily,
      strokeColor: palette.text,
      textAlign: 'left'
    }
  ]
}

function makeNoteCard(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  heading: string,
  body: string,
  tone: ToneKey,
  fontFamily: number
): SystemDesignSkeleton[] {
  const palette = SYSTEM_DESIGN_TONES[tone]
  const groupIds = [`grp-${id}`]
  return [
    {
      id,
      type: 'rectangle',
      x,
      y,
      width,
      height,
      strokeColor: palette.border,
      backgroundColor: '#ffffff',
      fillStyle: 'solid',
      strokeWidth: 1.25,
      roughness: 0,
      roundness: { type: 3 },
      groupIds
    },
    {
      id: `${id}-bar`,
      type: 'rectangle',
      x,
      y,
      width: 5,
      height,
      strokeColor: palette.accent,
      backgroundColor: palette.accent,
      fillStyle: 'solid',
      strokeWidth: 1,
      roughness: 0,
      roundness: { type: 3 },
      groupIds
    },
    {
      id: `${id}-head`,
      type: 'text',
      x: x + 16,
      y: y + 12,
      text: heading,
      fontSize: 11,
      fontFamily,
      strokeColor: palette.text,
      textAlign: 'left',
      width: width - 28,
      groupIds
    },
    {
      id: `${id}-body`,
      type: 'text',
      x: x + 16,
      y: y + 32,
      text: body,
      fontSize: 12.5,
      fontFamily,
      strokeColor: '#334155',
      textAlign: 'left',
      width: width - 28,
      groupIds
    }
  ]
}

const ICON_ONLY_SIZE = 52

function scaleGlyphs(
  items: SystemDesignSkeleton[],
  tileX: number,
  tileY: number,
  scale: number
): SystemDesignSkeleton[] {
  return items.map((item) => {
    const x = tileX + (item.x - tileX) * scale
    const y = tileY + (item.y - tileY) * scale
    if (item.type === 'line') {
      const points = item.points.map(([px, py]): [number, number] => [px * scale, py * scale])
      return {
        ...item,
        x,
        y,
        width: item.width * scale,
        height: item.height * scale,
        points,
        strokeWidth: item.strokeWidth ? Number((item.strokeWidth * 1.15).toFixed(2)) : 1.8
      }
    }
    if (item.type === 'text') return { ...item, x, y }
    return {
      ...item,
      x,
      y,
      width: item.width * scale,
      height: item.height * scale,
      strokeWidth: item.strokeWidth ? Number((item.strokeWidth * 1.15).toFixed(2)) : 1.8
    }
  })
}

function makeIconOnly(
  id: string,
  center: { x: number; y: number },
  icon: SystemDesignIconKey,
  tone: ToneKey
): SystemDesignSkeleton[] {
  const palette = SYSTEM_DESIGN_TONES[tone]
  const groupIds = [`grp-${id}`]
  const size = ICON_ONLY_SIZE
  const x = Math.round(center.x - size / 2)
  const y = Math.round(center.y - size / 2)
  const tile: SkeletonShape = {
    id,
    type: 'rectangle',
    x,
    y,
    width: size,
    height: size,
    strokeColor: palette.border,
    backgroundColor: palette.softBg,
    fillStyle: 'solid',
    strokeWidth: 1.25,
    roughness: 0,
    roundness: { type: 3 },
    groupIds
  }
  const glyphs = scaleGlyphs(
    buildIconPrimitives(icon, id, x, y, palette.accent, groupIds),
    x,
    y,
    size / 34
  )
  return [tile, ...glyphs]
}

export function buildBlockSkeletons(
  blockId: string,
  center: { x: number; y: number },
  nonce = '1',
  stepNumber?: number,
  fontFamily = DEFAULT_FONT_FAMILY
): SystemDesignSkeleton[] {
  const block = SYSTEM_DESIGN_BLOCKS.find((b) => b.id === blockId)
  if (!block) return []
  const palette = SYSTEM_DESIGN_TONES[block.tone]
  const x = Math.round(center.x - block.width / 2)
  const y = Math.round(center.y - block.height / 2)
  const id = `sd-${block.id}-${nonce}`

  if (block.kind === 'zone') {
    return makeZone(id, x, y, block.width, block.height, block.title, fontFamily, block.tone)
  }

  if (block.kind === 'note') {
    return makeNoteCard(
      id,
      x,
      y,
      block.width,
      block.height,
      block.title,
      block.subtitle,
      block.tone,
      fontFamily
    )
  }

  if (block.kind === 'decision') {
    return [
      {
        id,
        type: 'diamond',
        x,
        y,
        width: block.width,
        height: block.height,
        strokeColor: palette.accent,
        backgroundColor: '#ffffff',
        fillStyle: 'solid',
        strokeWidth: 1.5,
        roughness: 0,
        label: {
          text: block.title,
          fontSize: 13,
          fontFamily,
          strokeColor: '#0f172a',
          textAlign: 'center',
          verticalAlign: 'middle'
        }
      }
    ]
  }

  if (block.kind === 'step') {
    return [
      {
        id,
        type: 'ellipse',
        x,
        y,
        width: block.width,
        height: block.height,
        strokeColor: palette.accent,
        backgroundColor: palette.accent,
        fillStyle: 'solid',
        strokeWidth: 1,
        roughness: 0,
        label: {
          text: stepNumber !== undefined ? String(stepNumber) : block.title,
          fontSize: 14,
          fontFamily,
          strokeColor: '#ffffff',
          textAlign: 'center',
          verticalAlign: 'middle'
        }
      }
    ]
  }

  if (block.category === 'icons') {
    return makeIconOnly(id, center, block.icon, block.tone)
  }

  return makeCard(
    id,
    x,
    y,
    block.width,
    block.height,
    block.title,
    block.subtitle,
    block.icon,
    block.tone,
    fontFamily,
    { strokeStyle: block.strokeStyle }
  )
}
