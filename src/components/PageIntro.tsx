import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Reveal } from './Reveal'
import { LESSONS } from '../data/lessons'
import { guideStep, STOPS } from '../lib/guide'
import { jumpTo, useSections } from '../lib/sections'

/**
 * The top of a guide page: where you are in the guide, the title, the lede,
 * the questions the page answers, and a jump list of its sections.
 */
export default function PageIntro({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string
  title: ReactNode
  children?: ReactNode
}) {
  const { pathname } = useLocation()
  const lesson = LESSONS[pathname]
  const step = guideStep(pathname)
  const stop = STOPS.findIndex((s) => s.path === pathname) + 1
  const sections = useSections(pathname)

  return (
    <header className="page-intro section">
      <Reveal>
        <div className="page-intro__meta">
          <span className="eyebrow">{eyebrow}</span>
          {step?.group && stop > 0 && (
            <span className="page-intro__stop mono">
              {step.group} · Stop {stop} of {STOPS.length}
            </span>
          )}
        </div>
      </Reveal>
      <Reveal delay={0.05}>
        <h1 className="page-intro__title">{title}</h1>
      </Reveal>
      {children && (
        <Reveal delay={0.1}>
          <p className="page-intro__lede">{children}</p>
        </Reveal>
      )}

      {lesson && (
        <Reveal delay={0.15}>
          <div className="goals panel">
            <span className="goals__k mono">After this page you can answer</span>
            <ol className="goals__list">
              {lesson.asks.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ol>
            <span className="goals__date mono">Data last revised {lesson.updated}</span>
          </div>
        </Reveal>
      )}

      {sections.length >= 3 && (
        <nav className="toc" aria-label="On this page">
          <span className="toc__k mono">On this page</span>
          {sections.map((s) => (
            <a
              key={s.id}
              className="toc__chip mono"
              href={`#${s.id}`}
              onClick={(e) => {
                e.preventDefault()
                jumpTo(s.id)
              }}
            >
              {s.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  )
}
