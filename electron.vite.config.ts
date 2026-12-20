import { cp } from 'node:fs/promises'
import { resolve } from 'path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import mdx from '@mdx-js/rollup'

const drawingFonts = resolve('node_modules/@excalidraw/excalidraw/dist/prod/fonts')

export default defineConfig({
  main: {},
  preload: {},
  renderer: {
    optimizeDeps: {
      include: ['@xyflow/react', 'react-compiler-runtime']
    },
    // Keep small equation fonts on disk so the renderer's self-only font policy permits them.
    build: {
      assetsInlineLimit: (file) => (/\.(?:woff2?|ttf|otf)$/i.test(file) ? false : undefined)
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': resolve('src/renderer/src'),
        '@renderer': resolve('src/renderer/src')
      }
    },
    plugins: [
      { enforce: 'pre', ...mdx() },
      react({ include: /\.(js|jsx|ts|tsx|mdx)$/ }),
      tailwindcss(),
      {
        name: 'notevault-drawing-fonts',
        // Excalidraw adds a CDN fallback to every FontFace even with a local asset path.
        transform(code, id) {
          if (!id.includes('/@excalidraw/excalidraw/') || !code.includes('ASSETS_FALLBACK_URL'))
            return
          return code.replace(
            /("ASSETS_FALLBACK_URL",\s*)`https:\/\/esm\.sh\/[^\n]*?\/dist\/prod\/`/,
            "$1new URL('./excalidraw/', document.baseURI).href"
          )
        },
        configureServer(server) {
          server.middlewares.use((req, _res, next) => {
            if (req.url && /^\/excalidraw\/fonts\/[\w-]+\/[\w.-]+\.woff2$/.test(req.url)) {
              req.url =
                '/@fs/' +
                drawingFonts.replaceAll('\\', '/') +
                req.url.slice('/excalidraw/fonts'.length)
            }
            next()
          })
        },
        async writeBundle({ dir }) {
          if (dir) await cp(drawingFonts, resolve(dir, 'excalidraw/fonts'), { recursive: true })
        }
      }
    ]
  }
})
