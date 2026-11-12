import { useRef, useState } from 'react'
import { useReducedMotion } from '../lib/useReducedMotion'
import { useTour } from '../lib/useTour'
import TourHint from './TourHint'
import { ACCELERATORS, VENDOR_COLOR, type Accelerator } from '../data/accelerators'
import { logScale, decades, logSlider, fmtCompact, fmtTflops, clamp } from '../lib/viz'

const ANY_PROJECTED = ACCELERATORS.some((a) => a.projected)

// Interactive roofline for LLM serving. Attainable throughput is
// min(peak compute, bandwidth × arithmetic intensity). For a BF16 matmul that
// reads a weight matrix once and applies it to B tokens, intensity ≈ B FLOP/byte
// (2·B·N FLOPs over 2·N bytes), so decode with B users and prefill of an
// L-token prompt are just two points on the same x-axis.

const IDS = ['v100', 'a100', 'h100', 'h200', 'b200', 'mi300x', 'mi355x', 'rubin']
const GPUS = IDS.map((id) => ACCELERATORS.find((a) => a.id === id)).filter(Boolean) as Accelerator[]

const W = 760
const H = 430
const PAD = { top: 26, right: 26, bottom: 54, left: 74 }
const X = { min: 0.5, max: 20000 } // FLOP / byte
const Y = { min: 0.5, max: 8000 } // TFLOPS
const x = logScale(X.min, X.max, PAD.left, W - PAD.right)
const y = logScale(Y.min, Y.max, H - PAD.bottom, PAD.top)

const B = { min: 1, max: 1024 }
const L = { min: 16, max: 32768 }

const DECODE = 'var(--magenta)'
const PREFILL = 'var(--cyan)'

const ridge = (g: Accelerator) => g.compute / g.bandwidth
const attain = (g: Accelerator, ai: number) => Math.min(g.compute, g.bandwidth * ai)

function roofPath(g: Accelerator) {
  const r = ridge(g)
  return `M${x(X.min)},${y(attain(g, X.min))} L${x(r)},${y(g.compute)} L${x(X.max)},${y(g.compute)}`
}

// the tour acts out the page's two prompts: grow the H100's decode batch until the dot
// reaches the ridge, then swap in the H200 and watch the memory-bound point lift
const TOUR = [
  { gpu: 'h100', batch: 1, ms: 2600 },
  { gpu: 'h100', batch: 8, ms: 2600 },
  { gpu: 'h100', batch: 64, ms: 2600 },
  { gpu: 'h100', batch: 512, ms: 3200 },
  { gpu: 'h100', batch: 8, ms: 2600 },
  { gpu: 'h200', batch: 8, ms: 3400 },
]

