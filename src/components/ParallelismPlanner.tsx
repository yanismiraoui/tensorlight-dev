import { useState } from 'react'
import { fmtGB } from '../lib/viz'

// Interactive 3D-parallelism planner. Training memory per GPU with mixed-
// precision Adam is ~16 bytes per parameter: BF16 weights (2) + BF16 grads (2)
// + FP32 master weights, momentum and variance (12). Tensor and pipeline
// parallelism divide the parameters a GPU holds; data parallelism replicates
// them unless ZeRO shards the replicated state across the data-parallel group.

interface Model {
  id: string
  name: string
  params: number // billions
  layers: number
}

const MODELS: Model[] = [
  { id: '8b', name: 'Llama 3.1 8B', params: 8, layers: 32 },
  { id: '70b', name: 'Llama 3.1 70B', params: 70, layers: 80 },
  { id: '405b', name: 'Llama 3.1 405B', params: 405, layers: 126 },
]

const DEGREES = [1, 2, 4, 8]
const GPU_MEM = 80 // H100 80 GB
const ZERO = [
  { id: 0, label: 'Off', note: 'Every replica keeps full weights, gradients and optimizer state.' },
  { id: 1, label: 'ZeRO-1', note: 'Optimizer state is split across the data-parallel group.' },
  { id: 2, label: 'ZeRO-2', note: 'Gradients are split too.' },
  { id: 3, label: 'ZeRO-3', note: 'Weights are split as well and gathered just in time (FSDP).' },
]

const C_DP = 'var(--cyan)'
const C_TP = 'var(--magenta)'
const C_PP = 'var(--violet)'

// stage fills: one hue (violet), stepping lighter with depth so stages read as ordered
const stageFill = (s: number, pp: number) => {
  const t = pp === 1 ? 0.5 : s / (pp - 1)
  return `hsla(${270 - t * 20}, 85%, ${30 + t * 26}%, 0.85)`
}

const W = 760
const H = 300
const MAX_SHOWN = 4

