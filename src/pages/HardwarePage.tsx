import { useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import Sources from '../components/Sources'
import { LLMS, type LlmSpec } from '../data/llms'
import { DEVICES, type Device } from '../data/hardware'
import { estimate, WEIGHT_PRECS, type Estimate, type WeightPrec } from '../lib/llmfit'
import { deviceForPath, hardwarePath, fullName, fmtBW } from '../lib/hardwarePages'
import { modelPath, fmtB, fmtCtx } from '../lib/modelPages'
import '../styles/models.css'

// /hardware/<id>: what one chip or machine runs. Every model in the catalog is
// estimated on it with the calculator's own arithmetic (lib/llmfit.ts), at its
// defaults: an FP8 KV cache, a 32K context and one user, as released and at 4-bit.

const PREC = (id: string) => WEIGHT_PRECS.find((p) => p.id === id)!
const CTX = 32768
const SHARED = 32
const fmtTok = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(0) : v.toFixed(1))
const fmtPerM = (v: number) => (v < 0.1 ? `$${v.toFixed(3)}` : v < 10 ? `$${v.toFixed(2)}` : `$${Math.round(v)}`)

const PRICED = new Set(['list', 'street', 'reported', 'estimate'])
/** "Graphics card" reads as "graphics card" mid-sentence; names like Mac, TPU and Trainium keep their capital */
const familyWord = (f: string) => (/^(Graphics|Deskside|Workstation|Laptop|Inference|Rack-scale|Accelerator)\b/.test(f) ? f[0].toLowerCase() + f.slice(1) : f)

interface Row {
  m: LlmSpec
  nat: Estimate
  q4: Estimate
}

const run = (d: Device, m: LlmSpec, p: WeightPrec, users = 1) =>
  estimate(d, { m, p, kvBytes: 1, ctx: Math.min(CTX, m.maxContext), users })
const byIndex = (a: Row, b: Row) => (b.m.index ?? -1) - (a.m.index ?? -1)
const onOne = (e: Estimate) => e.fits && e.n === 1
/** table order: fits on one as released, fits on one at 4-bit, fits on several, never fits */
const tier = (r: Row) => (onOne(r.nat) ? 0 : onOne(r.q4) ? 1 : r.nat.fits || r.q4.fits ? 2 : 3)
const needs = (e: Estimate) => (!e.fits ? 'too big' : e.n === 1 ? 'one' : `${e.n}×`)

