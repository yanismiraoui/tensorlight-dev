import { Link } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { GLOSSARY_PAGES, glossaryDefFor } from '../data/glossaryPages'
import { GLOSSARY, GLOSSARY_BY_ID } from '../data/glossary'
import '../styles/glossary.css'

const TERM_PAGE = new Map(GLOSSARY_PAGES.map((p) => [p.glossaryId, p.slug]))

// every term, grouped under its first letter (digits under "#")
const LETTERS = (() => {
  const by = new Map<string, typeof GLOSSARY>()
  const sorted = [...GLOSSARY].sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
  for (const g of sorted) {
    const c = g.term.replace(/[^A-Za-z0-9]/g, '').charAt(0).toUpperCase()
    const k = /[A-Z]/.test(c) ? c : '#'
    by.set(k, [...(by.get(k) ?? []), g])
  }
  return [...by.entries()].sort(([a], [b]) => (a === '#' ? 1 : b === '#' ? -1 : a.localeCompare(b)))
})()

export default function GlossaryIndexPage() {
  return (
    <>
      <PageIntro eyebrow="Glossary" title={<>Words the field guide keeps using.</>}>
        Every term the guide leans on, defined in a sentence or two. Four of them have a full page that links to the
        simulator where you can watch the idea work; the rest are listed A to Z below.
      </PageIntro>

      <section className="section glossary-index">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Start here</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Four ideas worth a full page.</h2>
          </Reveal>
        </div>
        <ul className="glossary-index__list">
          {GLOSSARY_PAGES.map((page, i) => {
            const entry = GLOSSARY_BY_ID[page.glossaryId]
            return (
              <li key={page.slug} className="glossary-index__item">
                <Reveal delay={0.04 * i}>
                  <Link to={`/glossary/${page.slug}`} className="glossary-index__card panel ticks">
                    <span className="mono glossary-index__idx">{String(i + 1).padStart(2, '0')}</span>
                    <span className="glossary-index__term display">{entry?.term ?? page.headline}</span>
                    <p className="glossary-index__def">{glossaryDefFor(page)}</p>
                    <span className="glossary-index__go mono">Open →</span>
                  </Link>
                </Reveal>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="section az">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">A to Z</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>All {GLOSSARY.length} terms.</h2>
          </Reveal>
        </div>
        <nav className="az__jump" aria-label="Jump to a letter">
          {LETTERS.map(([k]) => (
            <a key={k} href={`#letter-${k === '#' ? 'num' : k}`} className="az__letter mono">
              {k}
            </a>
          ))}
        </nav>
        {LETTERS.map(([k, terms]) => (
          <div key={k} className="az__block" id={`letter-${k === '#' ? 'num' : k}`}>
            <span className="az__k display" aria-hidden>
              {k}
            </span>
            <dl className="az__list">
              {terms.map((g) => {
                const slug = TERM_PAGE.get(g.id)
                return (
                  <div key={g.id} id={`term-${g.id}`} className="az__item">
                    <dt>
                      {g.term}
                      {g.aliases?.length ? <span className="az__alias mono"> · {g.aliases.join(' · ')}</span> : null}
                    </dt>
                    <dd>
                      {g.def}{' '}
                      {slug && (
                        <Link to={`/glossary/${slug}`} className="az__more mono">
                          Full page →
                        </Link>
                      )}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </div>
        ))}
      </section>
    </>
  )
}
