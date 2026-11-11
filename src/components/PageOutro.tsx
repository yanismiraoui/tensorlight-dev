import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { LESSONS } from '../data/lessons'

const LETTERS = ['A', 'B', 'C', 'D', 'E']

/** where the options start, so the right answer isn't always in the same slot */
function offsetFor(path: string, n: number): number {
  let h = 7
  for (const c of path) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % n
}

/**
 * The end of a guide page: the short version, then one question to answer
 * before moving on. The answer and its reasoning appear on the first pick.
 */
export default function PageOutro() {
  const { pathname } = useLocation()
  const lesson = LESSONS[pathname]
  const [picked, setPicked] = useState<number | null>(null)
  if (!lesson) return null

  const { check } = lesson
  const n = check.options.length
  const start = offsetFor(pathname, n)
  const order = check.options.map((_, i) => (i + start) % n)
  const answered = picked !== null
  const right = picked === check.answer

  return (
    <section className="outro section" aria-label="Recap and check">
      <div className="outro__grid">
        <div className="outro__recap panel ticks">
          <span className="eyebrow">Recap</span>
          <h2 className="outro__title" data-toc-skip>
            The short version
          </h2>
          <ol className="outro__list">
            {lesson.recap.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </div>

        <div className="outro__check panel ticks">
          <span className="eyebrow">Check yourself</span>
          <h2 className="outro__q" data-toc-skip>
            {check.q}
          </h2>
          <div className="outro__opts" role="group" aria-label="Answers">
            {order.map((opt, slot) => {
              const state = !answered ? '' : opt === check.answer ? 'outro__opt--right' : opt === picked ? 'outro__opt--wrong' : 'outro__opt--dim'
              return (
                <button
                  key={opt}
                  className={`outro__opt ${state}`}
                  onClick={() => !answered && setPicked(opt)}
                  aria-disabled={answered || undefined}
                  aria-pressed={opt === picked}
                >
                  <span className="outro__key mono">{LETTERS[slot]}</span>
                  <span>{check.options[opt]}</span>
                </button>
              )
            })}
          </div>
          <p className="outro__why" role="status" aria-live="polite">
            {answered && (
              <>
                <strong className={right ? 'outro__verdict outro__verdict--right' : 'outro__verdict'}>
                  {right ? 'Right.' : 'Not quite.'}
                </strong>{' '}
                {check.why}
              </>
            )}
          </p>
          {!answered && <p className="outro__nudge mono">Pick one. The reasoning shows either way.</p>}
        </div>
      </div>
    </section>
  )
}
