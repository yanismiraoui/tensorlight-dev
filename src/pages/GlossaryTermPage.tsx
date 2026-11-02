import { Link, Navigate, useParams } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { Gloss } from '../components/Gloss'
import {
  GLOSSARY_PAGE_BY_SLUG,
  GLOSSARY_PAGES,
  glossaryDefFor,
} from '../data/glossaryPages'
import { GLOSSARY_BY_ID } from '../data/glossary'
import '../styles/glossary.css'

export default function GlossaryTermPage() {
  const { slug } = useParams<{ slug: string }>()
  const page = slug ? GLOSSARY_PAGE_BY_SLUG[slug] : undefined
  if (!page) return <Navigate to="/glossary" replace />

  const entry = GLOSSARY_BY_ID[page.glossaryId]
  const related = page.related
    .map((s) => GLOSSARY_PAGE_BY_SLUG[s])
    .filter(Boolean)

  return (
    <>
      <PageIntro eyebrow={page.eyebrow} title={<>{page.headline}</>}>
        <Gloss>{glossaryDefFor(page)}</Gloss>
      </PageIntro>

      <section className="section glossary-term">
        <div className="glossary-term__body">
          {page.body.map((para, i) => (
            <Reveal key={i} delay={0.05 * i}>
              <p>
                <Gloss>{para}</Gloss>
              </p>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.15}>
          <div className="glossary-term__see panel ticks">
            <span className="eyebrow">See it on TensorLight</span>
            <ul className="glossary-term__links">
              {page.seeAlso.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="glossary-term__link">
                    <span className="glossary-term__link-label">{link.label}</span>
                    <span className="glossary-term__link-note">{link.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        {related.length > 0 && (
          <Reveal delay={0.2}>
            <nav className="glossary-term__related" aria-label="Related glossary terms">
              <span className="mono glossary-term__related-label">Related terms</span>
              <div className="glossary-term__related-list">
                {related.map((r) => (
                  <Link key={r.slug} to={`/glossary/${r.slug}`} className="glossary-term__chip mono">
                    {GLOSSARY_BY_ID[r.glossaryId]?.term ?? r.headline}
                  </Link>
                ))}
                <Link to="/glossary" className="glossary-term__chip mono glossary-term__chip--index">
                  All glossary →
                </Link>
              </div>
            </nav>
          </Reveal>
        )}

        {/* Keep a quiet index of every term so prerendered HTML stays dense enough. */}
        <p className="glossary-term__foot mono">
          TensorLight glossary ·{' '}
          {GLOSSARY_PAGES.map((p, i) => (
            <span key={p.slug}>
              {i > 0 && ' · '}
              <Link to={`/glossary/${p.slug}`}>{GLOSSARY_BY_ID[p.glossaryId]?.term ?? p.headline}</Link>
            </span>
          ))}
          {entry?.aliases?.length ? (
            <>
              {' '}
              · also called {entry.aliases.join(', ')}
            </>
          ) : null}
        </p>
      </section>
    </>
  )
}
