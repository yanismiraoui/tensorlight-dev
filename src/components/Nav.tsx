import { useEffect, useState } from 'react'
import { NavLink, Link } from 'react-router-dom'

const LINKS = [
  { to: '/', label: 'Overview', end: true },
  { to: '/anatomy', label: 'Anatomy' },
  { to: '/memory', label: 'HBM' },
  { to: '/lineup', label: 'Lineup' },
  { to: '/scaling', label: 'Scaling' },
  { to: '/inference', label: 'Inference' },
  { to: '/ecosystem', label: 'Ecosystem' },
  { to: '/markets', label: 'Markets' },
]

export default function Nav() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={`nav ${scrolled ? 'nav--solid' : ''}`}>
      <Link to="/" className="nav__brand">
        <span className="nav__brand-mark" />
        TENSORLIGHT<span className="nav__brand-sub">// AI GPU FIELD GUIDE</span>
      </Link>
      <div className="nav__links">
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className={({ isActive }) => `nav__link mono ${isActive ? 'nav__link--active' : ''}`}
          >
            {l.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
