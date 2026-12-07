// Client-side route table. Every page is its own chunk, so a visitor who
// lands on /markets never downloads the 3D engine the anatomy page needs.
// (The prerender in entry-server.tsx imports the pages directly instead.)
import { lazyPage, type LazyPage } from './lib/lazyPage'
import { guideNeighbours } from './lib/guide'

export const PAGES: Record<string, LazyPage> = {
  '/': lazyPage(() => import('./pages/Home')),
  '/anatomy': lazyPage(() => import('./pages/AnatomyPage')),
  '/memory': lazyPage(() => import('./pages/MemoryPage')),
  '/inference': lazyPage(() => import('./pages/InferencePage')),
  '/scaling': lazyPage(() => import('./pages/ScalingPage')),
  '/lineup': lazyPage(() => import('./pages/LineupPage')),
  '/silicon': lazyPage(() => import('./pages/SiliconPage')),
  '/models': lazyPage(() => import('./pages/ModelsPage')),
  '/ecosystem': lazyPage(() => import('./pages/EcosystemPage')),
  '/markets': lazyPage(() => import('./pages/MarketsPage')),
  '/glossary': lazyPage(() => import('./pages/GlossaryIndexPage')),
}
export const GlossaryTerm = lazyPage(() => import('./pages/GlossaryTermPage'))
export const HardwareDetail = lazyPage(() => import('./pages/HardwarePage'))
export const ModelDetail = lazyPage(() => import('./pages/ModelPage'))
export const NotFoundPage = lazyPage(() => import('./pages/NotFound'))

const clean = (pathname: string) => pathname.split(/[?#]/)[0].replace(/\/+$/, '') || '/'

function pageFor(pathname: string): LazyPage {
  const p = clean(pathname)
  return PAGES[p] ?? (p.startsWith('/glossary/') ? GlossaryTerm : p.startsWith('/models/') ? ModelDetail : p.startsWith('/hardware/') ? HardwareDetail : NotFoundPage)
}

/** fetch the chunk for a path: on boot for the current page, and when a link shows intent */
export function preloadPath(pathname: string): Promise<void> {
  return pageFor(pathname).preload()
}

/** once the page has settled, warm up the next stop in the guide */
export function preloadNext(pathname: string) {
  const next = guideNeighbours(clean(pathname)).next
  if (next) void preloadPath(next.path)
}
