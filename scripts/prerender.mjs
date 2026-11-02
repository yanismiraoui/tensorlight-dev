// Post-build, after seo-pages.mjs: put each route's real content into its
// static HTML, so crawlers that read the raw HTML get the page text, not just
// a title. The content comes from the SSR bundle (src/entry-server.tsx, built
// to dist-ssr/); the client still mounts with createRoot and replaces it.
// dist/404.html keeps the plain shell.
import { readFileSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const { render } = await import(pathToFileURL(join(ROOT, 'dist-ssr', 'entry-server.js')).href)

const ROUTES = [
  '/',
  '/anatomy',
  '/memory',
  '/lineup',
  '/scaling',
  '/inference',
  '/silicon',
  '/models',
  '/ecosystem',
  '/markets',
  '/glossary',
  '/glossary/streaming-multiprocessor',
  '/glossary/tensor-core',
  '/glossary/tiling',
  '/glossary/hbm',
]
const SHELL = /<div id="root">[\s\S]*?<\/div>\s*<\/div>/

for (const route of ROUTES) {
  const file = join(ROOT, 'dist', route === '/' ? '' : route.slice(1), 'index.html')
  const html = readFileSync(file, 'utf8')
  if (!SHELL.test(html)) throw new Error(`[prerender] no #root shell in ${file}`)
  const body = render(route)
  if (body.replace(/<[^>]+>/g, '').trim().length < 500) throw new Error(`[prerender] ${route} rendered almost no text`)
  writeFileSync(file, html.replace(SHELL, () => `<div id="root">${body}</div>`))
  console.log('[prerender] wrote', route, `${body.length} bytes`)
}
