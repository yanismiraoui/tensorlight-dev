import { useState } from 'react'
import { useReducedMotion } from '../lib/useReducedMotion'
import { useTour } from '../lib/useTour'
import TourHint from './TourHint'

// GPipe schedule: all forward passes flow down the stages, then all backward
// passes flow back up. A backward pass costs about twice a forward. Stage s
// runs forward of micro-batch i at t = s + i; the k-th backward on stage s
// starts at (m + p − 1) + 2(p − 1 − s) + 2k. The step lasts 3(m + p − 1) units,
// each stage is busy 3m of them, so the idle "bubble" is (p − 1) / (m + p − 1).

const F = 'var(--cyan)'
const Bk = 'var(--magenta)'

const W = 760
const LABEL_W = 70
const ROW_H = 30
const ROW_GAP = 6

interface Block {
  stage: number
  mb: number
  start: number
  len: number
  kind: 'F' | 'B'
}

function schedule(p: number, m: number): Block[] {
  const out: Block[] = []
  for (let s = 0; s < p; s++) {
    for (let i = 0; i < m; i++) out.push({ stage: s, mb: i, start: s + i, len: 1, kind: 'F' })
    for (let k = 0; k < m; k++) out.push({ stage: s, mb: m - 1 - k, start: m + p - 1 + 2 * (p - 1 - s) + 2 * k, len: 2, kind: 'B' })
  }
  return out
}

// the tour: more micro-batches shrink the bubble, more stages grow it back
const TOUR = [
  { p: 4, m: 1, ms: 2600 },
  { p: 4, m: 4, ms: 2600 },
  { p: 4, m: 8, ms: 2600 },
  { p: 4, m: 16, ms: 3200 },
  { p: 8, m: 16, ms: 2600 },
  { p: 8, m: 4, ms: 3200 },
]

export default function PipelineBubble() {
  const reduce = useReducedMotion()
  const [p, setP] = useState(4)
  const [m, setM] = useState(4)
  const tour = useTour(TOUR, !reduce, (b) => {
    setP(b.p)
    setM(b.m)
  })

  const T = 3 * (m + p - 1)
  const unit = (W - LABEL_W) / T
  const blocks = schedule(p, m)
  const bubble = (p - 1) / (m + p - 1)
  const H = p * (ROW_H + ROW_GAP) + 34
  const showNums = unit >= 14

  return (
    <div className="viz panel ticks" {...tour.bind}>
      <div className="estimator__controls">
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Pipeline stages <strong style={{ color: 'var(--violet)' }}>{p}</strong>
            </span>
          </span>
          <input type="range" min={2} max={8} step={1} value={p} onChange={(e) => setP(+e.target.value)} aria-label="Pipeline stages" />
        </label>
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Micro-batches per step <strong>{m}</strong>
            </span>
          </span>
          <input type="range" min={1} max={16} step={1} value={m} onChange={(e) => setM(+e.target.value)} aria-label="Micro-batches per step" />
        </label>
      </div>

      <div className="viz__legend mono">
        <span className="viz__legend-item">
          <span className="viz__dot" style={{ background: F, borderRadius: 2 }} /> forward pass
        </span>
        <span className="viz__legend-item">
          <span className="viz__dot" style={{ background: Bk, borderRadius: 2 }} /> backward pass (≈2× forward)
        </span>
        <span className="viz__legend-item">
          <span className="viz__dot bubble__idle-key" /> idle bubble
        </span>
        <span className="viz__legend-axis">time →</span>
      </div>

      <div className="viz__scroll">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="viz__svg"
          role="img"
          aria-label={`GPipe schedule with ${p} stages and ${m} micro-batches: GPUs sit idle ${Math.round(bubble * 100)}% of each step.`}
        >
          {Array.from({ length: p }, (_, s) => {
            const y = s * (ROW_H + ROW_GAP)
            return (
              <g key={s}>
                <text x={0} y={y + ROW_H / 2 + 4} className="viz__tick">
                  GPU {s + 1}
                </text>
                <rect x={LABEL_W} y={y} width={W - LABEL_W} height={ROW_H} className="bubble__idle" />
              </g>
            )
          })}
          {blocks.map((b) => {
            const y = b.stage * (ROW_H + ROW_GAP)
            const x = LABEL_W + b.start * unit
            const w = b.len * unit
            return (
              <g key={`${b.kind}${b.stage}-${b.mb}`}>
                <rect className="bubble__block" x={x + 1} y={y} width={Math.max(1, w - 2)} height={ROW_H} rx={3} fill={b.kind === 'F' ? F : Bk} opacity={0.88} />
                {showNums && (
                  <text x={x + w / 2} y={y + ROW_H / 2 + 4} className="bubble__num" textAnchor="middle">
                    {b.mb + 1}
                  </text>
                )}
              </g>
            )
          })}
          <line x1={LABEL_W} x2={W} y1={H - 22} y2={H - 22} className="viz__grid" />
          <text x={LABEL_W} y={H - 6} className="viz__tick">
            step starts
          </text>
          <text x={W} y={H - 6} className="viz__tick" textAnchor="end">
            optimizer update
          </text>
        </svg>
      </div>

      <div className="viz__readout">
        <div className="viz__stat" style={{ ['--c' as string]: 'var(--magenta)' }}>
          <span className="viz__stat-k mono">Bubble · idle share of each step</span>
          <span className="viz__stat-v">{Math.round(bubble * 100)}%</span>
          <span className="viz__stat-note">
            (p − 1) ÷ (m + p − 1) = {p - 1} ÷ {m + p - 1}. The first stage waits for the last forward to finish before any backward
            reaches it, and the last stage has nothing to do until the first micro-batch arrives.
          </span>
        </div>
        <div className="viz__stat" style={{ ['--c' as string]: 'var(--cyan)' }}>
          <span className="viz__stat-k mono">The fix</span>
          <span className="viz__stat-v">{m >= 4 * p ? 'Well amortised' : `Try ${4 * p}+ micro-batches`}</span>
          <span className="viz__stat-note">
            More micro-batches shrink the bubble but hold more activations in memory. The 1F1B schedule (PipeDream) interleaves forwards and
            backwards to cap that memory, and interleaved stages (Megatron) cut the bubble further.
          </span>
        </div>
      </div>
      <TourHint tour={tour} idle="Drag the sliders" className="tour-hint--inline" />
    </div>
  )
}
