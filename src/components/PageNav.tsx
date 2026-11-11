import { Link, useLocation } from 'react-router-dom'
import { guideNeighbours, guideStep, STOPS, type GuideStep } from '../lib/guide'

const two = (n: number) => String(n).padStart(2, '0')
const where = (s: GuideStep) => (s.group ? `${s.group} · Stop ${two(STOPS.indexOf(s) + 1)}` : 'Start')

/**
 * The pager at the foot of every guide page: where you are in the route, the
 * stop before and the stop after. Renders nothing on pages outside the guide.
 */
export default function PageNav() {
  const { pathname } = useLocation()
  const step = guideStep(pathname)
  const { prev, next } = guideNeighbours(pathname)
  if (!step) return null
  const pos = STOPS.indexOf(step) + 1

  return (
    <nav className="pagenav" aria-label="Guide navigation">
      <div className="pager__track" aria-hidden>
        {STOPS.map((s, i) => (
          <span key={s.path} className={`pager__pip ${i + 1 < pos ? 'pager__pip--done' : ''} ${i + 1 === pos ? 'pager__pip--on' : ''}`} />
        ))}
      </div>
      <div className="pagenav__inner">
        {prev ? (
          <Link to={prev.path} className="pagenav__card pagenav__card--prev panel ticks">
            <span className="pagenav__dir mono">← Previous · {where(prev)}</span>
            <span className="pagenav__label display">{prev.label}</span>
            <span className="pagenav__blurb">{prev.short}</span>
          </Link>
        ) : (
          <span className="pagenav__card pagenav__card--empty" aria-hidden />
        )}

        <span className="pagenav__progress mono">
          {pos ? (
            <>
              Stop {two(pos)} / {two(STOPS.length)}
            </>
          ) : (
            'Start'
          )}
        </span>

        {next ? (
          <Link to={next.path} className="pagenav__card pagenav__card--next panel ticks">
            <span className="pagenav__dir mono">Next · {where(next)} →</span>
            <span className="pagenav__label display">{next.label}</span>
            <span className="pagenav__blurb">{next.thesis}</span>
          </Link>
        ) : (
          <Link to="/" className="pagenav__card pagenav__card--next panel ticks">
            <span className="pagenav__dir mono">Back to start ↺</span>
            <span className="pagenav__label display">Overview</span>
            <span className="pagenav__blurb">That was the last stop. The route map is on the first page.</span>
          </Link>
        )}
      </div>
    </nav>
  )
}
