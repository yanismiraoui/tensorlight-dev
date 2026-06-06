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
export default function Sources({ note, items }: { note?: string; items: Source[] }) {
  return (
    <section className="section sources">
      <Reveal>
        <div className="sources__inner panel ticks">
          <span className="mono sources__label">Sources &amp; notes</span>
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
