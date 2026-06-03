// Post-build prerender: render each route in headless Chrome and write static
// HTML (with the route's title/meta/OG/JSON-LD baked in) so crawlers and social
// scrapers — which don't run JS — get real content. Resilient: never fails the
// build (exits 0 even if Chrome is missing).
import { preview } from 'vite'
import { writeFileSync, mkdirSync, copyFileSync, existsSync } from 'fs'
import { join } from 'path'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 4188
const ROUTES = ['/', '/anatomy', '/memory', '/lineup', '/ecosystem', '/markets']

async function run() {
  if (!existsSync(CHROME)) {
    console.warn('[prerender] Chrome not found — skipping (SPA still works via fallbacks).')
    return
  }
  const puppeteer = (await import('puppeteer-core')).default
  const server = await preview({ preview: { port: PORT } })
  const base = `http://localhost:${PORT}`
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox'] })
  const page = await browser.newPage()

  for (const route of ROUTES) {
    try {
      await page.goto(base + route, { waitUntil: 'load', timeout: 30000 })
      await new Promise((r) => setTimeout(r, 1500)) // let the head/meta effects run
      const html = await page.content()
      const outDir = route === '/' ? 'dist' : join('dist', route.slice(1))
      mkdirSync(outDir, { recursive: true })
      writeFileSync(join(outDir, 'index.html'), html)
      console.log('[prerender] wrote', route)
    } catch (e) {
      console.warn('[prerender] failed', route, e.message)
    }
  }

  // GitHub Pages style fallback for unknown routes
  try {
    copyFileSync('dist/index.html', 'dist/404.html')
  } catch {
    /* ignore */
  }

  await browser.close()
  await server.close?.()
  await server.httpServer?.close?.()
}

run()
  .catch((e) => console.warn('[prerender] skipped:', e.message))
  .finally(() => process.exit(0))
