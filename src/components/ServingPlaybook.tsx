import { useEffect, useId, useState } from 'react'
import { Figure } from './Figure'
import { Reveal } from './Reveal'
import { Gloss } from './Gloss'
import { PLAYS, PLAY_GROUPS, PLAYBOOK_FURTHER_READING, type Play, type PlayGroupId } from '../data/playbook'
import { useUrlParams } from '../lib/urlState'
import '../styles/playbook.css'

// The serving playbook: techniques grouped by what they attack. On a wide
// screen it is a list plus a sticky detail panel; on a phone the detail opens
// inline under the chosen technique. The build-time prerender has no
// interaction, so there every technique is rendered in full, which keeps all
// of the text in the static HTML. The client replaces that markup on load
// (createRoot, not hydrate), so the two never have to match.

const GROUP = Object.fromEntries(PLAY_GROUPS.map((g) => [g.id, g])) as Record<PlayGroupId, (typeof PLAY_GROUPS)[number]>
const NARROW = '(max-width: 899px)'

function useNarrow() {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(NARROW).matches)
  useEffect(() => {
    const mq = window.matchMedia(NARROW)
    const on = () => setNarrow(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return narrow
}

function Detail({ play, id, withHead }: { play: Play; id?: string; withHead?: boolean }) {
  const g = GROUP[play.group]
  return (
    <div className="pb-detail" id={id} style={{ ['--c' as string]: g.accent }}>
      {withHead && (
        <header className="pb-detail__head">
          <span className="mono pb-detail__group">
            {g.label} · {g.attacks}
          </span>
          <h3 className="pb-detail__name display">{play.name}</h3>
          <p className="pb-detail__summary">
            <Gloss>{play.summary}</Gloss>
          </p>
        </header>
      )}

      <div className="pb-detail__block">
        <span className="mono pb-detail__k">How it works</span>
        <p>
          <Gloss>{play.how}</Gloss>
        </p>
      </div>

      <div className="pb-detail__block pb-detail__payoff">
        <span className="mono pb-detail__k">The payoff</span>
        <span className="pb-detail__payoff-v">{play.payoff}</span>
        {play.payoffNote && <span className="pb-detail__note">{play.payoffNote}</span>}
      </div>

      <div className="pb-detail__block">
        <span className="mono pb-detail__k">The catch</span>
        <p>
          <Gloss>{play.catch}</Gloss>
        </p>
      </div>

      <div className="pb-detail__cols">
        <div className="pb-detail__block">
          <span className="mono pb-detail__k">Where you’ll find it</span>
          <ul className="pb-detail__where">
            {play.where.map((w) => (
              <li key={w} className="chip">
                {w}
              </li>
            ))}
          </ul>
        </div>
        <div className="pb-detail__block">
          <span className="mono pb-detail__k">Read the source</span>
          <ul className="pb-detail__read">
            {play.read.map((r) => (
              <li key={r.href}>
                <a href={r.href} target="_blank" rel="noopener noreferrer">
                  {r.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function Head() {
  return (
    <div className="section-head">
      <Reveal>
        <span className="eyebrow">Going faster &amp; cheaper</span>
      </Reveal>
      <Reveal delay={0.05}>
        <h2>The serving playbook.</h2>
      </Reveal>
      <Reveal delay={0.1}>
        <p>
          <Gloss>
            A few dozen ideas do most of the work of turning a model that technically runs into one that’s economical to serve.
            Most attack the same enemy: memory. Either there isn’t enough of it to hold every conversation’s KV cache, or the
            bandwidth-bound decode step spends its time streaming bytes instead of doing math.
          </Gloss>
        </p>
      </Reveal>
    </div>
  )
}

function Further() {
  return (
    <p className="pb__further mono">
      Numbers are the ones each paper reports, with its baseline. To go deeper, from kernels to distributed serving:{' '}
      <a href={PLAYBOOK_FURTHER_READING.href} target="_blank" rel="noopener noreferrer">
        {PLAYBOOK_FURTHER_READING.label} ↗
      </a>
    </p>
  )
}

const PB_DEFAULTS = { play: PLAYS[0].id, attack: 'all' }

/** Static, fully expanded version for the build-time prerender. */
function StaticPlaybook() {
  return (
    <section className="section pb" id="playbook">
      <Head />
      {PLAY_GROUPS.map((g) => (
        <div key={g.id} className="pb-static__group" style={{ ['--c' as string]: g.accent }}>
          <h3 className="mono pb-static__glabel">
            {g.label} · {g.attacks}
          </h3>
          {PLAYS.filter((p) => p.group === g.id).map((p) => (
            <article key={p.id} className="panel pb-static__play">
              <h4 className="display pb-static__name">{p.name}</h4>
              <p className="pb-detail__summary">{p.summary}</p>
              <Detail play={p} />
            </article>
          ))}
        </div>
      ))}
      <Further />
    </section>
  )
}

export default function ServingPlaybook() {
  const narrow = useNarrow()
  // which technique and which filter live in the query string, so a technique can be linked to
  const [q, setQ] = useUrlParams(PB_DEFAULTS)
  const filter: PlayGroupId | 'all' = PLAY_GROUPS.find((g) => g.id === q.attack)?.id ?? 'all'
  const sel = PLAYS.some((p) => p.id === q.play) ? q.play : PLAYS[0].id
  const setFilter = (f: PlayGroupId | 'all') => setQ({ attack: f })
  const setSel = (id: string) => setQ({ play: id })
  // on a phone everything starts closed (unless the link names a technique); on desktop the panel always shows one
  const [open, setOpen] = useState(() => sel !== PLAYS[0].id)
  const uid = useId()

  if (typeof window === 'undefined') return <StaticPlaybook />

  const shown = filter === 'all' ? PLAYS : PLAYS.filter((p) => p.group === filter)
  const current = shown.find((p) => p.id === sel) ?? shown[0]
  const detailId = `${uid}-detail`

  const pickFilter = (f: PlayGroupId | 'all') => {
    setFilter(f)
    const list = f === 'all' ? PLAYS : PLAYS.filter((p) => p.group === f)
    if (!list.some((p) => p.id === sel)) setSel(list[0].id)
    setOpen(false)
  }

  const pick = (id: string) => {
    if (narrow) {
      setOpen(id === sel ? !open : true)
    }
    setSel(id)
  }

  // group headings only make sense when every group is listed
  let lastGroup: PlayGroupId | null = null

  return (
    <section className="section pb" id="playbook">
      <Head />

      <Reveal delay={0.1}>
        <div className="pb__filters" role="group" aria-label="Filter techniques by what they attack">
          <button className={`pb__chip mono ${filter === 'all' ? 'pb__chip--on' : ''}`} aria-pressed={filter === 'all'} onClick={() => pickFilter('all')}>
            All <span className="pb__count">{PLAYS.length}</span>
          </button>
          {PLAY_GROUPS.map((g) => {
            const n = PLAYS.filter((p) => p.group === g.id).length
            const on = filter === g.id
            return (
              <button
                key={g.id}
                className={`pb__chip mono ${on ? 'pb__chip--on' : ''}`}
                style={{ ['--c' as string]: g.accent }}
                aria-pressed={on}
                onClick={() => pickFilter(g.id)}
                title={g.attacks}
              >
                <span className="pb__chip-dot" />
                {g.label} <span className="pb__count">{n}</span>
              </button>
            )
          })}
        </div>
      </Reveal>

      <Figure
        n="3.3"
        caption="Every serving technique, grouped by the bottleneck it attacks. The gains are what each paper reports against its own baseline; they don’t simply multiply together."
      >
        <div className="pb__layout">
          <ol className="pb__list">
            {shown.map((p) => {
              const g = GROUP[p.group]
              const heading = filter === 'all' && p.group !== lastGroup ? g : null
              lastGroup = p.group
              const active = p.id === current.id
              const expanded = narrow && active && open
              return (
                <li key={p.id} className="pb__li">
                  {heading && (
                    <span className="mono pb__ghead" style={{ ['--c' as string]: g.accent }}>
                      {g.label} <span className="pb__ghead-attacks">· {g.attacks}</span>
                    </span>
                  )}
                  <button
                    className={`pb-item ${active && (!narrow || open) ? 'pb-item--on' : ''}`}
                    style={{ ['--c' as string]: g.accent }}
                    onClick={() => pick(p.id)}
                    aria-controls={detailId}
                    {...(narrow ? { 'aria-expanded': expanded } : { 'aria-pressed': active })}
                  >
                    <span className="pb-item__top">
                      <span className="pb-item__name display">{p.name}</span>
                      <span className="mono pb-item__tag">{p.tag}</span>
                    </span>
                    <span className="pb-item__summary">{p.summary}</span>
                    <span className="mono pb-item__payoff">◆ {p.payoff}</span>
                    {narrow && <span className="mono pb-item__toggle" aria-hidden>{expanded ? '−' : '+'}</span>}
                  </button>
                  {expanded && (
                    <div className="panel pb__inline">
                      <Detail play={p} id={detailId} />
                    </div>
                  )}
                </li>
              )
            })}
          </ol>

          {!narrow && (
            <aside className="pb__panel panel ticks" aria-live="polite">
              <Detail play={current} id={detailId} withHead key={current.id} />
            </aside>
          )}
        </div>
      </Figure>

      <Further />
    </section>
  )
}
