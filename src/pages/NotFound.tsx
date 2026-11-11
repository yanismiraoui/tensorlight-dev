import { Link, useLocation } from 'react-router-dom'
import { GUIDE } from '../lib/guide'

export default function NotFound() {
  const { pathname } = useLocation()

  return (
    <section className="section notfound">
      <div className="notfound__inner">
        <span className="eyebrow">Error 404</span>
        <h1 className="notfound__code display glitch-line" data-text="404">
          404
        </h1>
        <h2 className="notfound__title" data-toc-skip>Signal lost.</h2>
        <p className="notfound__lede">
          There’s nothing wired up at{' '}
          <code className="notfound__path mono">{pathname}</code>. The trace runs off the die — let’s
          get you back to the field guide.
        </p>

        <div className="notfound__actions">
          <Link className="btn btn--on" to="/">
            ← Back to overview
          </Link>
        </div>

        <div className="notfound__map">
          <span className="mono notfound__map-label">Jump to a section</span>
          <div className="notfound__links">
            {GUIDE.map((p) => (
              <Link key={p.path} to={p.path} className="notfound__link mono">
                <span className="notfound__link-label">{p.label}</span>
                <span className="notfound__link-blurb">{p.short}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
