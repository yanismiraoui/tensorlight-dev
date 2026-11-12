import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useTour } from '../lib/useTour'
import TourHint from './TourHint'
import { useReducedMotion } from '../lib/useReducedMotion'

// Ring all-reduce, step by step. Each of N GPUs splits its gradient into N
// chunks. Reduce-scatter (N − 1 steps): GPU g sends chunk (g − t) mod N to its
// neighbour, which adds it to its own copy. Afterwards GPU g owns the complete
// sum of chunk (g + 1) mod N. All-gather (N − 1 steps): the finished chunks are
// passed around the ring until everyone has every summed chunk. Each GPU sends
// 2(N − 1)/N of the gradient in total, almost independent of N (though the
// number of steps, and so the latency, grows with N).

const LETTERS = 'ABCDEFGH'
const SIZE = 560
const R = 190
const NODE_W = 132
const NODE_H = 74

type State = number[][] // contributors per [gpu][chunk]

function initial(n: number): State {
  return Array.from({ length: n }, () => Array.from({ length: n }, () => 1))
}

/** Sends during step `t` (0-based over 2(N−1) steps): [from, chunk]. */
function sendsAt(n: number, t: number): { from: number; chunk: number }[] {
  const out: { from: number; chunk: number }[] = []
  for (let g = 0; g < n; g++) {
    const chunk = t < n - 1 ? (((g - t) % n) + n) % n : (((g + 1 - (t - (n - 1))) % n) + n) % n
    out.push({ from: g, chunk })
  }
  return out
}

function apply(n: number, state: State, t: number): State {
  const next = state.map((row) => [...row])
  for (const { from, chunk } of sendsAt(n, t)) {
    const to = (from + 1) % n
    if (t < n - 1) next[to][chunk] = state[to][chunk] + state[from][chunk]
    else next[to][chunk] = state[from][chunk]
  }
  return next
}

function stateAt(n: number, step: number): State {
  let s = initial(n)
  for (let t = 0; t < step; t++) s = apply(n, s, t)
  return s
}

// the tour: a ring of 4, then a ring of 8, each played through to the end
const TOUR = [
  { n: 4, ms: 9800 },
  { n: 8, ms: 20500 },
]

