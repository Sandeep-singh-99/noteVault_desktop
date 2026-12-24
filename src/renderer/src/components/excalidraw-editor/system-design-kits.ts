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

export interface SystemDesignBlock {
  id: string
  title: string
  subtitle: string
  shortLabel: string
  category: SystemDesignCategory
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
  { id: 'platforms', label: 'Cloud+' }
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
