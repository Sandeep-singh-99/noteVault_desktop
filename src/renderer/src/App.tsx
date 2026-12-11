import type { JSX } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from './routes'
import { SidebarProvider, SidebarTrigger } from './components/ui/sidebar'
import { AppSidebar } from './components/app-sidebar'
import { ThemeProvider } from './components/theme-provider'

function App(): JSX.Element {
  return (
    <ThemeProvider defaultTheme='dark' storageKey='vite-ui-theme'>
      <SidebarProvider>
        <AppSidebar />
        <main>
          <SidebarTrigger />
          <RouterProvider router={router} />
        </main>
      </SidebarProvider>
    </ThemeProvider>
  )
}

export default App
