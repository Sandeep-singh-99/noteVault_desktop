import { useState, type CSSProperties, type JSX } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { SidebarProvider } from './components/ui/sidebar'
import { Toaster } from './components/ui/sonner'
import { TooltipProvider } from './components/ui/tooltip'
import {
  getStoredSidebarOpen,
  getStoredSidebarWidth,
  setStoredSidebarOpen
} from './lib/sidebar-prefs'
import { applyDocWidth, applyTheme, getStoredDocWidth, getStoredTheme } from './lib/theme'

applyTheme(getStoredTheme())
applyDocWidth(getStoredDocWidth())

function App(): JSX.Element {
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => getStoredSidebarOpen())
  const [initialSidebarWidth] = useState<number | null>(() => getStoredSidebarWidth())

  const handleSidebarOpenChange = (next: boolean): void => {
    setSidebarOpen(next)
    setStoredSidebarOpen(next)
  }

  const sidebarStyle: CSSProperties = {
    '--sidebar-width': 'var(--vault-sidebar-width)',
    '--sidebar-width-icon': '3.25rem',
    ...(initialSidebarWidth !== null
      ? { '--vault-sidebar-width': `${initialSidebarWidth}px` }
      : {})
  } as CSSProperties

  return (
    <TooltipProvider delay={250}>
      <SidebarProvider
        open={sidebarOpen}
        onOpenChange={handleSidebarOpenChange}
        className="vault-shell"
        style={sidebarStyle}
      >
        <RouterProvider router={router} />
      </SidebarProvider>
      <Toaster position="bottom-right" />
    </TooltipProvider>
  )
}

export default App
