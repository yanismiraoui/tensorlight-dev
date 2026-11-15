import { useState } from 'react'
import { Figure } from './Figure'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ACCELERATORS,
  VENDOR_ORDER,
  VENDOR_COLOR,
  type Accelerator,
  type AccelVendor,
} from '../data/accelerators'
import { Reveal } from './Reveal'

interface Metric {
  key: string
  label: string
  unit: string
  get: (a: Accelerator) => number | null
  fmt: (v: number) => string
}

const METRICS: Metric[] = [
  {
    key: 'compute',
    label: 'Compute · FP16/BF16',
    unit: 'TFLOPS (dense)',
    get: (a) => a.compute,
    fmt: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)} PF` : `${Math.round(v)} TF`),
  },
  { key: 'memory', label: 'Memory', unit: 'GB', get: (a) => a.memory, fmt: (v) => `${Math.round(v)} GB` },
  {
    key: 'bandwidth',
    label: 'Bandwidth',
    unit: 'TB/s',
    get: (a) => a.bandwidth,
    fmt: (v) => `${v >= 10 ? Math.round(v) : v.toFixed(1)} TB/s`,
  },
  {
    key: 'transistors',
    label: 'Transistors',
    unit: 'billions',
    get: (a) => a.transistors,
    fmt: (v) => `${Math.round(v)} B`,
  },
]

const ANY_PROJECTED = ACCELERATORS.some((a) => a.projected)
const FEATURED = new Set(ACCELERATORS.filter((a) => a.featured).map((a) => a.id))

const W = 960
const H = 470
const PAD = { top: 38, right: 30, bottom: 46, left: 60 }
const PLOT_W = W - PAD.left - PAD.right
const PLOT_H = H - PAD.top - PAD.bottom

export default function Timeline() {
  const reduce = useReducedMotion()
  const [mi, setMi] = useState(0)
  const [visible, setVisible] = useState<Set<string>>(() => new Set(FEATURED))
  const metric = METRICS[mi]

  const toggle = (id: string) =>
    setVisible((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  const setAll = (ids: string[]) => setVisible(new Set(ids))

  // visible points that have a value for the active metric
  const pts = ACCELERATORS.filter((a) => visible.has(a.id))
    .map((a) => ({ a, value: metric.get(a) }))
    .filter((p): p is { a: Accelerator; value: number } => p.value != null && p.value > 0)

  const enough = pts.length >= 1
  const years = pts.map((p) => p.a.year)
  const minYear = enough ? Math.min(...years) : 2016
  const maxYear = enough ? Math.max(...years) : 2026
  const vals = pts.map((p) => p.value)
  const minV = enough ? Math.min(...vals) : 1
  const maxV = enough ? Math.max(...vals) : 10

  const x = (year: number) =>
    PAD.left + (maxYear === minYear ? PLOT_W / 2 : ((year - minYear) / (maxYear - minYear)) * PLOT_W)
  const ly = (v: number) => Math.log10(v)
  const y = (v: number) => PAD.top + (1 - (ly(v) - ly(minV)) / (ly(maxV) - ly(minV) || 1)) * PLOT_H

  const lineFor = (v: AccelVendor) => {
    const vp = pts.filter((p) => p.a.vendor === v).sort((a, b) => a.a.year - b.a.year || a.value - b.value)
    if (vp.length < 2) return null
    return vp.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.a.year).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  }

  const activeVendors = VENDOR_ORDER.filter((v) => pts.some((p) => p.a.vendor === v))
  const yearTicks = Array.from(new Set(years)).sort((a, b) => a - b)
  // Gridlines: the actual min/max plus any power-of-ten strictly inside the
  // range (and not crowding an endpoint), so no tick ever renders off-plot.
  const lyMin = ly(minV)
  const lyMax = ly(maxV)
  const powers: number[] = []
  for (let e = Math.ceil(lyMin); e <= Math.floor(lyMax); e++) {
    if (e - lyMin > 0.12 && lyMax - e > 0.12) powers.push(Math.pow(10, e))
  }
  const yTicks = Array.from(new Set([minV, ...powers, maxV])).sort((a, b) => a - b)
  const showValues = pts.length <= 12

  return (
    <section id="scaling" className="section timeline">
      <div className="section-head">
        <Reveal>
          <span className="eyebrow">How we got here</span>
        </Reveal>
        <Reveal delay={0.05}>
          <h2>
            The scaling <span className="neon" style={{ color: 'var(--cyan)' }}>curve</span>.
          </h2>
        </Reveal>
        <Reveal delay={0.1}>
          <p>
            A decade of AI accelerators on a log axis — NVIDIA, AMD, Google TPUs, Intel Gaudi and AWS
            Trainium. Each generation has roughly doubled or tripled the last, about 200× in a decade,
            so progress traces near-straight lines. Switch the metric, and toggle chips on or off to build your
            own comparison.
          </p>
        </Reveal>
      </div>

      <Reveal delay={0.1}>
        <div className="timeline__metrics">
          {METRICS.map((m, i) => (
            <button
              key={m.key}
              className={`timeline__metric mono ${i === mi ? 'timeline__metric--active' : ''}`}
              onClick={() => setMi(i)}
            >
              {m.label}
            </button>
          ))}
        </div>
      </Reveal>

      <Reveal delay={0.12}>
        <div className="timeline__picker panel ticks">
          <div className="timeline__picker-head">
            <span className="mono timeline__picker-label">Show accelerators · {visible.size} selected</span>
            <div className="timeline__picker-actions">
              <button className="timeline__pickbtn mono" onClick={() => setAll([...FEATURED])}>Main</button>
              <button className="timeline__pickbtn mono" onClick={() => setAll(ACCELERATORS.map((a) => a.id))}>All</button>
              <button className="timeline__pickbtn mono" onClick={() => setAll([])}>None</button>
            </div>
          </div>
          <div className="timeline__groups">
            {VENDOR_ORDER.map((v) => (
              <div className="timeline__group" key={v}>
                <span className="timeline__group-label mono" style={{ color: VENDOR_COLOR[v] }}>
                  {v}
                </span>
                <div className="timeline__chips">
                  {ACCELERATORS.filter((a) => a.vendor === v).map((a) => {
                    const on = visible.has(a.id)
                    return (
                      <button
                        key={a.id}
                        className={`timeline__chip mono ${on ? 'timeline__chip--active' : ''} ${a.projected ? 'timeline__chip--projected' : ''}`}
                        style={on ? { borderColor: VENDOR_COLOR[v], boxShadow: `0 0 10px ${VENDOR_COLOR[v]}44` } : undefined}
                        onClick={() => toggle(a.id)}
                        aria-pressed={on}
                      >
                        <span className="timeline__chip-dot" style={{ background: on ? VENDOR_COLOR[v] : 'transparent', borderColor: VENDOR_COLOR[v] }} />
                        {a.name}
                        {a.projected && <span className="timeline__chip-star">*</span>}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.14}>
        <Figure
          n="5.1"
          caption="A decade of accelerators on a log axis. Straight lines on this chart mean steady multiplication: compute has grown faster than memory bandwidth, which is the memory wall seen from the vendor side."
        >
          <div className="timeline__chart panel ticks">
            <div className="timeline__legend mono">
              {activeVendors.map((v) => (
                <span className="timeline__legend-item" key={v}>
                  <span className="timeline__swatch" style={{ background: VENDOR_COLOR[v] }} /> {v}
                </span>
              ))}
              <span className="timeline__legend-axis">log scale · {metric.unit}</span>
            </div>

            {!enough ? (
              <p className="timeline__empty mono">Select at least one accelerator to plot.</p>
            ) : (
              <div className="viz__scroll">
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  className="timeline__svg"
                  role="img"
                  aria-label={`${metric.label} of AI accelerators from ${minYear} to ${maxYear}, log scale`}
                >
                  {yTicks.map((t) => (
                    <g key={`y${t}`}>
                      <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="timeline__grid" />
                      <text x={PAD.left - 10} y={y(t) + 4} className="timeline__axislabel" textAnchor="end">
                        {metric.fmt(t)}
                      </text>
                    </g>
                  ))}
                  {yearTicks.map((yr) => (
                    <text key={`x${yr}`} x={x(yr)} y={H - PAD.bottom + 26} className="timeline__axislabel" textAnchor="middle">
                      {yr}
                    </text>
                  ))}

                  {activeVendors.map((v) => {
                    const d = lineFor(v)
                    return d ? (
                      <motion.path
                        key={v}
                        d={d}
                        fill="none"
                        stroke={VENDOR_COLOR[v]}
                        strokeWidth={2}
                        strokeLinejoin="round"
                        style={{ filter: `drop-shadow(0 0 5px ${VENDOR_COLOR[v]})` }}
                        initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                        animate={reduce ? undefined : { pathLength: 1, opacity: 1 }}
                        transition={{ duration: 1, ease: 'easeInOut' }}
                      />
                    ) : null
                  })}

                  {pts.map((p, i) => {
                    const c = VENDOR_COLOR[p.a.vendor]
                    return (
                      <motion.g
                        key={p.a.id}
                        initial={reduce ? false : { opacity: 0 }}
                        animate={reduce ? undefined : { opacity: 1 }}
                        transition={{ delay: 0.25 + i * 0.03, duration: 0.35 }}
                      >
                        <title>{`${p.a.name} · ${p.a.vendor} · ${p.a.year} — ${metric.fmt(p.value)}${p.a.note ? `\n${p.a.note}` : ''}`}</title>
                        <circle cx={x(p.a.year)} cy={y(p.value)} r={5} fill={c} style={{ filter: `drop-shadow(0 0 6px ${c})` }} />
                        <text x={x(p.a.year)} y={y(p.value) - 11} className="timeline__point-label" textAnchor="middle" fill={c}>
                          {p.a.name}
                        </text>
                        {showValues && (
                          <text x={x(p.a.year)} y={y(p.value) + 19} className="timeline__point-val" textAnchor="middle">
                            {metric.fmt(p.value)}
                          </text>
                        )}
                      </motion.g>
                    )
                  })}
                </svg>
              </div>
            )}
            <p className="timeline__foot mono">
              Peak dense FP16/BF16 throughput; memory &amp; bandwidth per accelerator.{' '}
              {ANY_PROJECTED && (
                <>
                  <span className="timeline__chip-star">*</span> projected / announced.{' '}
                </>
              )}
              Transistor counts undisclosed for TPUs, Gaudi &amp; Trainium.
            </p>
          </div>
        </Figure>
      </Reveal>
    </section>
  )
}
