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

function Layout() {
  return (
    <main>
      <div className="backdrop" />
      <Nav />
      <Outlet />
      <PageNav />
      <Footer />
    </main>
  )
}

export function render(path: string): string {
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
        </Route>
      </Routes>
    </StaticRouter>,
  )
}
