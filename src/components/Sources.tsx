import type { ReactNode } from 'react'
import { Reveal } from './Reveal'

export interface Source {
  label: string
  /** Optional outbound link. */
  href?: string
}

/**
 * Small "Sources & notes" footer for content pages — keeps the editorial /
 * peak-spec claims honest by naming where the numbers come from.
 */
export interface Note {
  text: ReactNode
  href?: string
}

/**
 * notes: numbered, in the order their <Fn n> markers appear in the page, each
 * with a link back up to where it was cited.
 */
export default function Sources({ note, items, notes }: { note?: string; items: Source[]; notes?: Note[] }) {
  return (
    <section className="section sources">
      <Reveal>
        <div className="sources__inner panel ticks">
          <span className="mono sources__label">Sources &amp; notes</span>
          {notes && notes.length > 0 && (
            <ol className="notes">
              {notes.map((n, i) => (
                <li key={i} id={`note-${i + 1}`} className="notes__item">
                  <span className="notes__text">
                    {n.text}
                    {n.href && (
                      <>
                        {' '}
                        <a href={n.href} target="_blank" rel="noopener noreferrer" className="sources__link">
                          source ↗
                        </a>
                      </>
                    )}
                  </span>{' '}
                  <a href={`#noteref-${i + 1}`} className="notes__back mono" aria-label={`Back to note ${i + 1} in the text`}>
                    ↩
                  </a>
                </li>
              ))}
            </ol>
          )}
          {note && <p className="sources__note">{note}</p>}
          <ul className="sources__list">
            {items.map((s) => (
              <li key={s.label} className="sources__item">
                {s.href ? (
                  <a href={s.href} target="_blank" rel="noopener noreferrer" className="sources__link">
                    {s.label} ↗
                  </a>
                ) : (
                  s.label
                )}
              </li>
            ))}
          </ul>
        </div>
      </Reveal>
    </section>
  )
}
