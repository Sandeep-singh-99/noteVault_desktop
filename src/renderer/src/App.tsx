import type { CSSProperties, JSX } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { SidebarProvider } from './components/ui/sidebar'

function App(): JSX.Element {
  return (
    <SidebarProvider
      className="vault-shell"
      style={
        {
          '--sidebar-width': 'var(--vault-sidebar-width)',
          '--sidebar-width-icon': '3.5rem'
        } as CSSProperties
      }
    >
      <RouterProvider router={router} />
    </SidebarProvider>
  )
}

export default App
