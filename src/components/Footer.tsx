import { Link } from 'react-router-dom'
import { GUIDE } from '../lib/guide'
import { SITE } from '../seo'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__top">
          <div className="footer__brandcol">
            <div className="footer__brand display">
              TENSORLIGHT<span className="footer__brand-sub mono"> // AI GPU FIELD GUIDE</span>
            </div>
            <p className="footer__note">An interactive teardown of the GPUs behind modern AI.</p>
          </div>

          <nav className="footer__col" aria-label="Explore">
            <span className="footer__col-h mono">Explore</span>
            {GUIDE.map((s) => (
              <Link key={s.path} to={s.path} className="footer__link">
                {s.label}
              </Link>
            ))}
          </nav>

          <nav className="footer__col" aria-label="About">
            <span className="footer__col-h mono">About</span>
            <a className="footer__link" href={SITE.repo} target="_blank" rel="noopener noreferrer">
              Source on GitHub ↗
            </a>
            <a className="footer__link" href={SITE.authorUrl} target="_blank" rel="noopener noreferrer">
              Built by {SITE.author} ↗
            </a>
            <a className="footer__link" href="https://finance.yahoo.com" target="_blank" rel="noopener noreferrer">
              Market data: Yahoo Finance ↗
            </a>
          </nav>
        </div>

        <div className="footer__meta mono">
          <span>NVIDIA · AMD · TSMC · SK hynix</span>
          <span>Specs current as of {SITE.dataAsOf}</span>
          <span>Not investment advice</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  )
}
