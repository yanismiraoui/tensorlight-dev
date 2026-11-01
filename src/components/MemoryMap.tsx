import { useState } from 'react'
import { DEVICES, SEGMENT_COLOR, type Device } from '../data/hardware'
import { logScale, decades, clamp, placeLabels } from '../lib/viz'

// Capacity decides what fits; bandwidth decides how fast it decodes. The
// diagonals are memory ÷ bandwidth: how many times a second the chip can read
// its whole memory, which caps tokens/s for a dense model that fills it.

const W = 760
const H = 420
const PAD = { top: 22, right: 28, bottom: 54, left: 66 }
const SWEEPS = [1, 10, 100]
// direct labels, in priority order; the rest are named on hover
const LABELLED = ['jalapeno', 'rubin', 'mi455x', 'b200', 'h100', 'ironwood', 'trainium3', 'rtx-5090', 'dgx-spark', 'mac-studio-m5-ultra', 'strix-halo', 'rtx-pro-6000', 'tpu-v5e']

const fmtMem = (gb: number) => (gb >= 1000 ? `${gb / 1000} TB` : `${gb} GB`)
const fmtBw = (tb: number) => (tb >= 1 ? `${+tb.toPrecision(3)} TB/s` : `${Math.round(tb * 1000)} GB/s`)

export default function MemoryMap({ highlight }: { highlight?: (d: Device) => boolean }) {
  const [hover, setHover] = useState<string | null>(null)
  const pts = DEVICES
  const x = logScale(16, 1024, PAD.left, W - PAD.right)
  const y = logScale(0.1, 40, H - PAD.bottom, PAD.top)
  const h = pts.find((d) => d.id === hover)
  const lab = LABELLED.map((id) => pts.find((d) => d.id === id)).filter((d): d is Device => !!d)
  const spots = placeLabels(
    lab.map((d) => ({ x: x(d.memGB), y: y(d.bwTBs), text: d.name })),
    { x0: PAD.left, y0: PAD.top, x1: W - PAD.right, y1: H - PAD.bottom },
    6.4,
    12,
    pts.map((d) => ({ x: x(d.memGB), y: y(d.bwTBs) })),
  )

  // diagonal: bw = mem × sweeps per second
  const sweepLine = (s: number) => {
    const pts2: string[] = []
    for (let gb = 16; gb <= 1024; gb *= 1.25) {
      const tb = (gb * s) / 1000
      if (tb < 0.1 || tb > 40) continue
      pts2.push(`${pts2.length ? 'L' : 'M'}${x(gb).toFixed(1)},${y(tb).toFixed(1)}`)
    }
    return pts2.join(' ')
  }
  const sweepLabel = (s: number) => {
    const tb = Math.min(28, (1024 * s) / 1000)
    const gb = (tb * 1000) / s
    return { cx: x(gb), cy: y(tb) }
  }

  return (
    <div className="viz panel ticks">
      <div className="viz__legend mono">
        <span className="viz__legend-item">
          <span className="viz__dot" style={{ background: SEGMENT_COLOR.datacenter }} /> datacenter
        </span>
        <span className="viz__legend-item">
          <span className="viz__dot" style={{ background: SEGMENT_COLOR.personal }} /> desk-side
        </span>
        <span className="viz__legend-item">
          <span className="viz__swatch viz__swatch--ghost" /> full-memory reads per second
        </span>
        <span className="viz__legend-axis">per device · both axes log</span>
      </div>
      <div className="viz__scroll">
        <svg viewBox={`0 0 ${W} ${H}`} className="viz__svg" role="img" aria-label="Memory capacity against memory bandwidth for AI accelerators and desk-side machines.">
          {decades(0.1, 40).map((t) => (
            <g key={`y${t}`}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="viz__grid" />
              <text x={PAD.left - 10} y={y(t) + 4} className="viz__tick" textAnchor="end">
                {fmtBw(t)}
              </text>
            </g>
          ))}
          {[16, 32, 64, 128, 256, 512, 1024].map((t) => (
            <g key={`x${t}`}>
              <line x1={x(t)} x2={x(t)} y1={PAD.top} y2={H - PAD.bottom} className="viz__grid" />
              <text x={x(t)} y={H - PAD.bottom + 18} className="viz__tick" textAnchor="middle">
                {fmtMem(t)}
              </text>
            </g>
          ))}
          <text x={(PAD.left + W - PAD.right) / 2} y={H - 10} className="viz__axistitle" textAnchor="middle">
            MEMORY CAPACITY · what fits →
          </text>
          <text transform={`translate(16 ${(PAD.top + H - PAD.bottom) / 2}) rotate(-90)`} className="viz__axistitle" textAnchor="middle">
            BANDWIDTH · how fast →
          </text>

          {SWEEPS.map((s) => {
            const l = sweepLabel(s)
            return (
              <g key={s}>
                <path d={sweepLine(s)} className="viz__ghost" />
                <text x={l.cx - 6} y={l.cy - 6} className="viz__note" textAnchor="end" style={{ fill: 'var(--ink-faint)' }}>
                  {s}×/s
                </text>
              </g>
            )
          })}

          {pts.map((d) => {
            const on = highlight ? highlight(d) : true
            return (
              <g
                key={d.id}
                tabIndex={0}
                className="fit__pt"
                onMouseEnter={() => setHover(d.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(d.id)}
                onBlur={() => setHover(null)}
              >
                <circle cx={x(d.memGB)} cy={y(d.bwTBs)} r={13} fill="transparent" />
                <circle
                  cx={x(d.memGB)}
                  cy={y(d.bwTBs)}
                  r={d.status === 'shipping' ? 5.5 : 5}
                  fill={d.status === 'shipping' ? SEGMENT_COLOR[d.segment] : 'var(--bg)'}
                  stroke={d.status === 'shipping' ? 'var(--bg)' : SEGMENT_COLOR[d.segment]}
                  strokeWidth={2}
                  opacity={on ? 1 : 0.25}
                />
              </g>
            )
          })}

          {lab.map((d, i) =>
            spots[i] ? (
              <text key={d.id} x={spots[i]!.x} y={spots[i]!.y} textAnchor={spots[i]!.anchor} className="viz__note" pointerEvents="none">
                {d.name}
              </text>
            ) : null,
          )}

          {h && (
            <g pointerEvents="none" transform={`translate(${x(h.memGB) > W * 0.62 ? x(h.memGB) - 234 : x(h.memGB) + 14} ${clamp(y(h.bwTBs) - 70, PAD.top, H - PAD.bottom - 76)})`}>
              <rect width={220} height={72} rx={3} className="viz__tipbox" />
              <text x={10} y={20} className="viz__tiptext">
                {h.name}
              </text>
              <text x={10} y={38} className="viz__tiptext viz__tiptext--dim">
                {fmtMem(h.memGB)} {h.memType} · {fmtBw(h.bwTBs)}
              </text>
              <text x={10} y={56} className="viz__tiptext viz__tiptext--dim">
                {(h.bwTBs * 1000 / h.memGB).toFixed(1)} full reads/s{h.status !== 'shipping' ? ` · ${h.status}` : ''}
              </text>
            </g>
          )}
        </svg>
      </div>
      <p className="estimator__foot mono">
        Hollow points are announced or internal-only parts. A diagonal is how many times per second a device can read its entire memory: a dense
        model that fills the memory can’t decode faster than that for one user. Hover or focus a point for its name.
      </p>
    </div>
  )
}
