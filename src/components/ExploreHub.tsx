import { Link } from 'react-router-dom'
import { Reveal } from './Reveal'
import { GUIDE_GROUPS, STOPS, stepsIn } from '../lib/guide'
import { capital, inWords } from '../lib/words'

/** The route map: every stop of the guide in reading order, grouped, each with the one idea it argues. */
export default function ExploreHub() {
  return (
    <section id="explore" className="section route">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">The route</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>{capital(inWords(STOPS.length))} stops, in order.</h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>
            Each page argues one idea and hands you to the next. Read them in order for the whole story, or jump
            straight to the question you came with.
          </p>
        </Reveal>
      </div>

      <ol className="route__groups">
        {GUIDE_GROUPS.map((g, gi) => (
          <li key={g.name} className="route__group" style={{ ['--c' as string]: g.accent }}>
            <Reveal className="route__group-head">
              <span className="route__part mono">Part {gi + 1}</span>
              <h3 className="route__group-t">{g.name}</h3>
              <p className="route__group-b">{g.blurb}</p>
            </Reveal>
            <ol className="route__stops">
              {stepsIn(g.name).map((s, i) => (
                <li key={s.path} className="route__cell">
                  <Reveal delay={0.05 * i} className="route__reveal">
                    <Link to={s.path} className="route__stop panel">
                      <span className="route__n mono">{String(STOPS.indexOf(s) + 1).padStart(2, '0')}</span>
                      <span className="route__label display">{s.label}</span>
                      <span className="route__thesis">{s.thesis}</span>
                      <span className="route__short">{s.short}</span>
                      <span className="route__go mono">Go →</span>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>

      <Reveal>
        <p className="route__aside">
          Stuck on a word? <Link to="/glossary">The glossary</Link> defines every term the guide uses, and search (
          <kbd className="mono">/</kbd>) finds any chip, model or section.
        </p>
      </Reveal>
    </section>
  )
}
