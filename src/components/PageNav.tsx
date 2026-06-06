import { Link, useLocation } from 'react-router-dom'
import { guideNeighbours, GUIDE } from '../lib/guide'

/**
 * Prev/next rail rendered at the foot of every guide page, turning the
 * separate pages into a single guided tour. Renders nothing on routes that
 * aren't part of the guide (e.g. 404).
 */
export default function PageNav() {
  const { pathname } = useLocation()
  const { prev, next } = guideNeighbours(pathname)
  if (!prev && !next) return null

  const pos = GUIDE.findIndex((s) => s.path === pathname) + 1

  return (
    <nav className="pagenav" aria-label="Guide navigation">
      <div className="pagenav__inner">
        {prev ? (
          <Link to={prev.path} className="pagenav__card pagenav__card--prev panel ticks">
            <span className="pagenav__dir mono">← Previous</span>
            <span className="pagenav__label display">{prev.label}</span>
            <span className="pagenav__blurb">{prev.short}</span>
          </Link>
        ) : (
          <span className="pagenav__card pagenav__card--empty" aria-hidden />
        )}

        <span className="pagenav__progress mono">
          {String(pos).padStart(2, '0')} / {String(GUIDE.length).padStart(2, '0')}
        </span>

        {next ? (
          <Link to={next.path} className="pagenav__card pagenav__card--next panel ticks">
            <span className="pagenav__dir mono">Next →</span>
            <span className="pagenav__label display">{next.label}</span>
            <span className="pagenav__blurb">{next.short}</span>
          </Link>
        ) : (
          <Link to="/" className="pagenav__card pagenav__card--next panel ticks">
            <span className="pagenav__dir mono">Back to start ↺</span>
            <span className="pagenav__label display">Overview</span>
            <span className="pagenav__blurb">You’ve reached the end of the guide</span>
          </Link>
        )}
      </div>
    </nav>
  )
}
