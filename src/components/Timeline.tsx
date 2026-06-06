import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { GPUS, MAX, type Gpu, type Vendor } from '../data/gpus'
import { Reveal } from './Reveal'

// Each metric knows how to find its spec row and turn the normalised bar back
// into an absolute number (bar = value / MAX[key]).
interface Metric {
  key: string
  label: string
  unit: string
  max: number
  match: (specLabel: string) => boolean
  /** value in the metric's display unit */
  scale: number
  fmt: (v: number) => string
}

const METRICS: Metric[] = [
  {
    key: 'compute',
    label: 'Compute (FP16)',
    unit: 'TFLOPS',
    max: MAX.fp16,
    scale: 1000, // PFLOPS → TFLOPS
    match: (l) => l.startsWith('FP16'),
    fmt: (v) => (v >= 1000 ? `${(v / 1000).toFixed(1)} PF` : `${Math.round(v)} TF`),
  },
  {
    key: 'memory',
    label: 'Memory',
    unit: 'GB',
    max: MAX.memory,
    scale: 1,
    match: (l) => l === 'Memory',
    fmt: (v) => `${Math.round(v)} GB`,
  },
  {
    key: 'bandwidth',
    label: 'Bandwidth',
    unit: 'TB/s',
    max: MAX.bandwidth,
    scale: 1,
    match: (l) => l === 'Bandwidth',
    fmt: (v) => `${v.toFixed(1)} TB/s`,
  },
  {
    key: 'transistors',
    label: 'Transistors',
    unit: 'B',
    max: MAX.transistors,
    scale: 1,
    match: (l) => l === 'Transistors',
    fmt: (v) => `${Math.round(v)} B`,
  },
]

const VENDOR_COLOR: Record<Vendor, string> = { NVIDIA: '#76b900', AMD: '#ed1c24' }

function valueFor(gpu: Gpu, metric: Metric): number | null {
  const spec = gpu.specs.find((s) => metric.match(s.label))
  if (!spec || spec.bar === undefined) return null
  return spec.bar * metric.max * metric.scale
}

const W = 960
const H = 460
const PAD = { top: 36, right: 28, bottom: 44, left: 56 }
const PLOT_W = W - PAD.left - PAD.right
const PLOT_H = H - PAD.top - PAD.bottom

export default function Timeline() {
  const reduce = useReducedMotion()
  const [mi, setMi] = useState(0)
  const metric = METRICS[mi]

  // points: { gpu, year, value }
  const pts = GPUS.map((g) => ({ gpu: g, year: parseInt(g.year, 10), value: valueFor(g, metric) })).filter(
    (p): p is { gpu: Gpu; year: number; value: number } => p.value !== null && p.value > 0,
  )

  const years = pts.map((p) => p.year)
  const minYear = Math.min(...years)
  const maxYear = Math.max(...years)
  const vals = pts.map((p) => p.value)
  const minV = Math.min(...vals)
  const maxV = Math.max(...vals)

  const x = (year: number) =>
    PAD.left + (maxYear === minYear ? PLOT_W / 2 : ((year - minYear) / (maxYear - minYear)) * PLOT_W)
  // log scale on y so 312 TF → 4500 TF stays readable
  const ly = (v: number) => Math.log10(v)
  const y = (v: number) =>
    PAD.top + (1 - (ly(v) - ly(minV)) / (ly(maxV) - ly(minV) || 1)) * PLOT_H

  // de-overlap labels that share a year+value neighbourhood by nudging vertically
  const byVendor = (v: Vendor) =>
    pts
      .filter((p) => p.gpu.vendor === v)
      .sort((a, b) => a.year - b.year || a.value - b.value)

  const line = (v: Vendor) =>
    byVendor(v)
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.year).toFixed(1)},${y(p.value).toFixed(1)}`)
      .join(' ')

  const yearTicks = Array.from(new Set(years)).sort((a, b) => a - b)
  // log gridlines at powers spanning the data
  const lo = Math.floor(ly(minV))
  const hi = Math.ceil(ly(maxV))
  const yTicks: number[] = []
  for (let e = lo; e <= hi; e++) yTicks.push(Math.pow(10, e))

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
            Each datacenter generation has roughly stacked another order of magnitude onto the last.
            Plotted on a log axis, six years of NVIDIA and AMD silicon trace two near-straight lines —
            the visual signature of exponential growth. Switch the metric to see where the gains came
            from.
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
        <div className="timeline__chart panel ticks">
          <div className="timeline__legend mono">
            <span className="timeline__legend-item">
              <span className="timeline__swatch" style={{ background: VENDOR_COLOR.NVIDIA }} /> NVIDIA
            </span>
            <span className="timeline__legend-item">
              <span className="timeline__swatch" style={{ background: VENDOR_COLOR.AMD }} /> AMD
            </span>
            <span className="timeline__legend-axis">log scale · {metric.unit}</span>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="timeline__svg" role="img"
            aria-label={`${metric.label} of datacenter GPUs from ${minYear} to ${maxYear}, log scale`}>
            {/* y gridlines + labels */}
            {yTicks.map((t) => (
              <g key={`y${t}`}>
                <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="timeline__grid" />
                <text x={PAD.left - 10} y={y(t) + 4} className="timeline__axislabel" textAnchor="end">
                  {metric.fmt(t)}
                </text>
              </g>
            ))}
            {/* x ticks (years) */}
            {yearTicks.map((yr) => (
              <text key={`x${yr}`} x={x(yr)} y={H - PAD.bottom + 24} className="timeline__axislabel" textAnchor="middle">
                {yr}
              </text>
            ))}

            {/* vendor trend lines */}
            {(['NVIDIA', 'AMD'] as Vendor[]).map((v) => (
              <motion.path
                key={v}
                d={line(v)}
                fill="none"
                stroke={VENDOR_COLOR[v]}
                strokeWidth={2}
                strokeLinejoin="round"
                style={{ filter: `drop-shadow(0 0 5px ${VENDOR_COLOR[v]})` }}
                initial={reduce ? false : { pathLength: 0, opacity: 0 }}
                whileInView={reduce ? undefined : { pathLength: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.1, ease: 'easeInOut' }}
              />
            ))}

            {/* points + labels */}
            {pts.map((p, i) => (
              <motion.g
                key={p.gpu.id}
                initial={reduce ? false : { opacity: 0 }}
                whileInView={reduce ? undefined : { opacity: 1 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 + i * 0.04, duration: 0.4 }}
              >
                <circle cx={x(p.year)} cy={y(p.value)} r={5} fill={p.gpu.accent}
                  style={{ filter: `drop-shadow(0 0 6px ${p.gpu.accent})` }} />
                <text
                  x={x(p.year)}
                  y={y(p.value) - 12}
                  className="timeline__point-label"
                  textAnchor="middle"
                  fill={p.gpu.accent}
                >
                  {p.gpu.name}
                </text>
                <text x={x(p.year)} y={y(p.value) + 20} className="timeline__point-val" textAnchor="middle">
                  {metric.fmt(p.value)}
                </text>
              </motion.g>
            ))}
          </svg>
        </div>
      </Reveal>
    </section>
  )
}
