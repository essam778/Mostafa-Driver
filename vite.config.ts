/// <reference types="vitest" />
import { defineConfig, Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function devGeoPlugin(): Plugin {
  const handler = (req: any, res: any) => {
    const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`)
    const queryCountry = url.searchParams.get('country')
    const country = (queryCountry || (req.headers['x-vercel-ip-country'] as string) || '').trim().toUpperCase()
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.end(JSON.stringify({ country }))
  }

  return {
    name: 'dev-geo-api',
    configureServer(server) {
      server.middlewares.use('/api/geo', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/geo', handler)
    },
  }
}

export default defineConfig({
  plugins: [react(), devGeoPlugin()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
  },
  build: {
    // Raise the warning threshold so the split chunks don't trigger noise
    chunkSizeWarningLimit: 300,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined

          // Core React runtime — cached forever, almost never changes
          if (id.includes('react-router-dom') || id.includes('/react/') || id.includes('/react-dom/')) {
            return 'vendor-react'
          }

          // Supabase SDK — large but stable
          if (id.includes('@supabase')) {
            return 'vendor-supabase'
          }

          // Animation library
          if (id.includes('/motion/')) {
            return 'vendor-motion'
          }

          // Icon library — tree-shaken at build time but still its own chunk
          if (id.includes('lucide-react')) {
            return 'vendor-icons'
          }

          return undefined
        },
      },
    },
  },
})
