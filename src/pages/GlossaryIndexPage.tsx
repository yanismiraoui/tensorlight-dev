import { Link } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { GLOSSARY_PAGES, glossaryDefFor } from '../data/glossaryPages'
import { GLOSSARY_BY_ID } from '../data/glossary'
import '../styles/glossary.css'

export default function GlossaryIndexPage() {
  return (
    <>
      <PageIntro eyebrow="Glossary" title={<>Words the field guide keeps using.</>}>
        Short definitions of the terms that show up across TensorLight — each one links to the
        interactive section that demonstrates the idea. No padded specs; just the site’s own wording.
      </PageIntro>

      <section className="section glossary-index">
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
    </>
  )
}
