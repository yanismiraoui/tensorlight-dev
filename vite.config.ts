import { defineConfig, type PluginOption } from 'vite'
import react from '@vitejs/plugin-react'

// Dev-only middleware that mirrors the /api/quote Worker route, so live
// market data works under `vite dev` too (no CORS). Registered as a global
// middleware (before Vite's transform), matching by URL prefix. Use
// `npm run preview:cf` to run the real Worker locally instead.
function devQuoteApi(): PluginOption {
  return {
    name: 'dev-quote-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/quote')) return next()
        try {
          const u = new URL(req.url, 'http://localhost')
          const sym = u.searchParams.get('symbol') || ''
          const range = u.searchParams.get('range') || '1y'
          const interval = u.searchParams.get('interval') || '1d'
          const pp = u.searchParams.get('prepost') ? '&includePrePost=true' : ''
          const y = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${range}&interval=${interval}${pp}`
          const r = await fetch(y, { headers: { 'User-Agent': 'Mozilla/5.0' } })
          const body = await r.text()
          res.setHeader('Content-Type', 'application/json')
          res.statusCode = r.ok ? 200 : 502
          res.end(body)
        } catch (e) {
          res.statusCode = 502
          res.end(JSON.stringify({ error: String(e) }))
        }
      })
    },
  }
}

// https://vitejs.dev/config/
// The SSR build (scripts/prerender.mjs) leaves dependencies external, so the
// vendor chunks only apply to the client build.
//
// The 3D engine gets its own two chunks, and React one of its own so it
// isn't dragged into them: pages without a 3D scene never download either. All CSS stays in one file because the
// prerendered HTML of every route has to be styled before any JS runs.
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react(), devQuoteApi()],
  build: {
    target: 'es2020',
    cssCodeSplit: false,
    manifest: !isSsrBuild,
    rollupOptions: isSsrBuild
      ? {}
      : {
          output: {
            manualChunks(id: string) {
              // named first: a manual chunk also takes its dependencies unless they have a chunk of their own
              if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
              // Vite's own helpers, which every chunk with a dynamic import needs
              if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) return 'react'
              if (id.includes('/node_modules/three/')) return 'three'
              if (id.includes('/node_modules/@react-three/')) return 'r3f'
            },
          },
        },
  },
}))
