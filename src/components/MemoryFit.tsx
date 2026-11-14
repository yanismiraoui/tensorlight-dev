import { useState } from 'react'
import { MODELS, PRECISIONS, FIT_GPU_IDS } from '../data/inference'
import { ACCELERATORS, VENDOR_COLOR, type Accelerator } from '../data/accelerators'

// KV caches are kept at BF16 or FP8 in practice, whatever the weights are
const KV_PRECISIONS = PRECISIONS.filter((p) => p.bytes >= 1)

const FIT_GPUS = FIT_GPU_IDS.map((id) => ACCELERATORS.find((a) => a.id === id)).filter(Boolean) as Accelerator[]

const CTX_MIN = 512 // context tokens; the max is the model's own context window
// Fraction of each GPU's memory the model can use; the rest goes to activations,
// the runtime and fragmentation.
const USABLE = 0.9
const B = { min: 1, max: 256 } // concurrent sequences
const toVal = (s: number, r: { min: number; max: number }) => Math.round(r.min * Math.pow(r.max / r.min, s / 1000))
const toSlider = (v: number, r: { min: number; max: number }) => (1000 * Math.log(v / r.min)) / Math.log(r.max / r.min)

const fmtGB = (gb: number) => (gb < 1 ? `${Math.round(gb * 1000)} MB` : gb < 100 ? `${gb.toFixed(1)} GB` : `${Math.round(gb)} GB`)
const fmtCtx = (t: number) => (t >= 1e6 ? `${(t / 1e6).toFixed(1)}M` : t >= 1000 ? `${Math.round(t / 1000)}k` : `${t}`)

