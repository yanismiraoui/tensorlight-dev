import { useState } from 'react'
import { LLMS, type LlmSpec } from '../data/llms'
import { DEVICES } from '../data/hardware'
import { WEIGHT_PRECS, ETA_BW, estimate, kvBytesPerUser, weightBytes } from '../lib/llmfit'
import { Figure, Derivation, Step } from './Figure'

// One real model per architecture family, all at FP8 weights and an FP8 KV
// cache, so the only thing that differs between rows is the design.
const ROWS: { id: string; kind: string; attn: string }[] = [
  { id: 'seed-oss-36b', kind: 'Dense', attn: 'full attention (GQA)' },
  { id: 'gemma-4-31b', kind: 'Dense', attn: 'mostly sliding window' },
  { id: 'qwen3-8-27b', kind: 'Dense', attn: 'mostly linear attention' },
  { id: 'gpt-oss-120b', kind: 'MoE', attn: 'half sliding window' },
  { id: 'qwen3-5-122b-a10b', kind: 'MoE', attn: 'mostly linear attention' },
  { id: 'deepseek-v3-2', kind: 'MoE', attn: 'latent attention (MLA)' },
  { id: 'deepseek-v4-flash', kind: 'MoE', attn: 'compressed attention' },
]
const MODELS = ROWS.map((r) => ({ ...r, m: LLMS.find((m) => m.id === r.id) })).filter((r): r is typeof r & { m: LlmSpec } => !!r.m)

const DEVICE_IDS = ['h100', 'b200', 'mi355x', 'rtx-5090', 'dgx-spark', 'mac-studio-m5-ultra']
const CHIPS = DEVICE_IDS.map((id) => DEVICES.find((d) => d.id === id)).filter((d): d is (typeof DEVICES)[number] => !!d)
const CTXS = [4096, 32768, 131072]
const FP8 = WEIGHT_PRECS.find((p) => p.id === 'fp8')!

const gb = (b: number) => (b >= 1e11 ? `${Math.round(b / 1e9)} GB` : b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : `${Math.round(b / 1e6)} MB`)
const ctxLabel = (c: number) => `${Math.round(c / 1024)}K`
const fmtB = (b: number) => (b >= 1000 ? `${(b / 1000).toFixed(1)}T` : `${b}B`)

/**
 * Same precision, same chip, same conversation length: how far the bill moves
 * on architecture alone. Bars are bytes read per generated token, to scale.
 */
