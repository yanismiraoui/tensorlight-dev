import { Link } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import { Gloss } from '../components/Gloss'
import MemoryMap from '../components/MemoryMap'
import Sources from '../components/Sources'
import { DEVICES, SEGMENT_COLOR, type Device } from '../data/hardware'
import { FAMILIES, WHY_CUSTOM, SILICON_SOURCES, SILICON_NOTE } from '../data/silicon'
import { LLMS } from '../data/llms'
import { estimate, WEIGHT_PRECS } from '../lib/llmfit'
import { hardwarePath } from '../lib/hardwarePages'
import '../styles/silicon.css'

const fmtMem = (gb: number) => (gb >= 1000 ? `${(gb / 1000).toFixed(1)} TB` : `${gb} GB`)
const fmtBw = (tb: number) => (tb >= 1 ? `${+tb.toPrecision(3)} TB/s` : `${Math.round(tb * 1000)} GB/s`)
const fmtTf = (tf: number | null) => (tf == null ? '—' : tf >= 1000 ? `${(tf / 1000).toFixed(tf >= 10000 ? 0 : 1)} PF` : `${Math.round(tf)} TF`)

const byId = (id: string) => DEVICES.find((d) => d.id === id)

// what a desk-side box can run: a mid-size MoE at 4-bit, one user, 32k context
const DEMO_MODEL = LLMS.find((m) => m.id === 'gpt-oss-120b')!
const DEMO_SMALL = LLMS.find((m) => m.id === 'qwen3-6-35b-a3b')!
const NATIVE = WEIGHT_PRECS.find((p) => p.id === 'native')!
const Q4 = WEIGHT_PRECS.find((p) => p.id === 'q4')!

function runs(d: Device) {
  const big = estimate({ ...d, maxGroup: 1 }, { m: DEMO_MODEL, p: NATIVE, kvBytes: 1, ctx: 32768, users: 1 })
  const small = estimate({ ...d, maxGroup: 1 }, { m: DEMO_SMALL, p: Q4, kvBytes: 1, ctx: 32768, users: 1 })
  return { big, small }
}