function answers(d: Device, rows: Row[]) {
  const name = d.name
  const one = rows.filter((r) => onOne(r.nat)).sort(byIndex)
  const best = one[0]
  const largest = [...one].sort((a, b) => b.m.totalB - a.m.totalB)[0]
  const q4more = rows.filter((r) => !onOne(r.nat) && onOne(r.q4)).sort((a, b) => b.m.totalB - a.m.totalB)
  const fastest = [...one].sort((a, b) => b.nat.perUser - a.nat.perUser)[0]
  const top = [...rows].sort(byIndex)[0]
  const several = d.maxGroup > 1

  const fit = one.length
    ? [
        `As released, ${one.length} of the ${rows.length} models fit on one ${name} with room for a ${fmtCtx(CTX)}-token conversation.`,
        largest === best
          ? `The largest of them, ${largest.m.name} (${fmtB(largest.m.totalB)}), is also the best-rated.`
          : `The largest is ${largest.m.name} (${fmtB(largest.m.totalB)}); the best-rated on benchleader.com is ${best.m.name}.`,
        q4more.length > 0 && `Quantized to 4-bit, ${q4more.length} more fit, up to ${q4more[0].m.name} (${fmtB(q4more[0].m.totalB)}).`,
      ]
    : [
        `None of the ${rows.length} models fits on a single ${name} as released.`,
        q4more.length > 0
          ? `Quantized to 4-bit, ${q4more.length} do, up to ${q4more[0].m.name} (${fmtB(q4more[0].m.totalB)}).`
          : several && 'Every one needs a group of them.',
      ]

  const speed = best
    ? [
        `Decode speed follows memory bandwidth, and this one moves ${fmtBW(d.bwTBs)}.`,
        `${best.m.name} streams about ${fmtTok(best.nat.perUser)} tokens per second to one user.`,
        fastest && fastest !== best && `The fastest model that fits, ${fastest.m.name}, manages about ${fmtTok(fastest.nat.perUser)}.`,
        'Mixture-of-experts models read only their active parameters for each token, so they run far faster than their size suggests.',
      ]
    : [
        `Decode speed follows memory bandwidth, and this one moves ${fmtBW(d.bwTBs)}.`,
        (() => {
          const small = rows.filter((r) => r.q4.fits).sort((a, b) => a.q4.n - b.q4.n || byIndex(a, b))[0]
          return small
            ? `At 4-bit, ${small.m.name} on ${small.q4.n > 1 ? `${small.q4.n}× ${name}` : `one ${name}`} streams about ${fmtTok(small.q4.perUser)} tokens per second to one user.`
            : ''
        })(),
      ]

  const big = top.nat.fits
    ? `The best-rated open model, ${top.m.name} (${fmtB(top.m.totalB)}), ${
        top.nat.n === 1 ? `fits on one ${name}` : `needs ${top.nat.n}× ${name}`
      } as released and streams about ${fmtTok(top.nat.perUser)} tokens per second to one user.`
    : `The best-rated open model, ${top.m.name} (${fmtB(top.m.totalB)}), doesn’t fit ${
        several ? `even on ${d.maxGroup}× ${name}, the largest group we model` : `on one ${name}`
      }${top.q4.fits ? `; at 4-bit it needs ${top.q4.n === 1 ? 'one' : `${top.q4.n}×`}` : ', even at 4-bit'}.`

  let cost = `${d.priceLabel === 'cloud only' ? 'It is sold only as cloud time' : 'There is no public price'}, so we don’t put a cost on its tokens.`
  if (best && best.nat.usdPerM != null) {
    const shared = run(d, best.m, PREC('native'), SHARED)
    const basis =
      best.nat.perMBasis === 'own'
        ? `bought at ${d.priceLabel} and paid off over three years, power included`
        : `rented by the hour${d.rentUSDhr != null ? ` at $${d.rentUSDhr.toFixed(2)}` : ''}`
    cost = [
      `Counting the hardware ${basis}, running ${best.m.name} for one user costs about ${fmtPerM(best.nat.usdPerM)} per million tokens.`,
      shared.fits && shared.usdPerM != null
        ? `Shared by ${SHARED} users, the same chip serves them all from one read of the weights and the cost falls to about ${fmtPerM(shared.usdPerM)}.`
        : '',
    ]
      .filter(Boolean)
      .join(' ')
  }

  return [
    { q: `Which LLMs fit in the ${name}’s ${d.memGB} GB?`, a: fit },
    { q: `How many tokens per second does the ${name} get?`, a: speed },
    { q: `Can the ${name} run the biggest models?`, a: [big] },
    { q: `What does a token cost on the ${name}?`, a: [cost] },
  ].map((x) => ({ q: x.q, a: x.a.filter(Boolean).join(' ') }))
}

/** every catalog model on this device, as released and at 4-bit, in table order */
const rowsFor = (d: Device): Row[] =>
  LLMS.map((m) => ({ m, nat: run(d, m, PREC('native')), q4: run(d, m, PREC('q4')) })).sort((a, b) => tier(a) - tier(b) || byIndex(a, b))

/** the page's short answers, also its FAQ structured data (lib/seoStatic.ts) */
export const deviceAnswers = (d: Device) => answers(d, rowsFor(d))

/** the six devices in the same segment nearest in memory */
const neighbours = (d: Device) =>
  DEVICES.filter((x) => x.id !== d.id && x.segment === d.segment)
    .sort((a, b) => Math.abs(Math.log(a.memGB / d.memGB)) - Math.abs(Math.log(b.memGB / d.memGB)))
    .slice(0, 6)
    .sort((a, b) => a.memGB - b.memGB)

export default function HardwarePage() {
  const { id } = useParams<{ id: string }>()
  const d = deviceForPath(hardwarePath(id ?? ''))
  if (!d) return <Navigate to="/silicon" replace />
  return <Page d={d} />
}

