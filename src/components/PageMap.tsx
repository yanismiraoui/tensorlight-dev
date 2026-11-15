import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { assignIds, jumpTo, sectionLabel, setSections, useSections } from '../lib/sections'

/** find the page's sections (its h2s), give each an id, and publish the list */
function scan(path: string) {
  const heads = Array.from(document.querySelectorAll<HTMLElement>('#content h2:not([data-toc-skip])'))
  const labels = heads.map((h) => h.dataset.toc ?? sectionLabel(h.textContent ?? ''))
  const ids = assignIds(
    heads.map((h, i) => ({ id: h.id, text: labels[i] })),
    (id) => !!document.getElementById(id),
  )
  heads.forEach((h, i) => {
    if (!h.id) h.id = ids[i]
  })
  setSections(
    path,
    heads.map((_, i) => ({ id: ids[i], label: labels[i] })),
  )
}

/**
 * The reader's position on the page: a progress line under the nav and, on
 * wide screens, a rail of the page's sections with the current one lit.
 * Browser-only; the prerender carries the section list in the page intro.
 */
export default function PageMap() {
  const { pathname } = useLocation()
  const sections = useSections(pathname)
  const [active, setActive] = useState('')
  const [open, setOpen] = useState(false)
  const bar = useRef<HTMLSpanElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  // the drawer closes on Escape and on a new page, and hands focus back to its button
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // headings can arrive late (a lazy panel, a tab switch), so look again a few times, then slowly
  useLayoutEffect(() => {
    scan(pathname)
    const raf = requestAnimationFrame(() => scan(pathname))
    const t1 = window.setTimeout(() => scan(pathname), 300)
    const t2 = window.setTimeout(() => scan(pathname), 1000)
    const every = window.setInterval(() => scan(pathname), 2500)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(t1)
      clearTimeout(t2)
      clearInterval(every)
    }
  }, [pathname])

  useEffect(() => {
    let raf = 0
    const measure = () => {
      raf = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`
      const line = window.innerHeight * 0.4
      let cur = ''
      for (const s of sections) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top < line) cur = s.id
      }
      setActive(cur)
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [sections])

  return (
    <>
      <span className="read-progress" aria-hidden>
        <span ref={bar} />
      </span>
      {sections.length >= 2 && (
        <>
          <button
            ref={toggle}
            className={`toc-fab ${open ? 'toc-fab--open' : ''}`}
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="toc-drawer"
            aria-label={open ? 'Close the contents' : 'Contents of this page'}
          >
            <span aria-hidden className="toc-fab__icon" />
          </button>
          {open && <button className="toc-scrim" aria-label="Close the contents" tabIndex={-1} onClick={() => setOpen(false)} />}
          <nav id="toc-drawer" className={`toc-drawer panel ${open ? 'toc-drawer--open' : ''}`} aria-label="Contents of this page" hidden={!open}>
            <span className="toc-drawer__k mono">On this page</span>
            <ol className="toc-drawer__list">
              {sections.map((s, i) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className={`toc-drawer__a ${s.id === active ? 'toc-drawer__a--on' : ''}`}
                    aria-current={s.id === active ? 'location' : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      setOpen(false)
                      jumpTo(s.id)
                    }}
                  >
                    <span className="toc-drawer__n mono">{String(i + 1).padStart(2, '0')}</span>
                    {s.label}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </>
      )}
      {sections.length >= 3 && (
        <nav className="rail" aria-label="On this page">
          {sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className={`rail__dot ${s.id === active ? 'rail__dot--on' : ''}`}
              aria-current={s.id === active ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault()
                jumpTo(s.id)
              }}
            >
              <span className="rail__label mono">{s.label}</span>
            </a>
          ))}
        </nav>
      )}
    </>
  )
}