export default function RingAllReduce() {
  const reduce = useReducedMotion()
  const [n, setN] = useState(4)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const total = 2 * (n - 1)
  const tour = useTour(TOUR, !reduce, (b) => {
    setN(b.n)
    setStep(0)
    setPlaying(true)
  })

  const state = useMemo(() => stateAt(n, step), [n, step])
  const sends = step < total ? sendsAt(n, step) : []
  const phase = step < n - 1 ? 'Reduce-scatter' : step < total ? 'All-gather' : 'Done'

  useEffect(() => {
    if (!playing) return
    if (step >= total) {
      setPlaying(false)
      return
    }
    const id = setTimeout(() => setStep((s) => s + 1), reduce ? 400 : 1300)
    return () => clearTimeout(id)
  }, [playing, step, total, reduce])

  const pick = (k: number) => {
    setN(k)
    setStep(0)
    setPlaying(false)
  }

  const pos = (g: number) => {
    const a = -Math.PI / 2 + (g / n) * Math.PI * 2
    return { x: SIZE / 2 + R * Math.cos(a), y: SIZE / 2 + R * Math.sin(a) }
  }

  const sentFrac = (Math.min(step, total) / n).toFixed(2)

  return (
    <div className="viz panel ticks ring" {...tour.bind}>
      <div className="ring__controls">
        <div className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              GPUs in the ring <strong>{n}</strong>
            </span>
          </span>
          <div className="seg" role="group" aria-label="GPUs in the ring">
            {[3, 4, 6, 8].map((k) => (
              <button
                key={k}
                className={`seg__btn mono ${k === n ? 'seg__btn--on' : ''}`}
                style={k === n ? { borderColor: 'var(--cyan)', color: '#fff', boxShadow: 'inset 0 -2px 0 var(--cyan)' } : undefined}
                onClick={() => pick(k)}
                aria-pressed={k === n}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="ring__buttons">
          <button className="btn ring__btn" onClick={() => (step >= total ? (setStep(0), setPlaying(true)) : setPlaying((v) => !v))}>
            {playing ? 'Pause' : step >= total ? 'Replay' : 'Play'}
          </button>
          <button className="btn ring__btn" onClick={() => { setPlaying(false); setStep((s) => Math.min(total, s + 1)) }} disabled={step >= total}>
            Step →
          </button>
          <button className="btn ring__btn" onClick={() => { setPlaying(false); setStep(0) }} disabled={step === 0}>
            Reset
          </button>
        </div>
      </div>

      <div className="ring__body">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="ring__svg" role="img" aria-label={`Ring all-reduce with ${n} GPUs, step ${step} of ${total}: ${phase}.`}>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} className="ring__track" />
          {sends.map(({ from, chunk }) => {
            const a = pos(from)
            const b = pos((from + 1) % n)
            const path = `M${a.x},${a.y} L${b.x},${b.y}`
            const mx = (a.x + b.x) / 2
            const my = (a.y + b.y) / 2
            const color = step < n - 1 ? 'var(--magenta)' : 'var(--lime)'
            return (
              <g key={`${step}-${from}`}>
                <path d={path} stroke={color} strokeWidth={1.5} opacity={0.5} fill="none" />
                <g
                  className={reduce ? undefined : 'ring__mover'}
                  style={
                    reduce
                      ? { transform: `translate(${mx}px, ${my}px)` }
                      : ({ '--ax': `${a.x}px`, '--ay': `${a.y}px`, '--bx': `${b.x}px`, '--by': `${b.y}px` } as CSSProperties)
                  }
                >
                  <rect x={-13} y={-11} width={26} height={22} rx={4} fill={color} />
                  <text className="ring__packet" textAnchor="middle" y={4}>
                    {LETTERS[chunk]}
                  </text>
                </g>
              </g>
            )
          })}
          {Array.from({ length: n }, (_, g) => {
            const { x, y } = pos(g)
            const bw = (NODE_W - 16 - (n - 1) * 3) / n
            return (
              <g key={g} transform={`translate(${x - NODE_W / 2} ${y - NODE_H / 2})`}>
                <rect width={NODE_W} height={NODE_H} rx={5} className="ring__node" />
                <text x={8} y={15} className="ring__nodelabel">
                  GPU {g + 1}
                </text>
                {state[g].map((c, k) => {
                  const done = c === n
                  const h = 34 * (c / n)
                  const bx = 8 + k * (bw + 3)
                  return (
                    <g key={k}>
                      <rect x={bx} y={24} width={bw} height={34} rx={2} className="ring__slot" />
                      <rect x={bx} y={24 + 34 - h} width={bw} height={h} rx={2} fill={done ? 'var(--lime)' : 'var(--cyan)'} opacity={done ? 0.95 : 0.35 + 0.5 * (c / n)} />
                      <text x={bx + bw / 2} y={69} className="ring__chunk" textAnchor="middle">
                        {LETTERS[k]}
                      </text>
                    </g>
                  )
                })}
              </g>
            )
          })}
          <text x={SIZE / 2} y={SIZE / 2 - 8} className="ring__phase" textAnchor="middle">
            {phase.toUpperCase()}
          </text>
          <text x={SIZE / 2} y={SIZE / 2 + 14} className="ring__stepnum" textAnchor="middle">
            step {Math.min(step, total)} / {total}
          </text>
        </svg>

        <div className="ring__side">
          <ol className="ring__steps">
            <li className={step < n - 1 ? 'ring__step--on' : ''} style={{ ['--c' as string]: 'var(--magenta)' }}>
              <span className="mono">1 · Reduce-scatter</span>
              <p>
                Each GPU passes one chunk to its neighbour, which adds it to its own. After {n - 1} steps every GPU owns one chunk summed across
                all {n}. Bar height shows how many GPUs’ gradients a chunk already contains.
              </p>
            </li>
            <li className={step >= n - 1 && step < total ? 'ring__step--on' : ''} style={{ ['--c' as string]: 'var(--lime)' }}>
              <span className="mono">2 · All-gather</span>
              <p>The finished chunks travel around the ring for another {n - 1} steps until every GPU holds the full summed gradient.</p>
            </li>
          </ol>
          <div className="ring__stat">
            <span className="mono">Sent per GPU so far</span>
            <strong>{sentFrac}× the gradient</strong>
            <p>
              Ends at 2(N−1)/N = {((2 * (n - 1)) / n).toFixed(2)}×. Every link is busy every step and no GPU is a hotspot, so a ring of 8 costs barely more per GPU
              than a ring of 4.
            </p>
          </div>
        </div>
      </div>
      <TourHint tour={tour} idle="Play it, or step through it yourself" className="tour-hint--inline" />
    </div>
  )
}
