// Post-build: write every route's final static HTML. For each page this
//  - fills the <head> with its title, description, canonical, share-card and
//    structured-data tags (src/lib/seoStatic.ts, from src/seo.ts),
//  - puts the page's real content in #root, rendered by the SSR bundle
//    (src/entry-server.tsx), so crawlers that read raw HTML get the text; the
//    client still mounts with createRoot and replaces it,
//  - preloads the page's own JS chunks (they are split per route, and the
//    browser would otherwise find them one hop late).
// It also writes dist/404.html (the plain shell, noindex), sitemap.xml,
// llms.txt and search-index.json (every section heading, for the site search).
import { readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const ssr = await import(pathToFileURL(join(ROOT, 'dist-ssr', 'entry-server.js')).href)
const { render, headTags, sitemapXml, llmsTxt, ROUTES, ogFile } = ssr

const SHELL = /<div id="root">[\s\S]*?<\/div>\s*<\/div>/
const HEAD = /<!--app-head-->[\s\S]*?<!--\/app-head-->/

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
const MODEL_SRC = ['src/pages/ModelPage.tsx']
const HARDWARE_SRC = ['src/pages/HardwarePage.tsx']

const manifestDir = join(DIST, '.vite')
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
  for (const src of PAGE_SRC[route] ?? (route.startsWith('/models/') ? MODEL_SRC : route.startsWith('/hardware/') ? HARDWARE_SRC : TERM_SRC)) for (const k of chunksOf(src)) if (!inEntry.has(k)) keys.add(k)
  return [...keys].map((k) => `<link rel="modulepreload" crossorigin href="/${manifest[k].file}">`).join('\n    ')
}

const shell = readFileSync(join(DIST, 'index.html'), 'utf8')
if (!HEAD.test(shell)) throw new Error('[prerender] index.html has no <!--app-head--> block')
if (!SHELL.test(shell)) throw new Error('[prerender] index.html has no #root shell')
const withHead = (route) => shell.replace(HEAD, () => headTags(route))

// every page needs its share card; they're drawn ahead of time by scripts/og-images.mjs
const missing = ROUTES.filter((r) => !existsSync(join(DIST, 'og', `${ogFile(r)}.png`)))
if (missing.length) throw new Error(`[prerender] no share card for ${missing.join(', ')}: run node scripts/og-images.mjs`)

const index = []
for (const route of ROUTES) {
  const dir = join(DIST, route === '/' ? '' : route.slice(1))
  mkdirSync(dir, { recursive: true })
  const { html: body, sections } = render(route)
  if (body.replace(/<[^>]+>/g, '').trim().length < 500) throw new Error(`[prerender] ${route} rendered almost no text`)
  let html = withHead(route).replace(SHELL, () => `<div id="root">${body}</div>`)
  const links = preloads(route)
  if (links) html = html.replace('</head>', () => `  ${links}\n  </head>`)
  writeFileSync(join(dir, 'index.html'), html)
  for (const s of sections) index.push({ path: route, id: s.id, label: s.label })
  console.log('[prerender] wrote', route, `${body.length} bytes, ${sections.length} sections`)
}

// unknown paths: the plain shell, kept out of the index; React shows the 404 page
writeFileSync(join(DIST, '404.html'), withHead('/404'))
writeFileSync(join(DIST, 'sitemap.xml'), sitemapXml())
writeFileSync(join(DIST, 'llms.txt'), llmsTxt())
writeFileSync(join(DIST, 'search-index.json'), JSON.stringify(index))
console.log('[prerender] 404.html, sitemap.xml (%d urls), llms.txt, search index: %d sections', ROUTES.length, index.length)

// the manifest is a build input, not something to serve
if (manifest) rmSync(manifestDir, { recursive: true, force: true })
