// Post-build, after seo-pages.mjs: put each route's real content into its
// static HTML, so crawlers that read the raw HTML get the page text, not just
// a title. The content comes from the SSR bundle (src/entry-server.tsx, built
// to dist-ssr/); the client still mounts with createRoot and replaces it.
// dist/404.html keeps the plain shell.
//
// Two more things happen here because this is where each route's HTML is
// final: the page's own JS chunks are preloaded from its <head> (they are
// split per route, and the browser would otherwise find them one hop late),
// and every section heading is collected into dist/search-index.json for the
// site search.
import { readFileSync, writeFileSync, rmSync, existsSync } from 'fs'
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

// route -> the source modules whose chunks that route needs on first paint
const PAGE_SRC = {
  '/': ['src/pages/Home.tsx'],
  '/anatomy': ['src/pages/AnatomyPage.tsx'],
  '/memory': ['src/pages/MemoryPage.tsx'],
  '/lineup': ['src/pages/LineupPage.tsx'],
  '/scaling': ['src/pages/ScalingPage.tsx'],
  '/inference': ['src/pages/InferencePage.tsx'],
  '/silicon': ['src/pages/SiliconPage.tsx'],
  '/models': ['src/pages/ModelsPage.tsx'],
  '/ecosystem': ['src/pages/EcosystemPage.tsx'],
  '/markets': ['src/pages/MarketsPage.tsx'],
  '/glossary': ['src/pages/GlossaryIndexPage.tsx'],
}
const TERM_SRC = ['src/pages/GlossaryTermPage.tsx']

const manifestDir = join(ROOT, 'dist', '.vite')
const manifestFile = join(manifestDir, 'manifest.json')
const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : null

/** every chunk a module needs before it can run: itself plus its static imports, recursively */
function chunksOf(key, seen = new Set()) {
  const entry = manifest?.[key]
  if (!entry || seen.has(key)) return seen
  seen.add(key)
  for (const dep of entry.imports ?? []) chunksOf(dep, seen)
  return seen
}
const inEntry = chunksOf('index.html')

function preloads(route) {
  if (!manifest) return ''
  const keys = new Set()
  for (const src of PAGE_SRC[route] ?? TERM_SRC) for (const k of chunksOf(src)) if (!inEntry.has(k)) keys.add(k)
  return [...keys].map((k) => `<link rel="modulepreload" crossorigin href="/${manifest[k].file}">`).join('\n    ')
}

const index = []
for (const route of ROUTES) {
  const file = join(ROOT, 'dist', route === '/' ? '' : route.slice(1), 'index.html')
  let html = readFileSync(file, 'utf8')
  if (!SHELL.test(html)) throw new Error(`[prerender] no #root shell in ${file}`)
  const { html: body, sections } = render(route)
  if (body.replace(/<[^>]+>/g, '').trim().length < 500) throw new Error(`[prerender] ${route} rendered almost no text`)
  html = html.replace(SHELL, () => `<div id="root">${body}</div>`)
  const links = preloads(route)
  if (links) html = html.replace('</head>', () => `  ${links}\n  </head>`)
  writeFileSync(file, html)
  for (const s of sections) index.push({ path: route, id: s.id, label: s.label })
  console.log('[prerender] wrote', route, `${body.length} bytes, ${sections.length} sections`)
}

writeFileSync(join(ROOT, 'dist', 'search-index.json'), JSON.stringify(index))
console.log('[prerender] search index:', index.length, 'sections')

// the manifest is a build input, not something to serve
if (manifest) rmSync(manifestDir, { recursive: true, force: true })
