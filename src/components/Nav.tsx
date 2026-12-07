import { lazy, Suspense, useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { NavLink, Link, useLocation } from 'react-router-dom'
import { GUIDE_GROUPS, STOPS, stepsIn, guideStep } from '../lib/guide'
import { useSections, jumpTo } from '../lib/sections'

// kept as a function so the chunk can be fetched before the palette is opened:
// keys typed right after "/" would otherwise be lost while it downloads
const loadPalette = () => import('./SearchPalette')
const SearchPalette = lazy(loadPalette)

const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const isTyping = (el: EventTarget | null) =>
  el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))

const link = ({ isActive }: { isActive: boolean }) => `topbar__link mono ${isActive ? 'topbar__link--on' : ''}`

/**
 * The top bar. Wide screens get the whole guide inline, grouped the way it is
 * meant to be read; narrower ones get the current page, search and a menu
 * sheet. Everything is generated from lib/guide.ts.
 */
export default function Nav() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const [mac, setMac] = useState(true)
  const menuBtn = useRef<HTMLButtonElement>(null)
  const searchBtn = useRef<HTMLButtonElement>(null)
  // the palette's state as the key handler needs it: known before React has re-rendered
  const open = useRef(false)
  const typed = useRef('')
  const sheet = useRef<HTMLDivElement>(null)
  const sections = useSections(pathname)
  const here =
    guideStep(pathname)?.label ?? (pathname.startsWith('/glossary') ? 'Glossary' : pathname.startsWith('/models/') ? (guideStep('/models')?.label ?? '') : pathname.startsWith('/hardware/') ? (guideStep('/silicon')?.label ?? '') : '')

  useEffect(() => setMac(isMac()), [])

  // fetch the palette once the page has settled, unless the visitor asked to save data
  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (conn?.saveData) return
    const id = setTimeout(loadPalette, 1500)
    return () => clearTimeout(id)
  }, [])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // a navigation closes the menu
  useEffect(() => setMenu(false), [pathname])

  // ⌘K / Ctrl+K anywhere, "/" when not typing
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setMenu(false)
        typed.current = ''
        open.current = !open.current
        setSearch(open.current)
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault()
        setMenu(false)
        typed.current = ''
        open.current = true
        setSearch(true)
      } else if (
        open.current &&
        e.key.length === 1 &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !(e.target as Element).closest?.('.palette')
      ) {
        // typed faster than the palette could open: hand the key to its box, or keep it until the box exists
        const box = document.querySelector<HTMLInputElement>('.palette__input')
        if (box) box.focus()
        else {
          e.preventDefault()
          typed.current += e.key
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // the sheet behaves like a dialog: the page behind it doesn't scroll, focus starts inside
  useEffect(() => {
    if (!menu) return
    const root = document.documentElement
    const was = root.style.overflow
    root.style.overflow = 'hidden'
    sheet.current?.querySelector<HTMLElement>('a, button')?.focus()
    // it only exists below the inline-nav breakpoint
    const wide = window.matchMedia('(min-width: 1280px)')
    const onWide = () => wide.matches && setMenu(false)
    wide.addEventListener('change', onWide)
    return () => {
      root.style.overflow = was
      wide.removeEventListener('change', onWide)
    }
  }, [menu])

  const closeMenu = useCallback((refocus = true) => {
    setMenu(false)
    if (refocus) menuBtn.current?.focus()
  }, [])

  const onSheetKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      closeMenu()
      return
    }
    if (e.key !== 'Tab' || !sheet.current) return
    // keep Tab inside: the menu button, then everything in the sheet
    const items = [menuBtn.current!, ...sheet.current.querySelectorAll<HTMLElement>('a, button')]
    const first = items[0]
    const last = items[items.length - 1]
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  const openSearch = () => {
    setMenu(false)
    typed.current = ''
    open.current = true
    setSearch(true)
  }
  const closeSearch = useCallback(() => {
    setSearch(false)
    typed.current = ''
    open.current = false
    // back to wherever the search was opened from, if it is still showing
    const btn = searchBtn.current
    if (btn && btn.offsetParent !== null) btn.focus()
  }, [])

  return (
    <>
      <nav
        className={`topbar ${scrolled || menu ? 'topbar--solid' : ''}`}
        aria-label="Primary"
        onKeyDown={menu ? onSheetKey : undefined}
      >
        <Link to="/" className="topbar__brand" aria-label="Tensorlight, home">
          <span className="topbar__mark" aria-hidden />
          <span className="topbar__name">TENSORLIGHT</span>
        </Link>

        <div className="topbar__links">
          <NavLink to="/" end className={link}>
            Overview
          </NavLink>
          {GUIDE_GROUPS.map((g) => (
            <span key={g.name} className="topbar__group" style={{ ['--c' as string]: g.accent }}>
              <span className="topbar__group-k mono">{g.name}</span>
              <span className="topbar__group-links">
                {stepsIn(g.name).map((s) => (
                  <NavLink key={s.path} to={s.path} className={link}>
                    {s.label}
                  </NavLink>
                ))}
              </span>
            </span>
          ))}
          <NavLink to="/glossary" className={link}>
            Glossary
          </NavLink>
        </div>

        {here && (
          <span className="topbar__here mono" aria-hidden>
            {here}
          </span>
        )}

        <div className="topbar__tools">
          <button
            ref={searchBtn}
            className="topbar__search mono"
            onClick={openSearch}
            onPointerEnter={loadPalette}
            onFocus={loadPalette}
            aria-label="Search the guide"
            aria-haspopup="dialog"
          >
            <SearchIcon />
            <span className="topbar__search-t">Search</span>
            <kbd className="topbar__kbd">{mac ? '⌘K' : 'Ctrl K'}</kbd>
          </button>
          <button
            ref={menuBtn}
            className={`topbar__menu-btn ${menu ? 'topbar__menu-btn--open' : ''}`}
            onClick={() => (menu ? closeMenu() : setMenu(true))}
            aria-expanded={menu}
            aria-controls="site-menu"
            aria-label={menu ? 'Close the menu' : 'Open the menu'}
          >
            <span aria-hidden />
            <span aria-hidden />
          </button>
        </div>
      </nav>

      {menu && (
        <div
          className="menu"
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          ref={sheet}
          onKeyDown={onSheetKey}
        >
          <div className="menu__inner">
            <button className="menu__search mono" onClick={openSearch} onPointerEnter={loadPalette} onFocus={loadPalette}>
              <SearchIcon />
              Search pages, terms, chips, models
            </button>

            <NavLink to="/" end className={({ isActive }) => `menu__home ${isActive ? 'menu__link--on' : ''}`}>
              <span className="menu__n mono">00</span>
              <span className="menu__t">
                <strong className="display">Overview</strong>
                <span>What a GPU is and why AI runs on it</span>
              </span>
            </NavLink>

            <div className="menu__groups">
              {GUIDE_GROUPS.map((g) => (
                <section key={g.name} className="menu__group" style={{ ['--c' as string]: g.accent }}>
                  <h2 className="menu__group-h mono">{g.name}</h2>
                  <p className="menu__group-b">{g.blurb}</p>
                  {stepsIn(g.name).map((s) => (
                    <NavLink
                      key={s.path}
                      to={s.path}
                      className={({ isActive }) => `menu__link ${isActive ? 'menu__link--on' : ''}`}
                    >
                      <span className="menu__n mono">{String(STOPS.indexOf(s) + 1).padStart(2, '0')}</span>
                      <span className="menu__t">
                        <strong className="display">{s.label}</strong>
                        <span>{s.short}</span>
                      </span>
                    </NavLink>
                  ))}
                </section>
              ))}
            </div>

            {sections.length >= 3 && (
              <section className="menu__here">
                <h2 className="menu__group-h mono">On this page</h2>
                <div className="menu__chips">
                  {sections.map((s) => (
                    <a
                      key={s.id}
                      href={`#${s.id}`}
                      className="toc__chip mono"
                      onClick={(e) => {
                        e.preventDefault()
                        closeMenu(false)
                        requestAnimationFrame(() => jumpTo(s.id))
                      }}
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </section>
            )}

            <NavLink to="/glossary" className={({ isActive }) => `menu__gloss mono ${isActive ? 'menu__link--on' : ''}`}>
              Glossary: every term, A to Z →
            </NavLink>
          </div>
        </div>
      )}

      {search && (
        <Suspense fallback={null}>
          <SearchPalette onClose={closeSearch} seed={() => typed.current} />
        </Suspense>
      )}
    </>
  )
}

function SearchIcon() {
  return (
    <svg className="icon-search" viewBox="0 0 16 16" width="14" height="14" aria-hidden>
      <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.6 10.6 14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}