export default function Roofline() {
  const reduce = useReducedMotion()
  const [gpuId, setGpuId] = useState('h100')
  const [batch, setBatch] = useState(8)
  const [prompt, setPrompt] = useState(2048)
  const tour = useTour(TOUR, !reduce, (b) => {
    setGpuId(b.gpu)
    setBatch(b.batch)
  })
  const [hoverAI, setHoverAI] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const gpu = GPUS.find((g) => g.id === gpuId) ?? GPUS[2]
  const accent = VENDOR_COLOR[gpu.vendor]
  const r = ridge(gpu)

  const dAI = batch
  const dPerf = attain(gpu, dAI)
  const dPct = (dPerf / gpu.compute) * 100
  const pAI = prompt
  const pPerf = attain(gpu, pAI)
  const pPct = (pPerf / gpu.compute) * 100
  const decodeBound = dAI < r

  const onMove = (clientX: number) => {
    const el = svgRef.current
    if (!el) return
    const box = el.getBoundingClientRect()
    const px = ((clientX - box.left) / box.width) * W
    if (px < PAD.left || px > W - PAD.right) return setHoverAI(null)
    setHoverAI(clamp(x.invert(px), X.min, X.max))
  }

  const hx = hoverAI != null ? x(hoverAI) : 0
  const hPerf = hoverAI != null ? attain(gpu, hoverAI) : 0

  return (
    <div className="viz panel ticks" {...tour.bind}>
      <div className="estimator__field estimator__field--gpu">
        <span className="estimator__field-head mono">
          <span className="viz__head-label">
            Accelerator <strong style={{ color: accent }}>{gpu.name}</strong>
          </span>
          <span className="viz__head-meta">
            {fmtTflops(gpu.compute)} · {gpu.bandwidth} TB/s
          </span>
        </span>
        <div className="estimator__gpus">
          {GPUS.map((g) => {
            const on = g.id === gpuId
            return (
              <button
                key={g.id}
                className={`estimator__gpu mono ${on ? 'estimator__gpu--active' : ''}`}
                style={on ? { borderColor: VENDOR_COLOR[g.vendor], color: '#fff', boxShadow: `0 0 10px ${VENDOR_COLOR[g.vendor]}55` } : undefined}
                onClick={() => setGpuId(g.id)}
                aria-pressed={on}
              >
                <span className="estimator__gpu-dot" style={{ background: VENDOR_COLOR[g.vendor] }} />
                {g.name}
                {g.projected ? '*' : ''}
              </button>
            )
          })}
        </div>
      </div>

      <div className="estimator__controls">
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            Decode batch · users at once <strong style={{ color: DECODE }}>{batch}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            value={logSlider.toPos(batch, B.min, B.max)}
            onChange={(e) => setBatch(Math.round(logSlider.toVal(+e.target.value, B.min, B.max)))}
            aria-label="Decode batch size"
          />
        </label>
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            Prefill · prompt length <strong>{fmtCompact(prompt)} tok</strong>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            value={logSlider.toPos(prompt, L.min, L.max)}
            onChange={(e) => setPrompt(Math.round(logSlider.toVal(+e.target.value, L.min, L.max)))}
            aria-label="Prompt length"
          />
        </label>
      </div>

      <div className="viz__legend mono">
        <span className="viz__legend-item">
          <span className="viz__swatch" style={{ background: accent }} /> {gpu.name} roofline
        </span>
        <span className="viz__legend-item">
          <span className="viz__swatch viz__swatch--ghost" /> other chips
        </span>
        <span className="viz__legend-item">
          <span className="viz__dot" style={{ background: DECODE }} /> decode
        </span>
        <span className="viz__legend-item">
          <span className="viz__dot" style={{ background: PREFILL }} /> prefill
        </span>
        <span className="viz__legend-axis">log–log · BF16 dense</span>
      </div>

      <div className="viz__scroll">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="viz__svg"
          role="img"
          aria-label={`Roofline for ${gpu.name}: ridge point ${Math.round(r)} FLOPs per byte. Decode at batch ${batch} reaches ${dPct.toFixed(1)}% of peak; prefill of ${prompt} tokens reaches ${pPct.toFixed(0)}%.`}
          onMouseMove={(e) => onMove(e.clientX)}
          onMouseLeave={() => setHoverAI(null)}
          onTouchMove={(e) => onMove(e.touches[0].clientX)}
          onTouchEnd={() => setHoverAI(null)}
        >
          {/* memory-bound / compute-bound regions */}
          <rect x={PAD.left} y={PAD.top} width={x(r) - PAD.left} height={H - PAD.top - PAD.bottom} className="viz__region viz__region--mem" />
          <rect x={x(r)} y={PAD.top} width={W - PAD.right - x(r)} height={H - PAD.top - PAD.bottom} className="viz__region viz__region--cmp" />
          <text x={PAD.left + 10} y={PAD.top + 18} className="viz__regionlabel" style={{ fill: DECODE }}>
            MEMORY-BOUND
          </text>
          <text x={W - PAD.right - 10} y={PAD.top + 18} className="viz__regionlabel" textAnchor="end" style={{ fill: PREFILL }}>
            COMPUTE-BOUND
          </text>
  
          {/* grid + axes */}
          {decades(Y.min, Y.max).map((t) => (
            <g key={`y${t}`}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="viz__grid" />
              <text x={PAD.left - 10} y={y(t) + 4} className="viz__tick" textAnchor="end">
                {fmtCompact(t)}
              </text>
            </g>
          ))}
          {decades(X.min, X.max).map((t) => (
            <g key={`x${t}`}>
              <line x1={x(t)} x2={x(t)} y1={PAD.top} y2={H - PAD.bottom} className="viz__grid" />
              <text x={x(t)} y={H - PAD.bottom + 18} className="viz__tick" textAnchor="middle">
                {fmtCompact(t)}
              </text>
            </g>
          ))}
          <text x={(PAD.left + W - PAD.right) / 2} y={H - 10} className="viz__axistitle" textAnchor="middle">
            ARITHMETIC INTENSITY · FLOPs per byte read from HBM
          </text>
          <text transform={`translate(18 ${(PAD.top + H - PAD.bottom) / 2}) rotate(-90)`} className="viz__axistitle" textAnchor="middle">
            ATTAINABLE TFLOPS
          </text>
  
          {/* ghost roofs */}
          {GPUS.filter((g) => g.id !== gpu.id).map((g) => (
            <path key={g.id} d={roofPath(g)} className="viz__ghost" />
          ))}
  
          {/* selected roof */}
          <path d={roofPath(gpu)} fill="none" stroke={accent} strokeWidth={2.5} style={{ filter: `drop-shadow(0 0 5px ${accent})` }} />
          <line x1={x(r)} x2={x(r)} y1={y(gpu.compute)} y2={H - PAD.bottom} className="viz__ridge" />
          <text x={x(r) + 6} y={H - PAD.bottom - 8} className="viz__note">
            ridge {Math.round(r)} FLOP/B
          </text>
          <text x={x(X.max) - 4} y={y(gpu.compute) - 8} className="viz__note" textAnchor="end">
            peak {fmtTflops(gpu.compute)}
          </text>
          <text
            x={x(Math.sqrt(X.min * r)) - 6}
            y={y(attain(gpu, Math.sqrt(X.min * r))) - 10}
            className="viz__note"
            textAnchor="end"
          >
            slope = {gpu.bandwidth} TB/s
          </text>
  
          {/* operating points */}
          <g className="viz__pt">
            <circle cx={x(pAI)} cy={y(pPerf)} r={8} fill={PREFILL} stroke="var(--bg)" strokeWidth={2} />
            <text x={x(pAI)} y={y(pPerf) + 24} className="viz__ptlabel" textAnchor="middle" style={{ fill: 'var(--ink)' }}>
              prefill
            </text>
          </g>
          <g className="viz__pt">
            <circle cx={x(dAI)} cy={y(dPerf)} r={8} fill={DECODE} stroke="var(--bg)" strokeWidth={2} />
            <text x={x(dAI) + 12} y={y(dPerf) + 4} className="viz__ptlabel" style={{ fill: 'var(--ink)' }}>
              decode ×{batch}
            </text>
          </g>
  
          {/* hover crosshair */}
          {hoverAI != null && (
            <g pointerEvents="none">
              <line x1={hx} x2={hx} y1={PAD.top} y2={H - PAD.bottom} className="viz__cross" />
              <circle cx={hx} cy={y(hPerf)} r={5} fill={accent} />
              <g transform={`translate(${hx > W * 0.66 ? hx - 196 : hx + 10} ${PAD.top + 30})`}>
                <rect width={186} height={50} rx={3} className="viz__tipbox" />
                <text x={10} y={20} className="viz__tiptext">
                  {fmtCompact(hoverAI)} FLOP/byte
                </text>
                <text x={10} y={38} className="viz__tiptext viz__tiptext--dim">
                  → {fmtTflops(hPerf)} ({((hPerf / gpu.compute) * 100).toFixed(hPerf / gpu.compute < 0.1 ? 1 : 0)}%)
                </text>
              </g>
            </g>
          )}
        </svg>
      </div>

      <div className="viz__readout">
        <div className="viz__stat" style={{ ['--c' as string]: DECODE }}>
          <span className="viz__stat-k mono">Decode · {batch} user{batch > 1 ? 's' : ''}</span>
          <span className="viz__stat-v">{dPct < 10 ? dPct.toFixed(1) : Math.round(dPct)}% of peak</span>
          <span className="viz__stat-note">
            {decodeBound
              ? `Memory-bound. Each weight byte read from HBM is used for only ${batch} multiply-add${batch > 1 ? 's' : ''}; the ${gpu.name} needs about ${Math.round(r)} users in the batch to keep its cores busy.`
              : `Compute-bound. With ${batch} users sharing every weight read, the batch is past the ridge, so the cores, not memory, set the pace.`}
          </span>
        </div>
        <div className="viz__stat" style={{ ['--c' as string]: PREFILL }}>
          <span className="viz__stat-k mono">Prefill · {fmtCompact(prompt)}-token prompt</span>
          <span className="viz__stat-v">{pPct < 10 ? pPct.toFixed(1) : Math.round(pPct)}% of peak</span>
          <span className="viz__stat-note">
            {pAI >= r
              ? 'Compute-bound. Every prompt token is processed in parallel against the same weights, so one read feeds thousands of operations.'
              : `Short prompts don’t carry enough tokens to amortise the weight read; below ${Math.round(r)} tokens even prefill waits on memory.`}
          </span>
        </div>
      </div>

      <p className="estimator__foot mono">
        Intensity ≈ tokens sharing one weight read (2·B·N FLOPs ÷ 2·N bytes in BF16). Ignores the attention KV-cache read, which stays near 1
        FLOP/byte at any batch, so real decode sits even lower. Hover the chart to read any point.{ANY_PROJECTED && ' * projected.'}
      </p>
      <TourHint tour={tour} idle="Move the sliders or pick a chip" className="tour-hint--inline" />
    </div>
  )
}

