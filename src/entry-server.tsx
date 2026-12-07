// Build-time render of each route's content, for scripts/prerender.mjs. The 3D
// canvas, analytics and scroll effects only make sense in a browser, so the
// layout here is the page content alone; the client replaces it on load.
import { renderToString } from 'react-dom/server'
// react-router 7 dropped the 'react-router-dom/server' subpath; StaticRouter
// is on the package's main entry now.
import { StaticRouter, Routes, Route, Outlet } from 'react-router-dom'
import Nav from './components/Nav'
import Footer from './components/Footer'
import PageNav from './components/PageNav'
import PageOutro from './components/PageOutro'
import Home from './pages/Home'
import AnatomyPage from './pages/AnatomyPage'
import MemoryPage from './pages/MemoryPage'
import LineupPage from './pages/LineupPage'
import ScalingPage from './pages/ScalingPage'
import InferencePage from './pages/InferencePage'
import SiliconPage from './pages/SiliconPage'
import ModelsPage from './pages/ModelsPage'
import EcosystemPage from './pages/EcosystemPage'
import MarketsPage from './pages/MarketsPage'
import GlossaryIndexPage from './pages/GlossaryIndexPage'
import GlossaryTermPage from './pages/GlossaryTermPage'
import ModelPage from './pages/ModelPage'
import HardwarePage from './pages/HardwarePage'
import { assignIds, sectionLabel, type PageSection } from './lib/sections'

export { headTags, sitemapXml, llmsTxt, ogCard, ROUTES, ogFile } from './lib/seoStatic'
// for scripts/hf-space-data.mjs: the Hugging Face Space uses the same chips and model as /models
export { DEVICES } from './data/hardware'
export { LLMS } from './data/llms'
export { ETA_BW, ETA_C, LAYER_S, LAYER_SYNC_S, STAGE_HOP_S } from './lib/llmfit'

// mirrors the client layout in App.tsx, minus what needs a browser
function Layout() {
  return (
    <main>
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <div className="backdrop" />
      <Nav />
      <div id="content" tabIndex={-1}>
        <Outlet />
      </div>
      <PageOutro />
      <PageNav />
      <Footer />
    </main>
  )
}

function page(path: string): string {
  return renderToString(
    <StaticRouter location={path}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="anatomy" element={<AnatomyPage />} />
          <Route path="memory" element={<MemoryPage />} />
          <Route path="lineup" element={<LineupPage />} />
          <Route path="scaling" element={<ScalingPage />} />
          <Route path="inference" element={<InferencePage />} />
          <Route path="silicon" element={<SiliconPage />} />
          <Route path="models" element={<ModelsPage />} />
          <Route path="ecosystem" element={<EcosystemPage />} />
          <Route path="markets" element={<MarketsPage />} />
          <Route path="glossary" element={<GlossaryIndexPage />} />
          <Route path="glossary/:slug" element={<GlossaryTermPage />} />
          <Route path="models/:id" element={<ModelPage />} />
          <Route path="hardware/:id" element={<HardwarePage />} />
        </Route>
      </Routes>
    </StaticRouter>,
  )
}

const H2 = /<h2\b([^>]*)>([\s\S]*?)<\/h2>/g
const ENTITIES: Record<string, string> = { '&#x27;': "'", '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>' }
const plain = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#x27;|&quot;|&amp;|&lt;|&gt;/g, (e) => ENTITIES[e])
const attr = (attrs: string, name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1]

/**
 * Renders a route twice: once to find its sections (the h2s), then again so
 * the page intro can list them. Each heading gets the same id the browser
 * would give it (components/PageMap.tsx), so #links work before JS runs.
 */
export function render(path: string): { html: string; sections: PageSection[] } {
  globalThis.__TL_SECTIONS__ = {}
  const draft = page(path)

  const heads: { id: string; text: string }[] = []
  for (const m of draft.matchAll(H2)) {
    if (/\bdata-toc-skip\b/.test(m[1])) continue
    const toc = attr(m[1], 'data-toc')
    heads.push({ id: attr(m[1], 'id') ?? '', text: toc !== undefined ? plain(toc) : sectionLabel(plain(m[2])) })
  }
  const ids = assignIds(heads, (id) => draft.includes(`id="${id}"`))
  const sections = heads.map((h, i) => ({ id: ids[i], label: h.text }))
  globalThis.__TL_SECTIONS__ = { [path]: sections }

  let i = 0
  const html = page(path).replace(H2, (whole, attrs: string) => {
    if (/\bdata-toc-skip\b/.test(attrs)) return whole
    const id = ids[i++]
    return /\bid="/.test(attrs) ? whole : whole.replace('<h2', `<h2 id="${id}"`)
  })
  return { html, sections }
}
