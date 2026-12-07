import { Component, lazy, Suspense, useEffect, useRef, type ReactNode, type SyntheticEvent } from 'react'
import { BrowserRouter, Routes, Route, Outlet, useLocation } from 'react-router-dom'
import Nav from './components/Nav'
import Footer from './components/Footer'
import PageNav from './components/PageNav'
import PageOutro from './components/PageOutro'
import PageMap from './components/PageMap'
import Seo from './components/Seo'
import CanvasBoundary from './components/CanvasBoundary'
import { PAGES, GlossaryTerm, ModelDetail, HardwareDetail, NotFoundPage, preloadPath, preloadNext } from './routes'
import { useCanvasWanted } from './lib/canvasGate'
import { endBoot } from './lib/boot'

// three.js and the shared canvas load only once a page actually draws in 3D
const Canvas3D = lazy(() => import('./three/Scene').then((m) => ({ default: m.SharedCanvas })))

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) {
      // 'instant', not 'auto': auto would follow the stylesheet's smooth scrolling
      window.scrollTo({ top: 0, behavior: 'instant' })
      return
    }
    // the target can mount a few frames after the route does (a section id set by PageMap)
    const id = decodeURIComponent(hash.slice(1))
    let raf = 0
    let tries = 0
    const go = () => {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' })
      else if (tries++ < 20) raf = requestAnimationFrame(go)
    }
    raf = requestAnimationFrame(go)
    return () => cancelAnimationFrame(raf)
  }, [pathname, hash])
  return null
}

const STALE_CHUNK = /dynamically imported module|Importing a module script failed|Failed to fetch|error loading/i

/** catches a page that failed to load or render, so one broken route never blanks the site */
class RouteBoundary extends Component<{ children: ReactNode }, { error: unknown }> {
  state = { error: null as unknown }
  static getDerivedStateFromError(error: unknown) {
    return { error }
  }
  componentDidCatch(error: unknown) {
    // after a deploy the old page's chunk names are gone: one reload picks up the new build
    if (!STALE_CHUNK.test(String((error as Error)?.message ?? error))) return
    try {
      const last = Number(sessionStorage.getItem('tl-reload') ?? 0)
      if (Date.now() - last < 10_000) return
      sessionStorage.setItem('tl-reload', String(Date.now()))
    } catch {
      return
    }
    window.location.reload()
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <section className="section route-error">
        <span className="eyebrow">Something broke</span>
        <h1 className="route-error__title">This page didn’t load.</h1>
        <p className="route-error__lede">It may be a dropped connection or a new version of the site. Reloading usually fixes it.</p>
        <button className="btn btn--solid" onClick={() => window.location.reload()}>
          Reload the page
        </button>
      </section>
    )
  }
}

function Layout() {
  const root = useRef<HTMLElement | null>(null)
  const { pathname } = useLocation()
  const canvas = useCanvasWanted()

  // child effects have run by now, so anything on screen at load has been left alone
  useEffect(endBoot, [])

  // once this page has settled, fetch the next stop so the pager feels instant
  useEffect(() => {
    const data = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    if (data) return
    const id = window.setTimeout(() => preloadNext(pathname), 2500)
    return () => clearTimeout(id)
  }, [pathname])

  // a pointer or focus on an internal link is enough of a hint to fetch its page
  const warm = (e: SyntheticEvent) => {
    const href = (e.target as Element).closest?.('a[href^="/"]')?.getAttribute('href')
    if (href && !href.startsWith('//') && !/\.\w+($|[?#])/.test(href)) void preloadPath(href)
  }

  const skip = (e: SyntheticEvent) => {
    e.preventDefault()
    const el = document.getElementById('content')
    el?.focus({ preventScroll: true })
    el?.scrollIntoView({ block: 'start' })
  }

  return (
    <main ref={root} onMouseOver={warm} onFocus={warm} onTouchStart={warm}>
      <a className="skip-link" href="#content" onClick={skip}>
        Skip to content
      </a>
      <div className="backdrop" />
      <ScrollToTop />
      <Seo path={pathname} />
      <Nav />
      <PageMap />

      <div id="content" tabIndex={-1}>
        {/* Suspense sits outside the keyed boundary: during a navigation the old page stays up until the new one is ready */}
        <Suspense fallback={<div className="route-wait" />}>
          <RouteBoundary key={pathname}>
            <Outlet />
          </RouteBoundary>
        </Suspense>
      </div>
      <PageOutro key={pathname} />
      <PageNav />
      <Footer />

      {/* one WebGL context for the whole app; each <View> scissors a region */}
      {canvas && (
        <CanvasBoundary>
          <Suspense fallback={null}>
            <Canvas3D eventSource={root} />
          </Suspense>
        </CanvasBoundary>
      )}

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
          {Object.entries(PAGES).map(([path, Page]) =>
            path === '/' ? <Route key={path} index element={<Page />} /> : <Route key={path} path={path.slice(1)} element={<Page />} />,
          )}
          <Route path="glossary/:slug" element={<GlossaryTerm />} />
          <Route path="models/:id" element={<ModelDetail />} />
          <Route path="hardware/:id" element={<HardwareDetail />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