/** Compact bar list: the ridge point (FLOPs/byte to saturate compute) per generation. */
export function RidgeBars() {
  const ids = ['p100', 'v100', 'a100', 'mi250x', 'h100', 'mi300x', 'h200', 'b200', 'mi355x', 'rubin', 'mi400']
  const rows = ids
    .map((id) => ACCELERATORS.find((a) => a.id === id))
    .filter(Boolean)
    .map((a) => ({ a: a as Accelerator, r: ridge(a as Accelerator) }))
  const max = Math.max(...rows.map((d) => d.r))
  return (
    <div className="ridge panel ticks">
      <div className="ridge__head mono">
        <span>Ridge point · FLOPs needed per byte to stay compute-bound</span>
        <span className="ridge__head-dim">higher = harder to feed</span>
      </div>
      <ul className="ridge__list">
        {rows.map(({ a, r }) => (
          <li key={a.id} className="ridge__row">
            <span className="ridge__name mono">
              <span className="estimator__gpu-dot" style={{ background: VENDOR_COLOR[a.vendor] }} />
              {a.name}
              {a.projected ? '*' : ''}
              <span className="ridge__year">{a.year}</span>
            </span>
            <span className="ridge__track">
              <span className="ridge__fill" style={{ width: `${(r / max) * 100}%` }} />
            </span>
            <span className="ridge__val mono">{Math.round(r)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
