import { Link } from 'react-router-dom'
import { GUIDE_GROUPS, stepsIn } from '../lib/guide'
import { SITE } from '../seo'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <div className="footer__top foot__top">
          <div className="footer__brandcol">
            <div className="footer__brand display">
              TENSORLIGHT<span className="footer__brand-sub mono"> // AI GPU FIELD GUIDE</span>
            </div>
            <p className="footer__note">An interactive field guide to the hardware behind modern AI.</p>
            <Link to="/" className="footer__link">
              Overview
            </Link>
          </div>

          {GUIDE_GROUPS.map((g) => (
            <nav key={g.name} className="footer__col" aria-label={g.name}>
              <span className="footer__col-h mono" style={{ color: g.accent }}>
                {g.name}
              </span>
              {stepsIn(g.name).map((s) => (
                <Link key={s.path} to={s.path} className="footer__link">
                  {s.label}
                </Link>
              ))}
            </nav>
          ))}

          <nav className="footer__col" aria-label="Reference">
            <span className="footer__col-h mono">Reference</span>
            <Link to="/glossary" className="footer__link">
              Glossary
            </Link>
            <a className="footer__link" href={SITE.authorUrl} target="_blank" rel="noopener noreferrer">
              Built by {SITE.author} ↗
            </a>
            <a className="footer__link" href="https://finance.yahoo.com" target="_blank" rel="noopener noreferrer">
              Market data: Yahoo Finance ↗
            </a>
          </nav>
        </div>

        <div className="footer__meta mono">
          <span>Every guide page shows when its data was last revised</span>
          <span>Vendor figures are the vendors’ own; estimates are marked</span>
          <span>Not investment advice</span>
          <span>© {new Date().getFullYear()}</span>
        </div>
      </div>
    </footer>
  )
}
