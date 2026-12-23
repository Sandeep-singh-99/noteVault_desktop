import { type CSSProperties, type JSX } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { SidebarProvider } from './components/ui/sidebar'
import { Toaster } from './components/ui/sonner'
import { TooltipProvider } from './components/ui/tooltip'
import { applyDocWidth, applyTheme, getStoredDocWidth, getStoredTheme } from './lib/theme'

applyTheme(getStoredTheme())
applyDocWidth(getStoredDocWidth())

function App(): JSX.Element {
  return (
    <TooltipProvider delay={250}>
      <SidebarProvider
        className="vault-shell"
        style={
          {
            '--sidebar-width': 'var(--vault-sidebar-width)',
            '--sidebar-width-icon': '3.25rem'
          } as CSSProperties
        }
      >
        <RouterProvider router={router} />
      </SidebarProvider>
      <Toaster position="bottom-right" />
    </TooltipProvider>
  )
}

export default App
