import { useRef, useState } from 'react'
import { MODELS, paramsRead, type ModelSpec } from '../data/inference'
import { ACCELERATORS, VENDOR_COLOR, type Accelerator } from '../data/accelerators'
import { DATACENTER } from '../data/hardware-datacenter'
import { logScale, linScale, decades, logSlider, fmtCompact, clamp } from '../lib/viz'

// First-order decode model. Each decode step streams the weights it needs once
// (all of them for a dense model; for a mixture-of-experts, the shared layers
// plus the experts its batch is routed to, see paramsRead) plus every active
// sequence's KV cache, and does 2 FLOPs per active parameter per sequence. Step
// time is whichever of the two takes longer:
//   t(B) = max( (W(B) + B·ctx·kv) / (BW·ηbw),  2·A·B / (C·ηc) )
// Per-user speed is 1/t, total throughput is B/t. Efficiencies are typical
// achieved fractions of peak, not vendor numbers.

const ETA_BW = 0.8
const ETA_C = 0.6
const MEM_USABLE = 0.9

const GPU_IDS = ['h100', 'h200', 'b200', 'mi300x']
const GPUS = GPU_IDS.map((id) => ACCELERATORS.find((a) => a.id === id)).filter(Boolean) as Accelerator[]
// the cheapest public on-demand rate the /silicon page lists for each GPU
const DEFAULT_PRICE: Record<string, number> = Object.fromEntries(
  GPU_IDS.map((id) => [id, DATACENTER.find((d) => d.id === id)?.rentUSDhr ?? 4]),
)

const PRECS = [
  { id: 'fp16', label: 'BF16', bytes: 2, flopMult: 1 },
  { id: 'fp8', label: 'FP8', bytes: 1, flopMult: 2 },
]

// Largest group we model. Past 8 GPUs a real deployment adds pipeline stages or
// a rack-scale NVLink domain; the first-order model treats them as one pool.
const MAX_GROUP = 64

interface Setup {
  model: ModelSpec
  bytesPerParam: number
  n: number // GPUs in the group
  nWeights: number // GPUs the weights alone would need
  weightsB: number // bytes
  kvTok: number // bytes per cached token
  bw: number // bytes/s aggregate effective
  flops: number // FLOP/s aggregate effective
  active: number // active params
  bmax: number
}

const capacity = (n: number, gpu: Accelerator) => MEM_USABLE * n * gpu.memory * 1e9

function setup(model: ModelSpec, gpu: Accelerator, prec: (typeof PRECS)[number], ctx: number): Setup | null {
  const weightsB = model.params * 1e9 * prec.bytes
  const kvTok = 2 * model.layers * model.kvHeads * model.headDim * prec.bytes
  // smallest power-of-two group that holds the weights with headroom...
  let n = 1
  while (n <= MAX_GROUP && weightsB > 0.65 * n * gpu.memory * 1e9) n *= 2
  if (n > MAX_GROUP) return null
  const nWeights = n
  // ...grown until at least one full-length conversation's KV cache fits beside them
  while (n < MAX_GROUP && capacity(n, gpu) - weightsB < ctx * kvTok) n *= 2
  const bmax = Math.floor((capacity(n, gpu) - weightsB) / (ctx * kvTok))
  return {
    model,
    bytesPerParam: prec.bytes,
    n,
    nWeights,
    weightsB,
    kvTok,
    bw: n * gpu.bandwidth * 1e12 * ETA_BW,
    flops: n * gpu.compute * prec.flopMult * 1e12 * ETA_C,
    active: (model.active ?? model.params) * 1e9,
    bmax,
  }
}

function step(s: Setup, b: number, ctx: number) {
  const read = paramsRead(s.model, b) * 1e9 * s.bytesPerParam
  const kv = b * ctx * s.kvTok
  const tMem = (read + kv) / s.bw
  const tCmp = (2 * s.active * b) / s.flops
  const t = Math.max(tMem, tCmp)
  return { t, user: 1 / t, perGpu: b / t / s.n, memBound: tMem >= tCmp, kvShare: kv / (read + kv) }
}

function curve(s: Setup, ctx: number) {
  const pts: { b: number; x: number; y: number }[] = []
  const hi = Math.max(1, s.bmax)
  for (let i = 0; i <= 48; i++) {
    const b = Math.max(1, Math.round(Math.pow(hi, i / 48)))
    if (pts.length && pts[pts.length - 1].b === b) continue
    const r = step(s, b, ctx)
    pts.push({ b, x: r.user, y: r.perGpu })
  }
  return pts
}

const W = 760
const H = 380
const PAD = { top: 24, right: 92, bottom: 52, left: 70 }

