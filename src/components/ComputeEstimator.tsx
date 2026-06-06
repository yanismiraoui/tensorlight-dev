import { useState } from 'react'
import { SCALING } from '../data/scaling'

// log-mapped sliders so the full range stays usable
const P = { min: 1, max: 2000 } // parameters, billions
const T = { min: 0.1, max: 50 } // training tokens, trillions
const toVal = (s: number, r: { min: number; max: number }) => r.min * Math.pow(r.max / r.min, s / 1000)
const toSlider = (v: number, r: { min: number; max: number }) => (1000 * Math.log(v / r.min)) / Math.log(r.max / r.min)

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

  const N = params * 1e9
  const D = tokens * 1e12
  const flops = SCALING.flopsPerParamToken * N * D // C ≈ 6·N·D
  const gpuSeconds = flops / (SCALING.mfu * SCALING.h100Flops)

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
          <span className="estimator__big-v display">{flops.toExponential(1).replace('e+', " ×10^")}</span>
          <span className="estimator__big-k mono">training FLOPs · C ≈ 6 · N · D</span>
        </div>

        <div className="estimator__grid">
          <div className="estimator__stat">
            <span className="estimator__stat-v mono">{years(gpuSeconds)}</span>
            <span className="estimator__stat-k mono">on one H100*</span>
          </div>
          <div className="estimator__stat">
            <span className="estimator__stat-v mono">{clusterDays(gpuSeconds, 1024)}</span>
            <span className="estimator__stat-k mono">on 1,024 H100s</span>
          </div>
          <div className="estimator__stat">
            <span className="estimator__stat-v mono">{clusterDays(gpuSeconds, 16384)}</span>
            <span className="estimator__stat-k mono">on 16,384 H100s</span>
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
        * at {Math.round(SCALING.mfu * 100)}% MFU on H100 BF16 ({(SCALING.h100Flops / 1e12).toFixed(0)} TFLOPS). The
        6·N·D and ~20 tokens/parameter rules of thumb are from the Chinchilla paper; real runs vary.
      </p>
    </div>
  )
}
