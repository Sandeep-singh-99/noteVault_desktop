import './assets/main.css'
import './assets/workspace.css'
import './assets/mdx-blocks.css'
import './assets/settings.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

// Resolve drawing fonts locally in both the dev server and the packaged file:// renderer.
Object.assign(window, { EXCALIDRAW_ASSET_PATH: new URL('./excalidraw/', document.baseURI).href })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
