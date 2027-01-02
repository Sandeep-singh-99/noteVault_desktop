import './assets/main.css'
import './assets/workspace.css'
import './assets/mdx-blocks.css'
import './assets/settings.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { toast } from 'sonner'
import App from './App'
import { AppCrashFallback, ErrorBoundary } from './components/error-boundary'

// Resolve drawing fonts locally in both the dev server and the packaged file:// renderer.
Object.assign(window, { EXCALIDRAW_ASSET_PATH: new URL('./excalidraw/', document.baseURI).href })

let lastToastAt = 0
let lastToastMessage = ''

function notifyRuntimeError(message: string): void {
  const clean = message.trim()
  if (!clean || /ResizeObserver loop/i.test(clean)) return
  const now = Date.now()
  if (clean === lastToastMessage && now - lastToastAt < 4000) return
  lastToastMessage = clean
  lastToastAt = now
  toast.error('An unexpected error occurred', {
    description: clean.length > 140 ? `${clean.slice(0, 140)}…` : clean
  })
}

window.addEventListener('error', (event) => {
  const message = event.error instanceof Error ? event.error.message : event.message
  console.error('[renderer:error]', event.error ?? event.message)
  notifyRuntimeError(message)
})

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason
  const message = reason instanceof Error ? reason.message : String(reason ?? 'Unhandled promise rejection')
  console.error('[renderer:unhandledrejection]', reason)
  notifyRuntimeError(message)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary fallback={({ error }) => <AppCrashFallback error={error} />}>
      <App />
    </ErrorBoundary>
  </StrictMode>
)
