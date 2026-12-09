import { useMemo } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import ModelFit, { FIT_DEFAULTS, type FitQuery } from '../components/ModelFit'
import { Figure } from '../components/Figure'
import Sources from '../components/Sources'
import { useUrlParams } from '../lib/urlState'
import { LLMS, type LlmSpec } from '../data/llms'
import { DEVICES, type Device } from '../data/hardware'
import { estimate, kvBytesPerUser, weightBytes, WEIGHT_PRECS, type Estimate, type WeightPrec } from '../lib/llmfit'
import { modelForPath, modelPath, fmtB, fmtGB, fmtCtx, sizeLine } from '../lib/modelPages'
import '../styles/models.css'

// /models/<id>: one model's answer page. The short answers are worked out
// with the same estimate as the calculator (lib/llmfit.ts), at its defaults:
// the weights as released, an FP8 KV cache, a 32K context and one user.

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const fmtMonth = (iso: string) => `${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`
const fmtUSD = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `$${Math.round(v / 1e3)}k` : `$${Math.round(v)}`)
const fmtTok = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 10 ? v.toFixed(0) : v.toFixed(1))
/** "Mac Studio", "Mac Studio or DGX Spark", "A, B or C" */
const either = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} or ${xs[xs.length - 1]}`)

/** the datacenter GPUs most readers know, smallest memory first */
const WELL_KNOWN = ['h100', 'mi300x', 'h200', 'b200', 'mi355x', 'b300']

const PREC = (id: string) => WEIGHT_PRECS.find((p) => p.id === id)!
const CTX = 32768

interface Setup {
  dev: Device
  e: Estimate
}
const label = ({ dev, e }: Setup) => `${e.n > 1 ? `${e.n}× ` : ''}${dev.name}`
const byCost = (a: Setup, b: Setup) => (a.e.costUSD ?? Infinity) - (b.e.costUSD ?? Infinity)

function setups(m: LlmSpec, p: WeightPrec, ctx: number): Setup[] {
  return DEVICES.map((dev) => ({ dev, e: estimate(dev, { m, p, kvBytes: 1, ctx, users: 1 }) })).filter((s) => s.e.fits)
}

/** the four short answers, as sentences */
/** the page's short answers, also its FAQ structured data (lib/seoStatic.ts) */
export function answers(m: LlmSpec) {
  const ctx = Math.min(CTX, m.maxContext)
  const ctxWord = `${fmtCtx(ctx)} tokens`
  const native = setups(m, PREC('native'), ctx)
  const q4 = setups(m, PREC('q4'), ctx)
  const nativeGB = weightBytes(m, PREC('native')) / 1e9

  // memory
  const smaller = (['fp8', 'q4'] as const)
    .map((id) => ({ p: PREC(id), gb: weightBytes(m, PREC(id)) / 1e9 }))
    .filter((x) => x.gb < nativeGB * 0.9)
  const memory = [
    `To run ${m.name} as released (${m.native}) you need about ${fmtGB(nativeGB)} of GPU memory (VRAM) for the weights.`,
    smaller.length > 0 && `Quantized, they shrink to ${smaller.map((x) => `${fmtGB(x.gb)} at ${x.p.label}`).join(' and ')}.`,
    `On top of that, every user needs a KV cache: ${fmtGB(kvBytesPerUser(m, ctx, 1) / 1e9)} at ${ctxWord} of context with an FP8 cache${
      m.maxContext > ctx ? `, ${fmtGB(kvBytesPerUser(m, m.maxContext, 1) / 1e9)} at the full ${fmtCtx(m.maxContext)}` : ''
    }.`,
  ]

  // one chip
  const single = native.filter((s) => s.e.n === 1).sort(byCost)
  // name the cheapest desk-side option, then the datacenter GPUs people ask about, smallest first
  const named = [
    ...single.filter((s) => s.dev.segment === 'personal').slice(0, 1),
    ...WELL_KNOWN.map((id) => single.find((s) => s.dev.id === id)).filter((s): s is Setup => !!s).slice(0, 2),
  ]
  const smallest = [...native].sort((a, b) => a.e.n - b.e.n || byCost(a, b))[0]
  const singleQ4 = q4.filter((s) => s.e.n === 1).sort(byCost)
  const one = single.length
    ? `Yes. As released, with one user at ${ctxWord}, it fits on a single ${either((named.length ? named : single).slice(0, 3).map((s) => s.dev.name))}${
        single.length > 3 ? `, among ${single.length} chips and machines on our list` : ''
      }.`
    : [
        smallest
          ? `Not as released. The smallest setup that holds it is ${label(smallest)}, ${fmtGB(smallest.e.capacityGB)} of usable memory.`
          : 'Not as released: nothing on our list holds it, even a full rack.',
        singleQ4.length ? `At 4-bit it fits on one ${either(singleQ4.slice(0, 2).map((s) => s.dev.name))}.` : '',
      ]
        .filter(Boolean)
        .join(' ')

  // at home
  const desk = native.filter((s) => s.dev.segment === 'personal' && s.e.costUSD != null).sort(byCost)[0]
  const deskQ4 = q4.filter((s) => s.dev.segment === 'personal' && s.e.costUSD != null).sort(byCost)[0]
  const home = desk
    ? `Yes. The cheapest desk-side setup that holds it as released is ${label(desk)}, about ${fmtUSD(desk.e.costUSD!)}, streaming roughly ${fmtTok(desk.e.perUser)} tokens per second to one user.`
    : deskQ4
      ? `Only quantized. As released it outgrows every desk-side machine; at 4-bit it fits on ${label(deskQ4)}, about ${fmtUSD(deskQ4.e.costUSD!)}, at roughly ${fmtTok(deskQ4.e.perUser)} tokens per second.`
      : `Not really. Even at 4-bit it needs more memory than any desk-side machine on our list; it is a datacenter model.`

  // speed and cost
  const fastest = [...native].sort((a, b) => b.e.perUser - a.e.perUser)[0]
  const cheapest = native.filter((s) => s.e.costUSD != null).sort(byCost)[0]
  const speed = fastest
    ? [
        `The fastest setup on our list, ${label(fastest)}, streams about ${fmtTok(fastest.e.perUser)} tokens per second to one user.`,
        cheapest &&
          cheapest !== fastest &&
          `The cheapest one that holds it, ${label(cheapest)} at about ${fmtUSD(cheapest.e.costUSD!)}, manages roughly ${fmtTok(cheapest.e.perUser)}.`,
        m.activeB < m.totalB &&
          `Speed follows the ${fmtB(m.activeB)} active parameters each token reads, not the ${fmtB(m.totalB)} stored, so it runs faster than its size suggests.`,
      ]
    : ['Nothing on our list holds it as released, so there is no speed to quote.']

  return [
    { q: `How much VRAM does ${m.name} need?`, a: memory },
    { q: `Can ${m.name} run on a single GPU?`, a: [one] },
    { q: `Can you run ${m.name} locally?`, a: [home] },
    { q: `How fast does ${m.name} run, and what does it cost?`, a: speed },
  ].map((x) => ({ q: x.q, a: x.a.filter(Boolean).join(' ') }))
}

/** the six models nearest in size, smallest first */
const neighbours = (m: LlmSpec) =>
  LLMS.filter((x) => x.id !== m.id)
    .sort((a, b) => Math.abs(Math.log(a.totalB / m.totalB)) - Math.abs(Math.log(b.totalB / m.totalB)))
    .slice(0, 6)
    .sort((a, b) => a.totalB - b.totalB)

export default function ModelPage() {
  const { id } = useParams<{ id: string }>()
  const m = modelForPath(modelPath(id ?? ''))
  if (!m) return <Navigate to="/models" replace />
  return <Page m={m} />
}

function Page({ m }: { m: LlmSpec }) {
  const navigate = useNavigate()
  const defaults = useMemo(() => ({ ...FIT_DEFAULTS, m: m.id }), [m.id])
  const [q, setQ] = useUrlParams(defaults)
  const said = useMemo(() => answers(m), [m])
  const near = useMemo(() => neighbours(m), [m])

  // picking another model in the calculator moves to that model's page, keeping the other settings
  const set = (patch: Partial<FitQuery>) => {
    if (!patch.m || patch.m === m.id) return setQ(patch)
    const next = { ...q, ...patch }
    const s = new URLSearchParams()
    for (const k of Object.keys(FIT_DEFAULTS) as (keyof FitQuery)[]) if (k !== 'm' && next[k] !== FIT_DEFAULTS[k]) s.set(k, next[k])
    navigate(`${modelPath(patch.m)}${s.size ? `?${s}` : ''}#fit`)
  }

  const moe = m.activeB < m.totalB
  // parameters the headline leaves out (n-gram embedding tables, MTP heads): counted only when they are a real share
  const extra = m.storedB && m.storedB > m.totalB * 1.1 ? m.storedB - m.totalB : 0
  return (
    <>
      <PageIntro eyebrow={`Models × Hardware · ${m.developer}`} title={<>How much VRAM {m.name} needs, and what runs it.</>}>
        {m.name} is a {moe ? 'mixture-of-experts' : 'dense'} model from {m.developer}, released in {fmtMonth(m.released)}. It has{' '}
        {fmtB(m.totalB)} parameters
        {extra >= 1 ? ` (${fmtB(m.storedB!)} stored in all, counting parts the headline figure leaves out, such as embedding tables)` : ''}
        {moe ? `, uses ${fmtB(m.activeB)} of them for each token` : ''}, ships as a {fmtGB(m.ckptGB)} checkpoint
        ({m.native}) and reads up to {fmtCtx(m.maxContext)} tokens of context. Here is how much memory it needs, which chips hold it, how fast it
        streams and what that hardware costs.
      </PageIntro>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The short answers</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 data-toc="Short answers">
              {m.name}, in <span className="neon" style={{ color: 'var(--cyan)' }}>four</span> questions.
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
            Worked out for one user at {fmtCtx(Math.min(CTX, m.maxContext))} tokens with an FP8 KV cache, using the estimate explained on the{' '}
            <Link to="/models" className="eco-link">
              Models
            </Link>{' '}
            page. Change any of that in the calculator below.
          </p>
        </Reveal>
      </section>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">The calculator</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 data-toc="Calculator">Every chip, ranked for {m.name}.</h2>
          </Reveal>
        </div>
        <Reveal delay={0.1}>
          <Figure
            n="1"
            caption={`Every chip on the site ranked for ${m.name}: how many it takes to hold the weights and every user’s cache, how fast each answer streams, and what a million tokens costs. Change the precision, the context or the number of users and watch the ranking reorder.`}
          >
            <ModelFit q={q} set={set} />
          </Figure>
        </Reveal>
      </section>

      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Compare</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 data-toc="Similar models">Models of a similar size.</h2>
          </Reveal>
        </div>
        <Reveal>
          <ul className="model-near">
            {near.map((x) => (
              <li key={x.id}>
                <Link to={modelPath(x.id)} className="model-near__link panel">
                  <span className="model-near__name">{x.name}</span>
                  <span className="model-near__dev mono">
                    {x.developer} · {sizeLine(x)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal>
          <p className="compare__note mono">
            All {LLMS.length} models, and how the estimate works, are on the{' '}
            <Link to="/models" className="eco-link">
              Models
            </Link>{' '}
            page.
          </p>
        </Reveal>
      </section>

      <Sources
        note={`Architecture, parameter counts and checkpoint size from the ${m.repo} repository on Hugging Face; release date and quality index from benchleader.com. Speeds and costs are first-order estimates, not measurements: real engines differ by framework, batch shape and kernel support.${
          m.kvExact ? '' : ' The KV-cache size is our reading of a new architecture’s config.'
        }`}
        items={[
          { label: `${m.repo} on Hugging Face`, href: `https://huggingface.co/${m.repo}` },
          { label: `${m.name} on benchleader.com`, href: `https://www.benchleader.com/models/${m.id}` },
        ]}
      />
    </>
  )
}