export default function ArchBill() {
  const [chipId, setChipId] = useState('h100')
  const [ctx, setCtx] = useState(32768)
  const chip = CHIPS.find((c) => c.id === chipId) ?? CHIPS[0]

  const rows = MODELS.map((r) => {
    const ctxUsed = Math.min(ctx, r.m.maxContext)
    // one user, one token: the active weights (a lone token routes to one set of experts) plus its own cache
    const wRead = weightBytes(r.m, FP8) * (r.m.totalB / (r.m.storedB ?? r.m.totalB)) * Math.min(1, r.m.activeB / r.m.totalB)
    const kvRead = kvBytesPerUser(r.m, ctxUsed, 1)
    const e = estimate(chip, { m: r.m, p: FP8, kvBytes: 1, ctx: ctxUsed, users: 1 })
    return { ...r, ctxUsed, wRead, kvRead, hold: weightBytes(r.m, FP8) + kvRead, e }
  })
  const max = Math.max(...rows.map((r) => r.wRead + r.kvRead))
  const ex = rows.find((r) => r.id === 'gpt-oss-120b') ?? rows[0]
  const exBytes = ex.wRead + ex.kvRead
  // the chips that pool bandwidth over a fast link, as the estimate counts them
  const exD = ex.e.fits ? ex.e.d : 1
  const exRaw = (exD * chip.bwTBs * 1e12 * ETA_BW) / exBytes

  return (
    <Figure
      n="7.2"
      caption="Seven real models at the same precision (FP8 weights and cache), on the chip and conversation length you pick. Each bar is what one user’s token reads from memory, to scale: active weights in cyan, that user’s KV cache in magenta. Short bars stream fast; the right-hand column says what it takes to hold the whole model."
    >
      <div className="archbill panel ticks">
        <div className="archbill__controls">
          <div className="estimator__field">
            <span className="estimator__field-head mono">Chip</span>
            <div className="estimator__gpus">
              {CHIPS.map((c) => (
                <button
                  key={c.id}
                  className={`estimator__gpu mono ${c.id === chip.id ? 'estimator__gpu--active' : ''}`}
                  onClick={() => setChipId(c.id)}
                  aria-pressed={c.id === chip.id}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className="estimator__field">
            <span className="estimator__field-head mono">Conversation length</span>
            <div className="estimator__gpus">
              {CTXS.map((c) => (
                <button
                  key={c}
                  className={`estimator__gpu mono ${c === ctx ? 'estimator__gpu--active' : ''}`}
                  onClick={() => setCtx(c)}
                  aria-pressed={c === ctx}
                >
                  {ctxLabel(c)} tokens
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="archbill__head mono" aria-hidden>
          <span>Model</span>
          <span>Read per token, one user</span>
          <span>On {chip.name}</span>
        </div>
        <ol className="archbill__rows">
          {rows.map((r) => (
            <li key={r.id} className="archbill__row">
              <div className="archbill__name">
                <strong>{r.m.name}</strong>
                <span className="archbill__tags mono">
                  {r.kind === 'MoE' ? `MoE · ${fmtB(r.m.activeB)} of ${fmtB(r.m.totalB)} active` : `Dense · ${fmtB(r.m.totalB)}`} · {r.attn}
                </span>
              </div>
              <div className="archbill__bar" role="img" aria-label={`${gb(r.wRead)} of weights and ${gb(r.kvRead)} of KV cache per token`}>
                <span className="archbill__w" style={{ width: `${(r.wRead / max) * 100}%` }} />
                <span className="archbill__kv" style={{ width: `${(r.kvRead / max) * 100}%` }} />
                <span className="archbill__val mono">
                  {gb(r.wRead)} + {gb(r.kvRead)}
                  {r.ctxUsed < ctx && ` (max ${ctxLabel(r.ctxUsed)})`}
                </span>
              </div>
              <div className="archbill__out">
                {r.e.fits ? (
                  <>
                    <strong className="mono">{Math.round(r.e.perUser)} tok/s</strong>
                    <span className="archbill__n mono">
                      {r.e.n} × {chip.name} to hold {gb(r.hold)}
                    </span>
                  </>
                ) : (
                  <>
                    <strong className="mono archbill__no">won’t fit</strong>
                    <span className="archbill__n mono">needs {gb(r.hold)}</span>
                  </>
                )}
              </div>
            </li>
          ))}
        </ol>
        <p className="archbill__key mono">
          <span className="archbill__sw archbill__sw--w" /> active weights <span className="archbill__sw archbill__sw--kv" /> that user’s KV cache ·
          speeds are first-order estimates for one user, as in the calculator above
        </p>
      </div>
      <Derivation title="Show the arithmetic for gpt-oss-120b">
        <Step eq={`weights read = ${ex.m.activeB}B active params × 1 byte = ${gb(ex.wRead)}`}>
          A mixture-of-experts token only passes through the experts its router picks, so it reads {fmtB(ex.m.activeB)} of {fmtB(ex.m.totalB)}.
        </Step>
        <Step eq={`KV read = ${ex.m.kvPerToken.toLocaleString('en-US')} values × ${ctxLabel(ex.ctxUsed)} tokens + ${ex.m.kvWindowed.toLocaleString('en-US')} × ${Math.min(ex.ctxUsed, ex.m.window)} (window) = ${gb(ex.kvRead)}`}>
          Half its layers only look back 128 tokens, so their cache stops growing.
        </Step>
        <Step
          eq={
            ex.e.fits
              ? `tokens/s ≈ ${exD > 1 ? `${exD} × ` : ''}${chip.bwTBs} TB/s × ${Math.round(ETA_BW * 100)}% ÷ ${gb(exBytes)} ≈ ${Math.round(exRaw)}, about ${Math.round(ex.e.perUser)} after the fixed cost of each of its ${ex.m.layers} layers`
              : `it needs ${gb(ex.hold)}, more than ${CHIPS.find((c) => c.id === chip.id)?.name ?? chip.name} groups can hold here`
          }
        >
          {exD > 1
            ? `${exD} chips split the model and read their shares at the same time, so their bandwidth adds up.`
            : 'The rest of each step is kernel launches and synchronisation, which a bigger model hides better.'}
        </Step>
      </Derivation>
    </Figure>
  )
}