export default function MemoryFit() {
  const [modelId, setModelId] = useState('llama70b')
  const [precId, setPrecId] = useState('fp16')
  // the KV cache has its own precision: 4-bit weights usually still keep a BF16 or FP8 cache
  const [kvPrecId, setKvPrecId] = useState('fp16')
  const [ctxPick, setCtx] = useState(8192)
  const [batch, setBatch] = useState(8)
  const [gpuId, setGpuId] = useState('h100')

  const model = MODELS.find((m) => m.id === modelId) ?? MODELS[1]
  const prec = PRECISIONS.find((p) => p.id === precId) ?? PRECISIONS[0]
  const kvPrec = KV_PRECISIONS.find((p) => p.id === kvPrecId) ?? KV_PRECISIONS[0]
  const gpu = FIT_GPUS.find((g) => g.id === gpuId) ?? FIT_GPUS[1]
  const C = { min: Math.min(CTX_MIN, model.maxContext), max: model.maxContext }
  const ctx = Math.min(ctxPick, model.maxContext)

  const weightsGB = (model.params * 1e9 * prec.bytes) / 1e9
  const kvPerTokenBytes = 2 * model.layers * model.kvHeads * model.headDim * kvPrec.bytes
  const kvGB = (kvPerTokenBytes * ctx * batch) / 1e9
  const totalGB = weightsGB + kvGB
  // memory alone needs this many GPUs...
  const gpusRaw = Math.max(1, Math.ceil(totalGB / (gpu.memory * USABLE)))
  // ...but real groups come in powers of two up to one 8-GPU server, then whole servers
  const gpusNeeded = gpusRaw <= 8 ? 2 ** Math.ceil(Math.log2(gpusRaw)) : Math.ceil(gpusRaw / 8) * 8
  const capacityGB = gpusNeeded * gpu.memory
  const kvHeavy = kvGB > weightsGB

  const wPct = (weightsGB / capacityGB) * 100
  const kvPct = (kvGB / capacityGB) * 100
  const accent = VENDOR_COLOR[gpu.vendor]

  return (
    <div className="estimator panel ticks">
      <div className="estimator__field estimator__field--gpu">
        <span className="estimator__field-head mono">Model</span>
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

      <div className="estimator__field estimator__field--gpu">
        <span className="estimator__field-head mono">Weights</span>
        <div className="estimator__gpus">
          {PRECISIONS.map((p) => (
            <button
              key={p.id}
              className={`estimator__gpu mono ${p.id === precId ? 'estimator__gpu--active' : ''}`}
              onClick={() => setPrecId(p.id)}
              aria-pressed={p.id === precId}
            >
              {p.label} · {p.bytes} B
            </button>
          ))}
        </div>
      </div>

      <div className="estimator__field estimator__field--gpu">
        <span className="estimator__field-head mono">KV cache</span>
        <div className="estimator__gpus">
          {KV_PRECISIONS.map((p) => (
            <button
              key={p.id}
              className={`estimator__gpu mono ${p.id === kvPrecId ? 'estimator__gpu--active' : ''}`}
              onClick={() => setKvPrecId(p.id)}
              aria-pressed={p.id === kvPrecId}
            >
              {p.label} · {p.bytes} B
            </button>
          ))}
        </div>
      </div>

      <div className="estimator__controls">
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            Context length <strong>{fmtCtx(ctx)} tok</strong>
            <span className="viz__head-meta">model max {fmtCtx(model.maxContext)}</span>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={C.max > C.min ? toSlider(ctx, C) : 1000}
            disabled={C.max <= C.min}
            onChange={(e) => setCtx(Math.min(model.maxContext, toVal(+e.target.value, C)))}
            aria-label="Context length"
          />
        </label>
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            Concurrent sequences <strong>{batch}</strong>
          </span>
          <input type="range" min={0} max={1000} step={1} value={toSlider(batch, B)} onChange={(e) => setBatch(toVal(+e.target.value, B))} aria-label="Concurrent sequences" />
        </label>
      </div>

      <div className="estimator__field estimator__field--gpu">
        <span className="estimator__field-head mono">
          Serve on <strong style={{ color: accent }}>{gpu.name}</strong> · {gpu.memory} GB each
        </span>
        <div className="estimator__gpus">
          {FIT_GPUS.map((g) => {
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

      <div className="estimator__readout">
        <div className="estimator__big">
          <span className="estimator__big-v display">{fmtGB(totalGB)}</span>
          <span className="estimator__big-k mono">total GPU memory · weights + KV cache</span>
        </div>

        <div className="fit-bar">
          <div className="fit-bar__track">
            <div className="fit-bar__seg fit-bar__seg--w" style={{ width: `${wPct}%` }} title={`Weights ${fmtGB(weightsGB)}`} />
            <div className="fit-bar__seg fit-bar__seg--kv" style={{ width: `${kvPct}%` }} title={`KV cache ${fmtGB(kvGB)}`} />
            {Array.from({ length: gpusNeeded - 1 }, (_, i) => (
              <span key={i} className="fit-bar__divider" style={{ left: `${((i + 1) / gpusNeeded) * 100}%` }} />
            ))}
          </div>
          <div className="fit-bar__legend mono">
            <span><span className="fit-bar__key fit-bar__key--w" /> weights {fmtGB(weightsGB)}</span>
            <span><span className="fit-bar__key fit-bar__key--kv" /> KV cache {fmtGB(kvGB)}</span>
            <span className="fit-bar__cap">capacity {capacityGB} GB</span>
          </div>
        </div>

        <div className={`estimator__verdict ${gpusNeeded > 1 ? '' : 'estimator__verdict--up'}`}>
          <span className="estimator__verdict-tag mono">
            {gpusNeeded} × {gpu.name}
          </span>
          <span className="estimator__verdict-note">
            {gpusNeeded === 1
              ? 'Fits on a single GPU.'
              : `The memory alone needs ${gpusRaw} GPU${gpusRaw > 1 ? 's' : ''}; ${
                  gpusNeeded === gpusRaw ? 'that’s' : `rounded up to ${gpusNeeded}, since`
                } groups come in powers of two up to one 8-GPU server, then whole servers.`}{' '}
            {kvHeavy
              ? `Here the KV cache is ${Math.round(kvGB / weightsGB)}× the weights: ${batch} conversation${batch > 1 ? 's' : ''} of ${fmtCtx(ctx)} tokens is what fills the GPUs, not the model.`
              : model.note}
          </span>
        </div>
      </div>

      <p className="estimator__foot mono">
        Weights = params × {prec.bytes} B. KV cache = 2 · layers · kv-heads · head-dim · {kvPrec.bytes} B · context · sequences
        ({model.attn}: {model.layers}L · {model.kvHeads} KV-heads · {model.headDim} dim){model.active ? ` · ${model.active}B active of ${model.params}B` : ''}. GPU
        count assumes {USABLE * 100}% of each GPU’s memory is usable; the rest covers activations and runtime overhead.
      </p>
    </div>
  )
}
