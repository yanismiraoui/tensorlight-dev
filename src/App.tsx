import { useEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom'
import Nav from './components/Nav'
import Footer from './components/Footer'
import PageNav from './components/PageNav'
import Seo from './components/Seo'
import { SharedCanvas } from './three/Scene'
import CanvasBoundary from './components/CanvasBoundary'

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
import NotFound from './pages/NotFound'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) {
      const id = hash.replace(/^#/, '')
      // Defer so the destination route has mounted (e.g. /#matmul from glossary).
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' })
      })
      return
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, hash])
  return null
}

function RouteHead() {
  const { pathname } = useLocation()
  return <Seo path={pathname} />
}

function Layout() {
  const root = useRef<HTMLElement | null>(null)
  return (
    <main ref={root}>
      <div className="backdrop" />
      <ScrollToTop />
      <RouteHead />
      <Nav />

      <Outlet />
      <PageNav />
      <Footer />

      {/* one WebGL context for the whole app; each <View> scissors a region */}
      <CanvasBoundary>
        <SharedCanvas eventSource={root} />
      </CanvasBoundary>

      <div className="overlay-fx" />
      <div className="vignette" />
    </main>
  )
}

export default function App() {
  return (
    <BrowserRouter>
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
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