function Picker({
  label,
  value,
  onChange,
  color,
  options = DEGREES,
}: {
  label: string
  value: number
  onChange: (v: number) => void
  color: string
  options?: number[]
}) {
  return (
    <div className="estimator__field">
      <span className="estimator__field-head mono">
        <span className="viz__head-label">
          {label} <strong style={{ color }}>×{value}</strong>
        </span>
      </span>
      <div className="seg" role="group" aria-label={label}>
        {options.map((d) => (
          <button
            key={d}
            className={`seg__btn mono ${d === value ? 'seg__btn--on' : ''}`}
            style={d === value ? { borderColor: color, color: '#fff', boxShadow: `inset 0 -2px 0 ${color}` } : undefined}
            onClick={() => onChange(d)}
            aria-pressed={d === value}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function ParallelismPlanner() {
  const [modelId, setModelId] = useState('70b')
  const [dp, setDp] = useState(4)
  const [tp, setTp] = useState(4)
  const [pp, setPp] = useState(2)
  const [zero, setZero] = useState(1)

  const model = MODELS.find((m) => m.id === modelId) ?? MODELS[1]
  const gpus = dp * tp * pp
  const perShard = (model.params * 1e9) / (tp * pp) // params held by one model shard

  const weightsGB = (perShard * 2) / 1e9 / (zero >= 3 ? dp : 1)
  const gradsGB = (perShard * 2) / 1e9 / (zero >= 2 ? dp : 1)
  const optGB = (perShard * 12) / 1e9 / (zero >= 1 ? dp : 1)
  const totalGB = weightsGB + gradsGB + optGB
  const fits = totalGB <= GPU_MEM * 0.8 // leave ~20% for activations & buffers
  const scaleMax = Math.max(GPU_MEM, totalGB) * 1.05

  const layersPerStage = Math.ceil(model.layers / pp)

  // --- layout of the GPU grid ------------------------------------------------
  const shown = Math.min(dp, MAX_SHOWN)
  const gap = 18
  const labelH = 22
  const blockW = (W - gap * (shown - 1)) / shown
  const rowGap = pp > 1 ? 10 : 0
  const rowH = Math.min(44, (H - labelH - 30 - rowGap * (pp - 1)) / pp)
  const cellGap = 3
  const cellW = (blockW - 16 - cellGap * (tp - 1)) / tp
  const gridH = labelH + pp * rowH + rowGap * (pp - 1) + 16
  const svgH = gridH + 34

  const commLines: { k: string; c: string; t: string }[] = []
  if (tp > 1) commLines.push({ k: 'Tensor', c: C_TP, t: `All-reduce inside every layer across ${tp} GPUs. Twice per block forward and twice backward, so it must ride NVLink inside one server.` })
  if (pp > 1) commLines.push({ k: 'Pipeline', c: C_PP, t: `Activations handed down ${pp - 1} stage boundar${pp - 1 > 1 ? 'ies' : 'y'} each micro-batch. Light traffic, fine across servers.` })
  if (dp > 1) commLines.push({ k: 'Data', c: C_DP, t: `Gradient all-reduce across ${dp} replicas once per step. Large but overlappable with the backward pass.` })
  if (commLines.length === 0) commLines.push({ k: 'None', c: 'var(--ink-faint)', t: 'A single GPU holds everything. No communication, and no chance of fitting a large model.' })

  return (
    <div className="viz panel ticks">
      <div className="estimator__field estimator__field--gpu">
        <span className="estimator__field-head mono">
          <span className="viz__head-label">
            Model <strong>{model.name}</strong>
          </span>
          <span className="viz__head-meta">
            {model.layers} layers · {model.params}B params · on H100 80 GB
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

      <div className="planner__pickers">
        <Picker label="Data parallel" value={dp} onChange={setDp} color={C_DP} />
        <Picker label="Tensor parallel" value={tp} onChange={setTp} color={C_TP} />
        <Picker label="Pipeline parallel" value={pp} onChange={setPp} color={C_PP} />
        <div className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Sharding <strong>{ZERO[zero].label}</strong>
            </span>
          </span>
          <div className="seg" role="group" aria-label="ZeRO stage">
            {ZERO.map((z) => (
              <button
                key={z.id}
                className={`seg__btn mono ${z.id === zero ? 'seg__btn--on' : ''}`}
                style={z.id === zero ? { borderColor: 'var(--lime)', color: '#fff', boxShadow: 'inset 0 -2px 0 var(--lime)' } : undefined}
                onClick={() => setZero(z.id)}
                aria-pressed={z.id === zero}
              >
                {z.id === 0 ? 'Off' : z.id}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="viz__legend mono">
        <span className="viz__legend-item">
          <span className="viz__swatch" style={{ background: C_DP }} /> data-parallel replica
        </span>
        <span className="viz__legend-item">
          <span className="viz__swatch" style={{ background: C_TP }} /> tensor group (one server)
        </span>
        <span className="viz__legend-item">
          <span className="viz__swatch" style={{ background: C_PP }} /> pipeline stage
        </span>
        <span className="viz__legend-axis">
          {gpus.toLocaleString()} GPU{gpus > 1 ? 's' : ''} = {dp} × {tp} × {pp}
        </span>
      </div>

      <div className="viz__scroll">
        <svg
          viewBox={`0 0 ${W} ${svgH}`}
          className="viz__svg"
          role="img"
          aria-label={`${gpus} GPUs: ${dp} data-parallel replicas, each split into ${pp} pipeline stages of ${tp} tensor-parallel GPUs. Each GPU holds ${layersPerStage} layers and 1/${tp} of each layer.`}
        >
          {Array.from({ length: shown }, (_, r) => {
            const bx = r * (blockW + gap)
            return (
              <g key={r} transform={`translate(${bx} 0)`}>
                <rect x={0} y={0} width={blockW} height={gridH} rx={4} className="planner__replica" style={{ stroke: C_DP }} />
                <text x={8} y={15} className="planner__rlabel" style={{ fill: C_DP }}>
                  REPLICA {r + 1}
                </text>
                {blockW > 250 && (
                  <text x={blockW - 8} y={15} className="planner__rlabel" textAnchor="end">
                    batch slice {r + 1}/{dp}
                  </text>
                )}
                {Array.from({ length: pp }, (_, s) => {
                  const ry = labelH + s * (rowH + rowGap)
                  const lo = s * layersPerStage + 1
                  const hi = Math.min(model.layers, (s + 1) * layersPerStage)
                  return (
                    <g key={s}>
                      {tp > 1 && (
                        <rect x={6} y={ry - 2} width={blockW - 12} height={rowH + 4} rx={3} className="planner__tpgroup" style={{ stroke: C_TP }} />
                      )}
                      {Array.from({ length: tp }, (_, t) => {
                        const cx = 8 + t * (cellW + cellGap)
                        const showText = cellW > 44 && rowH > 24
                        return (
                          <g key={t}>
                            <rect x={cx} y={ry} width={cellW} height={rowH} rx={2} fill={stageFill(s, pp)} />
                            {showText && (
                              <>
                                <text x={cx + cellW / 2} y={ry + rowH / 2 - 2} className="planner__cell" textAnchor="middle">
                                  L{lo}–{hi}
                                </text>
                                <text x={cx + cellW / 2} y={ry + rowH / 2 + 11} className="planner__cell planner__cell--dim" textAnchor="middle">
                                  {tp > 1 ? `slice ${t + 1}/${tp}` : 'full layers'}
                                </text>
                              </>
                            )}
                          </g>
                        )
                      })}
                      {!(cellW > 44 && rowH > 24) && rowH >= 16 && (
                        <text x={blockW / 2} y={ry + rowH / 2 + 4} className="planner__cell planner__cell--row" textAnchor="middle">
                          L{lo}–{hi}
                          {tp > 1 ? ` · ${tp} slices` : ''}
                        </text>
                      )}
                      {pp > 1 && s < pp - 1 && (
                        <path
                          d={`M${blockW / 2},${ry + rowH + 1} l0,${rowGap - 2} m-4,-4 l4,4 l4,-4`}
                          fill="none"
                          stroke={C_PP}
                          strokeWidth={1.6}
                        />
                      )}
                    </g>
                  )
                })}
              </g>
            )
          })}
          {dp > MAX_SHOWN && (
            <text x={W} y={svgH - 8} className="planner__more" textAnchor="end">
              + {dp - MAX_SHOWN} more identical replicas
            </text>
          )}
          {dp > 1 && (
            <text x={0} y={svgH - 8} className="planner__more" style={{ fill: C_DP }}>
              ⇄ gradients all-reduced across replicas every step
            </text>
          )}
        </svg>
      </div>

      <div className="planner__mem">
        <div className="planner__mem-head mono">
          <span>Memory on each GPU · weights + gradients + Adam state</span>
          <strong style={{ color: fits ? 'var(--lime)' : 'var(--magenta)' }}>{fmtGB(totalGB)}</strong>
        </div>
        <div className="planner__bar" role="img" aria-label={`Weights ${fmtGB(weightsGB)}, gradients ${fmtGB(gradsGB)}, optimizer ${fmtGB(optGB)}, against ${GPU_MEM} GB capacity.`}>
          <span className="planner__seg planner__seg--w" style={{ width: `${(weightsGB / scaleMax) * 100}%` }} />
          <span className="planner__seg planner__seg--g" style={{ width: `${(gradsGB / scaleMax) * 100}%` }} />
          <span className="planner__seg planner__seg--o" style={{ width: `${(optGB / scaleMax) * 100}%` }} />
          <span className="planner__cap" style={{ left: `${(GPU_MEM / scaleMax) * 100}%` }}>
            <span className="mono">80 GB</span>
          </span>
        </div>
        <div className="fit-bar__legend mono">
          <span>
            <span className="fit-bar__key" style={{ background: 'var(--cyan)' }} /> weights {fmtGB(weightsGB)}
          </span>
          <span>
            <span className="fit-bar__key" style={{ background: 'var(--violet)' }} /> gradients {fmtGB(gradsGB)}
          </span>
          <span>
            <span className="fit-bar__key" style={{ background: 'var(--amber)' }} /> optimizer {fmtGB(optGB)}
          </span>
        </div>

        <div className={`estimator__verdict ${fits ? 'estimator__verdict--up' : 'estimator__verdict--down'}`}>
          <span className="estimator__verdict-tag mono">{fits ? 'Fits' : 'Out of memory'}</span>
          <span className="estimator__verdict-note">
            {fits
              ? `Leaves ${fmtGB(GPU_MEM - totalGB)} per GPU for activations and buffers. ${ZERO[zero].note}`
              : `Needs ${fmtGB(totalGB)} per GPU before activations. Raise tensor or pipeline parallelism, or shard with ZeRO across the ${dp} replica${dp > 1 ? 's' : ''}.`}
          </span>
        </div>
      </div>

      <dl className="planner__comm">
        {commLines.map((c) => (
          <div key={c.k} className="planner__comm-row" style={{ ['--c' as string]: c.c }}>
            <dt className="mono">{c.k}</dt>
            <dd>{c.t}</dd>
          </div>
        ))}
      </dl>

      <p className="estimator__foot mono">
        16 bytes per parameter: BF16 weights and gradients plus FP32 master copy, momentum and variance. Activations are excluded and
        depend on batch, sequence length and recomputation. Data parallelism is the cheapest way to add GPUs; tensor and pipeline
        parallelism mainly exist so the model fits at all.
      </p>
    </div>
  )
}