export default function SiliconPage() {
  const personal = DEVICES.filter((d) => d.segment === 'personal')
  const priced = DEVICES.filter((d) => d.segment === 'datacenter')

  return (
    <>
      <PageIntro eyebrow="Beyond the GPU" title={<>Not every AI chip is a GPU.</>}>
        Google has trained on its own TPUs since 2017, Amazon sells Trainium by the rack, and in 2026 Microsoft deployed an inference chip of its own
        and OpenAI unveiled one. At the other end, a 128 GB box now fits on a desk. Here is how they differ, what they’re good for and what they cost.
      </PageIntro>

      {/* why custom */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Why build your own</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              Trade <span className="neon" style={{ color: 'var(--magenta)' }}>flexibility</span> for efficiency.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                A GPU has to run every kind of model, every kernel anyone writes, and graphics too. A company that serves its own models at
                hyperscale knows exactly what it runs, so it can spend the silicon on what those models need and skip the rest.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <div className="why-grid">
          {WHY_CUSTOM.map((w, i) => (
            <Reveal key={w.title} delay={0.04 * i} className="why-card panel ticks">
              <span className="mono why-card__n">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="why-card__title">{w.title}</h3>
              <p className="why-card__blurb">
                <Gloss>{w.blurb}</Gloss>
              </p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* families */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Custom silicon</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>The chips the hyperscalers build.</h2>
          </Reveal>
        </div>
        <div className="fam-list">
          {FAMILIES.map((f) => (
            <Reveal key={f.id} className="fam panel ticks" style={{ ['--c' as string]: f.accent }}>
              <div className="fam__head">
                <div>
                  <span className="mono fam__maker">{f.maker}</span>
                  <h3 className="fam__name display">{f.name}</h3>
                  <span className="mono fam__tag">{f.tagline}</span>
                </div>
                <span className="chip mono fam__access">{f.access}</span>
              </div>
              <div className="fam__body">
                <div className="fam__text">
                  {f.paragraphs.map((p, i) => (
                    <p key={i}>
                      <Gloss>{p}</Gloss>
                    </p>
                  ))}
                  <ul className="fam__points">
                    {f.distinctive.map((d) => (
                      <li key={d}>
                        <Gloss>{d}</Gloss>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="fam__specs">
                  <table>
                    <thead>
                      <tr className="mono">
                        <th scope="col">Chip</th>
                        <th scope="col" className="num">
                          Memory
                        </th>
                        <th scope="col" className="num">
                          Bandwidth
                        </th>
                        <th scope="col" className="num">
                          BF16
                        </th>
                        <th scope="col" className="num">
                          FP8
                        </th>
                        <th scope="col" className="num">
                          FP4
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {f.rows?.map((r) => (
                        <tr key={r.name}>
                          <th scope="row">
                            {r.name}
                            <span className="fam__yr mono">{r.year}</span>
                          </th>
                          <td className="num">{r.memory}</td>
                          <td className="num">{r.bandwidth}</td>
                          <td className="num" colSpan={3}>
                            {r.compute}
                          </td>
                        </tr>
                      ))}
                      {f.chips.map((id) => {
                        const d = byId(id)
                        if (!d) return null
                        return (
                          <tr key={id}>
                            <th scope="row">
                              <Link to={hardwarePath(d.id)} className="dev-link">
                                {d.name}
                              </Link>
                              <span className="fam__yr mono">
                                {d.year}
                                {d.status !== 'shipping' ? ` · ${d.status}` : ''}
                              </span>
                            </th>
                            <td className="num">{d.memGB ? fmtMem(d.memGB) : '—'}</td>
                            <td className="num">{d.bwTBs ? fmtBw(d.bwTBs) : '—'}</td>
                            <td className="num">{fmtTf(d.bf16)}</td>
                            <td className="num">{fmtTf(d.fp8)}</td>
                            <td className="num">{fmtTf(d.fp4)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  <p className="fam__foot mono">{f.specNote}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* map */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Capacity × bandwidth</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Two numbers decide what a chip can serve.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Memory capacity sets which models fit; memory bandwidth sets how fast they decode, because every generated token streams the
                active weights through the chip. Datacenter accelerators sit top-right on HBM. Desk-side machines trade bandwidth for capacity
                with cheaper LPDDR or GDDR memory.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.12}>
          <MemoryMap />
        </Reveal>
      </section>

      {/* desk-side */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">Desk-side AI</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>A supercomputer under the desk, sort of.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Local machines split into two camps. Graphics cards have fast GDDR memory but not much of it. Unified-memory boxes like DGX Spark,
                Strix Halo and Macs hold far bigger models in slower shared memory. The estimates below assume one user and a 32k-token context.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <div className="desk-grid">
          {personal.map((d, i) => {
            const r = runs(d)
            return (
              <Reveal key={d.id} delay={0.03 * i} className="desk panel ticks">
                <div className="desk__head">
                  <span className="mono desk__vendor">
                    {d.vendor} · {d.family}
                  </span>
                  <h3 className="desk__name">
                    <Link to={hardwarePath(d.id)} className="dev-link">
                      {d.name}
                    </Link>
                  </h3>
                </div>
                <dl className="desk__specs">
                  <div>
                    <dt className="mono">Memory</dt>
                    <dd>
                      {fmtMem(d.memGB)} <span className="desk__dim">{d.memType}</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="mono">Bandwidth</dt>
                    <dd>{fmtBw(d.bwTBs)}</dd>
                  </div>
                  <div>
                    <dt className="mono">Price</dt>
                    <dd>{d.priceLabel}</dd>
                  </div>
                  <div>
                    <dt className="mono">Power</dt>
                    <dd>{d.watts ? `${d.watts.toLocaleString()} W` : '—'}</dd>
                  </div>
                </dl>
                <p className="desk__note">
                  <Gloss>{d.note}</Gloss>
                </p>
                <div className="desk__runs mono">
                  <span>
                    {DEMO_SMALL.name} 4-bit:{' '}
                    <strong>{r.small.fits ? `~${Math.round(r.small.perUser)} tok/s` : 'doesn’t fit'}</strong>
                  </span>
                  <span>
                    {DEMO_MODEL.name}: <strong>{r.big.fits ? `~${Math.round(r.big.perUser)} tok/s` : 'doesn’t fit'}</strong>
                  </span>
                </div>
              </Reveal>
            )
          })}
        </div>
        <Reveal>
          <p className="compare__note mono">
            Try any model on any of these in the{' '}
            <Link to="/models" className="eco-link">
              models calculator
            </Link>
            . Speeds are bandwidth-based estimates for a single user; prefill (reading a long prompt) is much slower on the bandwidth-rich,
            compute-poor boxes.
          </p>
        </Reveal>
      </section>

      {/* prices */}
      <section className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">What it costs</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>Chips, racks and rentals.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              <Gloss>
                Datacenter accelerators have no public price list. Vendors sell them in servers and racks under negotiated contracts, and the
                hyperscalers’ own chips are only rented by the hour. These are the best public figures, marked by how solid they are.
              </Gloss>
            </p>
          </Reveal>
        </div>
        <Reveal>
          <div className="price panel ticks">
            <table className="cards-sm">
              <thead>
                <tr className="mono">
                  <th scope="col">Accelerator</th>
                  <th scope="col">Per chip</th>
                  <th scope="col">As a system</th>
                  <th scope="col">Rent</th>
                </tr>
              </thead>
              <tbody>
                {priced.map((d) => (
                  <tr key={d.id}>
                    <th scope="row">
                      <span className="fit__dev">
                        <span className="fit__dot" style={{ background: SEGMENT_COLOR[d.segment] }} />
                        <Link to={hardwarePath(d.id)} className="dev-link">
                          {d.name}
                        </Link>
                      </span>
                      <span className="fit__sub mono">
                        {d.vendor} · {d.year}
                        {d.status !== 'shipping' ? ` · ${d.status}` : ''}
                      </span>
                    </th>
                    <td data-label="Per chip">
                      {d.priceLabel}
                      <span className={`price__kind mono price__kind--${d.priceKind.replace(' ', '-')}`}>{d.priceKind}</span>
                    </td>
                    <td data-label="As a system">
                      {d.system ? (
                        <>
                          {d.system.price}
                          <span className="fit__sub mono">{d.system.name}</span>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td data-label="Rent">{d.cloud ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>
      </section>

      <Sources note={SILICON_NOTE} items={SILICON_SOURCES} />
    </>
  )
}
