import { useReducedMotion } from '../lib/useReducedMotion'

// Four memory interfaces drawn to the same scale: one lane per 64 bits of bus,
// pulses moving at each interface's pin rate. Width times speed is bandwidth.
//   DDR5-6400 channel   64 bits × 6.4 Gb/s ÷ 8 =    51 GB/s
//   GDDR7 (RTX 5090)   512 bits × 28  Gb/s ÷ 8 = 1,792 GB/s (the whole card)
//   HBM3E stack       1024 bits × 9.6 Gb/s ÷ 8 = 1,229 GB/s (one of 8 on a B300)
//   HBM4 stack        2048 bits × 9.4 Gb/s ÷ 8 = 2,406 GB/s (one of 8 on a Rubin)
const BUSES = [
  { name: 'DDR5 channel', sub: 'a CPU’s memory, per channel', bits: 64, gbps: 6.4, color: 'var(--ink-dim)' },
  { name: 'GDDR7', sub: 'RTX 5090, the whole card', bits: 512, gbps: 28, color: 'var(--lime)' },
  { name: 'HBM3E stack', sub: 'one of eight on a B300', bits: 1024, gbps: 9.6, color: 'var(--magenta)' },
  { name: 'HBM4 stack', sub: 'one of eight on a Rubin', bits: 2048, gbps: 9.4, color: 'var(--amber)' },
]

const LANE = 64 // bits per drawn line
const PITCH = 4.5 // px between lines
const W = 760
const X0 = 210 // where the lanes start
const X1 = 560 // where they end
const GAP = 26

const fmtBW = (gbs: number) => (gbs >= 1000 ? `${(gbs / 1000).toFixed(2)} TB/s` : `${Math.round(gbs)} GB/s`)

export default function BusWidth() {
  const reduce = useReducedMotion()
  let y = 18
  const rows = BUSES.map((b) => {
    const lanes = b.bits / LANE
    const h = Math.max(lanes * PITCH, 14)
    const row = { ...b, lanes, top: y, h, gbs: (b.bits * b.gbps) / 8 }
    y += h + GAP
    return row
  })
  const H = y - GAP + 18

  return (
    <div className="bus panel ticks">
      <svg viewBox={`0 0 ${W} ${H}`} className="bus__svg" role="img" aria-labelledby="bus-title">
        <title id="bus-title">
          Memory buses to scale: a DDR5 channel is one line of 64 bits, GDDR7 on an RTX 5090 is 8 lines, an HBM3E stack 16 and an HBM4 stack 32.
          Pulses move at each bus's pin rate.
        </title>
        {rows.map((r) => {
          // a pulse crosses the lanes in a time inversely proportional to the pin rate
          const dur = (60 / r.gbps).toFixed(2)
          const mid = r.top + r.h / 2
          return (
            <g key={r.name} style={{ ['--c' as string]: r.color }}>
              <text x={0} y={mid - 3} className="bus__name">
                {r.name}
              </text>
              <text x={0} y={mid + 12} className="bus__sub">
                {r.sub}
              </text>
              {Array.from({ length: r.lanes }, (_, i) => {
                const ly = r.top + (r.h - (r.lanes - 1) * PITCH) / 2 + i * PITCH
                return (
                  <g key={i}>
                    <line x1={X0} x2={X1} y1={ly} y2={ly} className="bus__lane" />
                    <line
                      x1={X0}
                      x2={X1}
                      y1={ly}
                      y2={ly}
                      className={`bus__pulse ${reduce ? '' : 'bus__pulse--run'}`}
                      style={{ animationDuration: `${dur}s`, animationDelay: `${-((i * 0.37) % 1) * Number(dur)}s` }}
                    />
                  </g>
                )
              })}
              <text x={X1 + 18} y={mid - 3} className="bus__bw">
                {fmtBW(r.gbs)}
              </text>
              <text x={X1 + 18} y={mid + 12} className="bus__eq">
                {r.bits.toLocaleString('en-US')} bits × {r.gbps} Gb/s ÷ 8
              </text>
            </g>
          )
        })}
      </svg>
      <p className="bus__key mono">one line = 64 bits of bus · pulse speed = pin rate</p>
    </div>
  )
}
