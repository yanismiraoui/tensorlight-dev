import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { Gloss } from '../components/Gloss'
import Sources from '../components/Sources'
import { SEGMENTS, TRENDS, BOTTLENECKS } from '../data/ecosystem'

// the prerendered page has no animation, so its bars are drawn at full length
const SSR = typeof window === 'undefined'

// where each layer of the chain is explained in the guide
const EXPLAINED: Record<string, { to: string; label: string }> = {
  design: { to: '/lineup', label: 'The lineup' },
  memory: { to: '/memory', label: 'HBM' },
  interconnect: { to: '/scaling', label: 'Scaling' },
  foundry: { to: '/anatomy', label: 'Anatomy' },
  ip: { to: '/silicon', label: 'Custom silicon' },
}

export default function EcosystemPage() {
  return (
    <>
      <PageIntro eyebrow="The Ecosystem" title={<>It takes a whole stack.</>}>
        No single company makes a GPU. Behind every accelerator is a chain of specialists — foundries,
        memory makers, packaging, interconnect, IP — most invisible to the headlines. Here’s who builds
        what, where the field is heading, and what’s holding it back.
      </PageIntro>

      {/* value chain */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The value chain</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Five layers, many players.</h2>
          </Reveal>
        </div>

        <div className="eco-segments">
          {SEGMENTS.map((seg, i) => (
            <Reveal key={seg.id} delay={0.04 * i} className="eco-seg panel ticks">
              <div className="eco-seg__head" style={{ ['--c' as string]: seg.accent }}>
                <span className="eco-seg__title display">{seg.title}</span>
                <span className="mono eco-seg__tag">{seg.tagline}</span>
                {EXPLAINED[seg.id] && (
                  <Link to={EXPLAINED[seg.id].to} className="xlink mono">
                    Explained in {EXPLAINED[seg.id].label} →
                  </Link>
                )}
              </div>
              <div className="eco-seg__co">
                {seg.companies.map((c) => (
                  <div className="eco-co" key={c.name} style={{ ['--c' as string]: seg.accent }}>
                    <div className="eco-co__head">
                      <span className="eco-co__name">{c.name}</span>
                      {c.ticker && <span className="chip mono">{c.ticker}</span>}
                      <span className="mono eco-co__role">{c.role}</span>
                    </div>
                    <p className="eco-co__blurb">
                      <Gloss>{c.blurb}</Gloss>
                    </p>
                  </div>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <p className="compare__note mono">
            See how the market values these players → <Link to="/markets" className="eco-link">Markets</Link>
          </p>
        </Reveal>
      </section>

      {/* trends */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Where it’s going</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Eight trends shaping AI silicon.</h2>
          </Reveal>
        </div>
        <div className="trend-grid">
          {TRENDS.map((t, i) => (
            <Reveal key={t.title} delay={0.04 * i} className="trend-card panel ticks">
              <span className="mono trend-card__n">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="trend-card__title">{t.title}</h3>
              <p className="trend-card__blurb">
                <Gloss>{t.blurb}</Gloss>
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* bottlenecks */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">What’s holding it back</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>The bottlenecks.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              The constraint on AI compute has moved off the die. Today the gating factors are memory,
              packaging, and power — not transistors. The bar is a <strong>severity score</strong> —
              our editorial read of how binding each constraint is right now, from 0 to 100, not a
              measured figure.
            </p>
          </Reveal>
        </div>
        <div className="bottlenecks">
          {BOTTLENECKS.map((b, i) => (
            <Reveal key={b.title} delay={0.04 * i} className="bottleneck panel ticks">
              <div className="bottleneck__head">
                <span className="bottleneck__title">{b.title}</span>
                <span className="mono bottleneck__pct">{Math.round(b.severity * 100)}</span>
              </div>
              <div className="bar__track bottleneck__track">
                <motion.span
                  className="bar__fill bottleneck__fill"
                  initial={{ width: SSR ? `${b.severity * 100}%` : 0 }}
                  whileInView={{ width: `${b.severity * 100}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <p className="bottleneck__blurb">
                <Gloss>{b.blurb}</Gloss>
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      <Sources
        note="Company roles and the trends/bottlenecks here are an editorial read of the AI-silicon landscape, current as of November 2026. Bottleneck severity scores are our own qualitative ranking (0–100), not a measured metric."
        items={[
          { label: 'NVIDIA, AMD, TSMC, SK hynix, Micron & Samsung investor materials and product briefings' },
          { label: 'TrendForce / SemiAnalysis reporting on HBM & CoWoS capacity' },
          { label: 'Company filings for tickers shown (SEC EDGAR)', href: 'https://www.sec.gov/search-filings' },
        ]}
      />
    </>
  )
}
