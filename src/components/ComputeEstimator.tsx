import { useState } from 'react'
import { SCALING } from '../data/scaling'
import { ACCELERATORS, VENDOR_COLOR, type Accelerator } from '../data/accelerators'

// log-mapped sliders so the full range stays usable
const P = { min: 1, max: 2000 } // parameters, billions
const T = { min: 0.1, max: 50 } // training tokens, trillions
const toVal = (s: number, r: { min: number; max: number }) => r.min * Math.pow(r.max / r.min, s / 1000)
const toSlider = (v: number, r: { min: number; max: number }) => (1000 * Math.log(v / r.min)) / Math.log(r.max / r.min)

// accelerators you might actually train on, in roughly chronological order
const TRAIN_IDS = ['v100', 'a100', 'h100', 'h200', 'b200', 'b300', 'mi300x', 'mi355x', 'mi400', 'tpu-v5p', 'gaudi3', 'trainium2']
const TRAIN_GPUS = TRAIN_IDS.map((id) => ACCELERATORS.find((a) => a.id === id)).filter(Boolean) as Accelerator[]

const fmtParams = (b: number) => (b >= 1000 ? `${(b / 1000).toFixed(2)} T` : `${b.toFixed(b < 10 ? 1 : 0)} B`)
const fmtTokens = (t: number) => (t >= 1 ? `${t.toFixed(t < 10 ? 1 : 0)} T` : `${Math.round(t * 1000)} B`)

function years(s: number) {
  const y = s / (3600 * 24 * 365)
  if (y >= 1) return `${y >= 100 ? Math.round(y) : y.toFixed(1)} yr`
  return `${Math.round(y * 365)} d`
}
function clusterDays(gpuSeconds: number, k: number) {
  const d = gpuSeconds / k / 86400
  if (d < 1) return `${(d * 24).toFixed(1)} h`
  if (d < 100) return `${d.toFixed(1)} d`
  return `${Math.round(d)} d`
}

export default function ComputeEstimator() {
  const [params, setParams] = useState(70) // B  (Chinchilla / Llama-70B scale)
  const [tokens, setTokens] = useState(1.4) // T
  const [gpuId, setGpuId] = useState('h100')

  const gpu = TRAIN_GPUS.find((g) => g.id === gpuId) ?? TRAIN_GPUS[2]
  const gpuFlops = gpu.compute * 1e12 // dense FP16/BF16
  const accent = VENDOR_COLOR[gpu.vendor]

  const N = params * 1e9
  const D = tokens * 1e12
  const flops = SCALING.flopsPerParamToken * N * D // C ≈ 6·N·D
  const gpuSeconds = flops / (SCALING.mfu * gpuFlops)

  const optimalTokens = (SCALING.tokensPerParam * params) / 1000 // T, the 20:1 rule
  const ratio = tokens / optimalTokens
  const verdict =
    ratio < 0.6
      ? { label: 'Undertrained', note: 'more tokens would buy more capability for this size', cls: 'down' }
      : ratio > 1.8
        ? { label: 'Data-heavy', note: 'past compute-optimal — but cheaper to serve at inference', cls: 'up' }
        : { label: 'Compute-optimal', note: 'near the Chinchilla ~20 tokens/parameter sweet spot', cls: 'up' }

  return (
    <div className="estimator panel ticks">
      <div className="estimator__field estimator__field--gpu">
        <span className="estimator__field-head mono">
          Train on <strong style={{ color: accent }}>{gpu.name}</strong> · {gpu.compute >= 1000 ? `${(gpu.compute / 1000).toFixed(1)} PF` : `${gpu.compute} TF`} dense
        </span>
        <div className="estimator__gpus">
          {TRAIN_GPUS.map((g) => {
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
              </button>
            )
          })}
        </div>
      </div>

      <div className="estimator__controls">
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            Parameters <strong>{fmtParams(params)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={toSlider(params, P)}
            onChange={(e) => setParams(toVal(+e.target.value, P))}
            aria-label="Model parameters"
          />
        </label>
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            Training tokens <strong>{fmtTokens(tokens)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={toSlider(tokens, T)}
            onChange={(e) => setTokens(toVal(+e.target.value, T))}
            aria-label="Training tokens"
          />
        </label>
      </div>

      <div className="estimator__readout">
        <div className="estimator__big">
          <span className="estimator__big-v display">{flops.toExponential(1).replace('e+', ' ×10^')}</span>
          <span className="estimator__big-k mono">training FLOPs · C ≈ 6 · N · D</span>
        </div>

        <div className="estimator__grid">
          <div className="estimator__stat">
            <span className="estimator__stat-v mono">{years(gpuSeconds)}</span>
            <span className="estimator__stat-k mono">on one {gpu.name}*</span>
          </div>
          <div className="estimator__stat">
            <span className="estimator__stat-v mono">{clusterDays(gpuSeconds, 1024)}</span>
            <span className="estimator__stat-k mono">on 1,024 {gpu.name}s</span>
          </div>
          <div className="estimator__stat">
            <span className="estimator__stat-v mono">{clusterDays(gpuSeconds, 16384)}</span>
            <span className="estimator__stat-k mono">on 16,384 {gpu.name}s</span>
          </div>
        </div>

        <div className={`estimator__verdict estimator__verdict--${verdict.cls}`}>
          <span className="estimator__verdict-tag mono">{verdict.label}</span>
          <span className="estimator__verdict-note">
            Compute-optimal ≈ <strong>{fmtTokens(optimalTokens)}</strong> tokens — {verdict.note}.
          </span>
        </div>
      </div>

      <p className="estimator__foot mono">
        * at {Math.round(SCALING.mfu * 100)}% MFU on {gpu.name} ({gpu.compute >= 1000 ? `${(gpu.compute / 1000).toFixed(1)} PFLOPS` : `${gpu.compute} TFLOPS`} dense FP16/BF16). The
        6·N·D is the standard rule of thumb (Kaplan et al., 2020) and ~20 tokens/parameter is Chinchilla’s (2022); real runs vary.
      </p>
    </div>
  )
}