function Page({ d }: { d: Device }) {
  const rows = useMemo(
    () => rowsFor(d),
    [d],
  )
  const said = useMemo(() => answers(d, rows), [d, rows])
  const near = useMemo(() => neighbours(d), [d])
  const status = d.status === 'shipping' ? '' : d.status === 'announced' ? ', announced but not yet shipping,' : ' built for its maker’s own use,'
  const price = PRICED.has(d.priceKind) ? `, priced at ${d.priceLabel}` : d.priceKind === 'cloud only' ? ', rented by the hour in the cloud' : ''

  return (
    <>
      <PageIntro eyebrow={`Hardware · ${d.vendor} · ${d.family}`} title={<>Which LLMs run on the {fullName(d)}, and how fast.</>}>
        The {fullName(d)} is a {d.year} {familyWord(d.family)}
        {status} with {d.memGB} GB of {d.memType} and {fmtBW(d.bwTBs)} of memory bandwidth{price}. {d.note}
      </PageIntro>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The short answers</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 data-toc="Short answers">
              The {d.name}, in <span className="neon" style={{ color: 'var(--cyan)' }}>four</span> questions.
            </h2>
          </Reveal>
        </div>
        <div className="archknobs">
          {said.map((x, i) => (
            <Reveal key={x.q} delay={0.05 * i} className="archknobs__card panel ticks">
              <h3>{x.q}</h3>
              <p>{x.a}</p>
            </Reveal>
          ))}
        </div>
        <Reveal>
          <p className="compare__note mono">
            Worked out for one user at {fmtCtx(CTX)} tokens with an FP8 KV cache, using the estimate explained on the{' '}
            <Link to="/models" className="eco-link">
              Models
            </Link>{' '}
            page. Speeds are first-order estimates, not benchmarks.
          </p>
        </Reveal>
      </section>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Every model</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 data-toc="Every model">
              {LLMS.length} open models on the {d.name}.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              What fits on one comes first, then what fits at 4-bit, then what needs several; best-rated first within each. “Needs” is how many it takes to hold the weights plus one user’s cache
              {d.maxGroup > 1 ? `, up to ${d.maxGroup}` : ''}; speed is what that one user sees. Select a model for its own page and the full
              calculator.
            </p>
          </Reveal>
        </div>
        <Reveal>
          <div className="catalog panel ticks">
            <table className="cards-sm">
              <thead>
                <tr>
                  <th scope="col">Model</th>
                  <th scope="col" className="num">
                    Params
                  </th>
                  <th scope="col" className="num">
                    Needs · as released
                  </th>
                  <th scope="col" className="num">
                    tok/s
                  </th>
                  <th scope="col" className="num">
                    Needs · 4-bit
                  </th>
                  <th scope="col" className="num">
                    tok/s
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ m, nat, q4 }) => (
                  <tr key={m.id}>
                    <th scope="row">
                      <Link to={modelPath(m.id)} className="catalog__name">
                        {m.name}
                      </Link>
                      <span className="catalog__dev">
                        {m.developer} · {m.native}
                      </span>
                    </th>
                    <td className="num" data-label="Params">
                      {fmtB(m.totalB)}
                      {m.activeB < m.totalB && <span className="catalog__dev">{fmtB(m.activeB)} active</span>}
                    </td>
                    <td className="num" data-label="As released">{needs(nat)}</td>
                    <td className="num" data-label="tok/s">{nat.fits ? fmtTok(nat.perUser) : '—'}</td>
                    <td className="num" data-label="At 4-bit">{needs(q4)}</td>
                    <td className="num" data-label="tok/s">{q4.fits ? fmtTok(q4.perUser) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Compare</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 data-toc="Similar hardware">{d.segment === 'personal' ? 'Other desk-side machines.' : 'Other datacenter chips.'}</h2>
          </Reveal>
        </div>
        <Reveal>
          <ul className="model-near">
            {near.map((x) => (
              <li key={x.id}>
                <Link to={hardwarePath(x.id)} className="model-near__link panel">
                  <span className="model-near__name">{x.name}</span>
                  <span className="model-near__dev mono">
                    {x.vendor} · {x.memGB} GB · {fmtBW(x.bwTBs)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal>
          <p className="compare__note mono">
            Every chip’s specs and price side by side are on the{' '}
            <Link to="/silicon" className="eco-link">
              Silicon
            </Link>{' '}
            page.
          </p>
        </Reveal>
      </section>

      <Sources
        note="Capacity, bandwidth and compute are vendor figures; prices are street or reported prices (see each source). Speeds and costs are first-order estimates from the calculator on the Models page, not measurements: real engines differ by framework, batch shape and kernel support."
        items={d.sources}
      />
    </>
  )
}