export default function BatchingSim() {
  const [modelId, setModelId] = useState('llama70b')
  const [gpuId, setGpuId] = useState('h100')
  const [precId, setPrecId] = useState('fp8')
  const [ctxPick, setCtx] = useState(4096)
  const [batchPos, setBatchPos] = useState(560) // log-slider position over 1..bmax
  const [price, setPrice] = useState<number | null>(null)
  const [hover, setHover] = useState<{ b: number; x: number; y: number } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const model = MODELS.find((m) => m.id === modelId) ?? MODELS[1]
  const prec = PRECS.find((p) => p.id === precId) ?? PRECS[1]
  const gpu = GPUS.find((g) => g.id === gpuId) ?? GPUS[0]
  const accent = VENDOR_COLOR[gpu.vendor]
  const rate = price ?? DEFAULT_PRICE[gpu.id]
  // a conversation can't be longer than the model's context window
  const ctxMin = Math.min(512, model.maxContext)
  const ctx = Math.min(ctxPick, model.maxContext)

  const setups = GPUS.map((g) => ({ g, s: setup(model, g, prec, ctx) }))
  const sel = setups.find((d) => d.g.id === gpu.id)?.s ?? null
  const ok = sel && sel.bmax >= 1

  const batch = ok ? clamp(Math.round(logSlider.toVal(batchPos, 1, Math.max(2, sel!.bmax))), 1, sel!.bmax) : 1
  const r = ok ? step(sel!, batch, ctx) : null
  const costPerM = r ? ((sel!.n * rate) / 3600 / (r.perGpu * sel!.n)) * 1e6 : 0

  // scales from every curve so switching GPU doesn't rescale the chart
  const curves = setups.map(({ g, s }) => ({ g, pts: s && s.bmax >= 1 ? curve(s, ctx) : [] }))
  const all = curves.flatMap((c) => c.pts)
  const xMax = all.length ? Math.max(...all.map((p) => p.x)) * 1.08 : 100
  const yLo = all.length ? Math.max(1, Math.min(...all.map((p) => p.y)) * 0.6) : 1
  const yHi = all.length ? Math.max(...all.map((p) => p.y)) * 1.6 : 1000
  const x = linScale(0, xMax, PAD.left, W - PAD.right)
  const y = logScale(yLo, yHi, H - PAD.bottom, PAD.top)
  const xTicks = Array.from({ length: 6 }, (_, i) => (xMax / 1.08) * (i / 5))

  const selPts = curves.find((c) => c.g.id === gpu.id)?.pts ?? []
  const line = (pts: { x: number; y: number }[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.x).toFixed(1)},${y(p.y).toFixed(1)}`).join(' ')

  const onMove = (clientX: number, clientY: number) => {
    const el = svgRef.current
    if (!el || !selPts.length) return
    const box = el.getBoundingClientRect()
    const px = ((clientX - box.left) / box.width) * W
    const py = ((clientY - box.top) / box.height) * H
    let best = selPts[0]
    let bd = Infinity
    for (const p of selPts) {
      const d = (x(p.x) - px) ** 2 + (y(p.y) - py) ** 2
      if (d < bd) {
        bd = d
        best = p
      }
    }
    setHover(bd < 60 ** 2 ? best : null)
  }

  return (
    <div className="viz panel ticks">
      <div className="batch__selectors">
        <div className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Model <strong>{model.name}</strong>
            </span>
          </span>
          <div className="estimator__gpus">
            {MODELS.map((m) => (
              <button
                key={m.id}
                className={`estimator__gpu mono ${m.id === modelId ? 'estimator__gpu--active' : ''}`}
                onClick={() => setModelId(m.id)}
                aria-pressed={m.id === modelId}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>
        <div className="batch__row">
          <div className="estimator__field">
            <span className="estimator__field-head mono">
              <span className="viz__head-label">
                Serve on <strong style={{ color: accent }}>{gpu.name}</strong>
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
                    onClick={() => {
                      setGpuId(g.id)
                      setPrice(null)
                    }}
                    aria-pressed={on}
                  >
                    <span className="estimator__gpu-dot" style={{ background: VENDOR_COLOR[g.vendor] }} />
                    {g.name}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="estimator__field">
            <span className="estimator__field-head mono">
              <span className="viz__head-label">
                Precision <strong>{prec.label}</strong>
              </span>
            </span>
            <div className="seg" role="group" aria-label="Precision">
              {PRECS.map((p) => (
                <button
                  key={p.id}
                  className={`seg__btn mono ${p.id === precId ? 'seg__btn--on' : ''}`}
                  style={p.id === precId ? { borderColor: 'var(--cyan)', color: '#fff', boxShadow: 'inset 0 -2px 0 var(--cyan)' } : undefined}
                  onClick={() => setPrecId(p.id)}
                  aria-pressed={p.id === precId}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="estimator__controls">
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Concurrent users <strong style={{ color: 'var(--magenta)' }}>{ok ? batch : '—'}</strong>
            </span>
            <span className="viz__head-meta">{ok ? `max ${sel!.bmax.toLocaleString()} before memory is full` : ''}</span>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            value={batchPos}
            disabled={!ok}
            onChange={(e) => setBatchPos(+e.target.value)}
            aria-label="Concurrent users"
          />
        </label>
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Tokens in context per user <strong>{fmtCompact(ctx)}</strong>
            </span>
            <span className="viz__head-meta">model max {fmtCompact(model.maxContext)}</span>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            value={logSlider.toPos(ctx, ctxMin, model.maxContext)}
            onChange={(e) => setCtx(Math.min(model.maxContext, Math.round(logSlider.toVal(+e.target.value, ctxMin, model.maxContext) / 256) * 256))}
            aria-label="Tokens in context per user"
          />
        </label>
      </div>

      {!ok ? (
        <div className="estimator__verdict estimator__verdict--down">
          <span className="estimator__verdict-tag mono">Won’t serve</span>
          <span className="estimator__verdict-note">
            {sel
              ? `Even ${sel.n} × ${gpu.name} can’t hold the weights plus one ${fmtCompact(ctx)}-token conversation’s KV cache. Shorten the context${prec.id === 'fp8' ? '' : ' or use FP8'}.`
              : `${model.name} in ${prec.label} needs more than ${MAX_GROUP} × ${gpu.name}.${prec.id === 'fp8' ? '' : ' Try FP8.'}`}
          </span>
        </div>
      ) : (
        <>
          <div className="viz__legend mono">
            <span className="viz__legend-item">
              <span className="viz__swatch" style={{ background: accent }} /> {gpu.name} × {sel!.n}
            </span>
            <span className="viz__legend-item">
              <span className="viz__swatch viz__swatch--ghost" /> other GPUs
            </span>
            <span className="viz__legend-item">
              <span className="viz__dot" style={{ background: 'var(--magenta)' }} /> your batch
            </span>
            <span className="viz__legend-item">
              <span className="viz__dot batch__end-key" /> memory full
            </span>
            <span className="viz__legend-axis">each curve runs from 1 user to a full GPU</span>
          </div>

          <div className="viz__scroll">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              className="viz__svg"
              role="img"
              aria-label={`Throughput versus per-user speed for ${model.name} on ${sel!.n} ${gpu.name}. At ${batch} users each user gets ${Math.round(r!.user)} tokens per second and each GPU produces ${Math.round(r!.perGpu)} tokens per second.`}
              onMouseMove={(e) => onMove(e.clientX, e.clientY)}
              onMouseLeave={() => setHover(null)}
            >
              {decades(yLo, yHi).map((t) => (
                <g key={`y${t}`}>
                  <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="viz__grid" />
                  <text x={PAD.left - 10} y={y(t) + 4} className="viz__tick" textAnchor="end">
                    {fmtCompact(t)}
                  </text>
                </g>
              ))}
              {xTicks.map((t) => (
                <g key={`x${t}`}>
                  <line x1={x(t)} x2={x(t)} y1={PAD.top} y2={H - PAD.bottom} className="viz__grid" />
                  <text x={x(t)} y={H - PAD.bottom + 18} className="viz__tick" textAnchor="middle">
                    {Math.round(t)}
                  </text>
                </g>
              ))}
              <text x={(PAD.left + W - PAD.right) / 2} y={H - 10} className="viz__axistitle" textAnchor="middle">
                SPEED EACH USER SEES · tokens / s per user →
              </text>
              <text transform={`translate(16 ${(PAD.top + H - PAD.bottom) / 2}) rotate(-90)`} className="viz__axistitle" textAnchor="middle">
                TOKENS / S PER GPU
              </text>
  
              {curves
                .filter((c) => c.g.id !== gpu.id && c.pts.length)
                .map((c) => {
                  const end = c.pts[c.pts.length - 1]
                  return (
                    <g key={c.g.id}>
                      <path d={line(c.pts)} className="viz__ghost" />
                      <circle cx={x(end.x)} cy={y(end.y)} r={3.5} className="batch__end batch__end--ghost" />
                      <text x={x(end.x) - 8} y={y(end.y) + 4} className="viz__note" textAnchor="end" style={{ fill: 'var(--ink-faint)' }}>
                        {c.g.name}
                      </text>
                    </g>
                  )
                })}
  
              <path d={line(selPts)} fill="none" stroke={accent} strokeWidth={2.5} style={{ filter: `drop-shadow(0 0 5px ${accent})` }} />
              {selPts.length > 0 && (
                <>
                  <text x={x(selPts[0].x)} y={y(selPts[0].y) + 20} className="viz__note" textAnchor="end">
                    1 user
                  </text>
                  <circle cx={x(selPts[selPts.length - 1].x)} cy={y(selPts[selPts.length - 1].y)} r={5} className="batch__end" style={{ stroke: accent }} />
                </>
              )}
  
              <g className="viz__pt">
                <circle cx={x(r!.user)} cy={y(r!.perGpu)} r={8} fill="var(--magenta)" stroke="var(--bg)" strokeWidth={2} />
                <text x={x(r!.user) + 12} y={y(r!.perGpu) - 10} className="viz__ptlabel" style={{ fill: 'var(--ink)' }}>
                  {batch} user{batch > 1 ? 's' : ''}
                </text>
              </g>
  
              {hover && (
                <g pointerEvents="none">
                  <circle cx={x(hover.x)} cy={y(hover.y)} r={5} fill={accent} />
                  <g transform={`translate(${x(hover.x) > W * 0.6 ? x(hover.x) - 196 : x(hover.x) + 12} ${Math.max(PAD.top, y(hover.y) - 60)})`}>
                    <rect width={184} height={52} rx={3} className="viz__tipbox" />
                    <text x={10} y={20} className="viz__tiptext">
                      {hover.b} users
                    </text>
                    <text x={10} y={38} className="viz__tiptext viz__tiptext--dim">
                      {Math.round(hover.x)} tok/s each · {fmtCompact(hover.y)}/GPU
                    </text>
                  </g>
                </g>
              )}
            </svg>
          </div>

          <div className="batch__stats">
            <div className="viz__stat" style={{ ['--c' as string]: 'var(--magenta)' }}>
              <span className="viz__stat-k mono">Each user sees</span>
              <span className="viz__stat-v">{Math.round(r!.user)} tok/s</span>
              <span className="viz__stat-note">{(r!.t * 1000).toFixed(1)} ms between tokens</span>
            </div>
            <div className="viz__stat" style={{ ['--c' as string]: 'var(--cyan)' }}>
              <span className="viz__stat-k mono">Each GPU produces</span>
              <span className="viz__stat-v">{fmtCompact(r!.perGpu)} tok/s</span>
              <span className="viz__stat-note">
                {sel!.n} GPU{sel!.n > 1 ? 's' : ''} in the group
                {sel!.n > sel!.nWeights ? ` (the weights need ${sel!.nWeights}; the rest hold KV cache)` : ''} ·{' '}
                {Math.round(r!.kvShare * 100)}% of bytes read are KV cache
              </span>
            </div>
            <div className="viz__stat" style={{ ['--c' as string]: 'var(--lime)' }}>
              <span className="viz__stat-k mono">Cost per million output tokens</span>
              <span className="viz__stat-v">${costPerM < 1 ? costPerM.toFixed(2) : costPerM < 10 ? costPerM.toFixed(1) : Math.round(costPerM)}</span>
              <label className="batch__price mono">
                at ${rate.toFixed(2)}/GPU-hour
                <input type="range" min={1} max={10} step={0.25} value={rate} onChange={(e) => setPrice(+e.target.value)} aria-label="GPU price per hour" />
              </label>
            </div>
          </div>

          <div className={`estimator__verdict ${r!.memBound ? 'estimator__verdict--down' : ''}`}>
            <span className="estimator__verdict-tag mono">{r!.memBound ? 'Memory-bound' : 'Compute-bound'}</span>
            <span className="estimator__verdict-note">
              {r!.memBound
                ? r!.kvShare > 0.5
                  ? 'Most of each step is spent reading KV caches. Every extra user now adds their own bytes, so the free lunch is over. Shorter contexts, FP8 KV or GQA move the wall.'
                  : 'The step is dominated by streaming the weights, which every user shares. Adding users barely slows anyone down, so throughput and cost improve almost for free.'
                : 'The batch is large enough that the math, not memory, sets the step time. More users now slow everyone down in proportion.'}
            </span>
          </div>
        </>
      )}

      <p className="estimator__foot mono">
        First-order model: step time = max(bytes read ÷ bandwidth, FLOPs ÷ compute) at {ETA_BW * 100}% of peak bandwidth and {ETA_C * 100}% of
        peak compute. The group is the smallest power-of-two set of GPUs whose memory holds the weights with headroom plus at least one
        full-length conversation. A mixture-of-experts step reads only the experts its batch is routed to (taken as uniform),
        and the KV cache is stored at the weights’ precision. Prices default to the cheapest public on-demand rate (October 2026); drag to use your own.
        Ignores prefill, attention FLOPs and communication.
      </p>
    </div>
  )
}
