import { useMemo, useState } from 'react'
import { LLMS, type LlmSpec } from '../data/llms'
import { DEVICES, SEGMENT_COLOR, type Device } from '../data/hardware'
import { estimate, kvBytesPerUser, WEIGHT_PRECS, KV_PRECS, ETA_BW, ETA_C, type Estimate } from '../lib/llmfit'
import { logScale, logSlider, logTicks, fmtCompact, clamp, placeLabels } from '../lib/viz'
import '../styles/models.css'

// Pick a model, a precision, a context and a number of users; every device in
// the hardware list gets a fit verdict, a speed and a cost. The arithmetic
// lives in lib/llmfit.ts; this file is the controls, the chart and the table.

const SIZE_GROUPS: { label: string; test: (m: LlmSpec) => boolean }[] = [
  { label: 'Frontier · over 500B parameters', test: (m) => m.totalB > 500 },
  { label: 'Large · 100B to 500B', test: (m) => m.totalB > 100 && m.totalB <= 500 },
  { label: 'Mid · 20B to 100B', test: (m) => m.totalB > 20 && m.totalB <= 100 },
  { label: 'Small · under 20B', test: (m) => m.totalB <= 20 },
]

const fmtB = (b: number) => (b >= 1000 ? `${(b / 1000).toFixed(b % 1000 ? 1 : 0)}T` : `${b}B`)
const fmtGB = (gb: number) =>
  gb >= 1000 ? `${(gb / 1000).toFixed(gb >= 10000 ? 0 : 1)} TB` : gb >= 10 ? `${Math.round(gb)} GB` : gb >= 1 ? `${gb.toFixed(1)} GB` : `${Math.round(gb * 1000)} MB`
const fmtUSD = (v: number) => (v >= 1e6 ? `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `$${Math.round(v / 1e3)}k` : `$${Math.round(v)}`)
const fmtTok = (v: number) => (v >= 100 ? Math.round(v).toLocaleString() : v >= 10 ? v.toFixed(0) : v.toFixed(1))
const fmtPerM = (v: number) => (v < 0.1 ? `$${v.toFixed(3)}` : v < 10 ? `$${v.toFixed(2)}` : `$${Math.round(v)}`)

type Segment = 'all' | 'datacenter' | 'personal'
type SortKey = 'speed' | 'throughput' | 'cost' | 'perM'

interface Row {
  dev: Device
  e: Estimate
}

const W = 760
const H = 360
const PAD = { top: 20, right: 24, bottom: 52, left: 64 }

export default function ModelFit({ modelId, setModelId }: { modelId: string; setModelId: (id: string) => void }) {
  const [precId, setPrecId] = useState('native')
  const [kvId, setKvId] = useState('fp8')
  const [ctxPick, setCtx] = useState(32768)
  const [users, setUsers] = useState(1)
  const [segment, setSegment] = useState<Segment>('all')
  const [sort, setSort] = useState<SortKey>('speed')
  const [hover, setHover] = useState<string | null>(null)

  const m = LLMS.find((x) => x.id === modelId) ?? LLMS[0]
  const p = WEIGHT_PRECS.find((x) => x.id === precId) ?? WEIGHT_PRECS[0]
  const kv = KV_PRECS.find((x) => x.id === kvId) ?? KV_PRECS[1]
  const ctx = Math.min(ctxPick, m.maxContext)
  const ctxMin = Math.min(1024, m.maxContext)

  const rows: Row[] = useMemo(
    () =>
      DEVICES.filter((d) => segment === 'all' || d.segment === segment).map((dev) => ({
        dev,
        e: estimate(dev, { m, p, kvBytes: kv.bytes, ctx, users }),
      })),
    [m, p, kv, ctx, users, segment],
  )

  const value = (r: Row) =>
    sort === 'speed' ? -r.e.perUser : sort === 'throughput' ? -r.e.throughput : sort === 'cost' ? (r.e.costUSD ?? Infinity) : (r.e.usdPerM ?? Infinity)
  const fits = rows.filter((r) => r.e.fits).sort((a, b) => value(a) - value(b))
  const nofit = rows.filter((r) => !r.e.fits)

  const kvPerUserGB = kvBytesPerUser(m, ctx, kv.bytes) / 1e9
  const weightsGB = (rows[0]?.e.weightsGB ?? 0)
  const upcast = p.bits != null && p.bits > (m.ckptGB * 8) / m.totalB + 0.5

  // chart: priced setups that fit, cost vs per-user speed
  const pts = fits.filter((r) => r.e.costUSD != null)
  const xLo = pts.length ? Math.min(...pts.map((r) => r.e.costUSD!)) / 1.6 : 1e3
  const xHi = pts.length ? Math.max(...pts.map((r) => r.e.costUSD!)) * 1.6 : 1e6
  const yLo = pts.length ? Math.min(...pts.map((r) => r.e.perUser)) / 1.6 : 1
  const yHi = pts.length ? Math.max(...pts.map((r) => r.e.perUser)) * 1.6 : 1000
  const x = logScale(xLo, xHi, PAD.left, W - PAD.right)
  const y = logScale(yLo, yHi, H - PAD.bottom, PAD.top)
  // cheapest-for-its-speed frontier: no other setup is both cheaper and faster
  const frontier = pts
    .filter((a) => !pts.some((b) => b !== a && b.e.costUSD! <= a.e.costUSD! && b.e.perUser >= a.e.perUser && (b.e.costUSD! < a.e.costUSD! || b.e.perUser > a.e.perUser)))
    .sort((a, b) => a.e.costUSD! - b.e.costUSD!)
  const hovered = pts.find((r) => r.dev.id === hover)
  const label = (r: Row) => `${r.e.n > 1 ? `${r.e.n}× ` : ''}${r.dev.name}`
  const spots = placeLabels(
    frontier.map((r) => ({ x: x(r.e.costUSD!), y: y(r.e.perUser), text: label(r) })),
    { x0: PAD.left, y0: PAD.top, x1: W - PAD.right, y1: H - PAD.bottom },
    6.4,
    12,
    pts.map((r) => ({ x: x(r.e.costUSD!), y: y(r.e.perUser) })),
  )

  const fastest = [...fits].sort((a, b) => b.e.perUser - a.e.perUser)[0]
  const cheapest = [...fits].filter((r) => r.e.costUSD != null).sort((a, b) => a.e.costUSD! - b.e.costUSD!)[0]

  return (
    <div className="viz panel ticks fit" id="fit">
      {/* ---- model ---- */}
      <div className="fit__model">
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">Model</span>
            <span className="viz__head-meta">{LLMS.length} open-weights models · list from benchleader.com</span>
          </span>
          <select className="fit__select mono" value={modelId} onChange={(e) => setModelId(e.target.value)} aria-label="Model">
            {SIZE_GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {LLMS.filter(g.test).map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} · {fmtB(x.totalB)}
                    {x.activeB < x.totalB ? ` (${fmtB(x.activeB)} active)` : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <dl className="fit__facts">
          <div>
            <dt className="mono">Parameters</dt>
            <dd>
              {fmtB(m.totalB)} {m.activeB < m.totalB ? <span className="fit__dim">· {fmtB(m.activeB)} active per token</span> : <span className="fit__dim">· dense</span>}
            </dd>
          </div>
          <div>
            <dt className="mono">Released as</dt>
            <dd>
              {m.native} <span className="fit__dim">· {fmtGB(m.ckptGB)} checkpoint</span>
            </dd>
          </div>
          <div>
            <dt className="mono">Context window</dt>
            <dd>{fmtCompact(m.maxContext)} tokens</dd>
          </div>
          <div>
            <dt className="mono">Attention</dt>
            <dd>
              {m.attention}
              {!m.kvExact && <span className="fit__dim"> · cache size estimated</span>}
            </dd>
          </div>
          <div>
            <dt className="mono">KV cache</dt>
            <dd>
              {fmtGB((kvBytesPerUser(m, 1000, kv.bytes) * 1) / 1e9)} per 1k tokens{' '}
              <span className="fit__dim">at {kv.label}</span>
            </dd>
          </div>
          <div>
            <dt className="mono">Quality index</dt>
            <dd>
              {m.index != null ? m.index.toFixed(1) : '—'}{' '}
              <a className="fit__link" href={`https://www.benchleader.com/models/${m.id}`} target="_blank" rel="noopener noreferrer">
                benchleader ↗
              </a>{' '}
              <a className="fit__link" href={`https://huggingface.co/${m.repo}`} target="_blank" rel="noopener noreferrer">
                weights ↗
              </a>
            </dd>
          </div>
        </dl>
      </div>

      {/* ---- knobs ---- */}
      <div className="fit__knobs">
        <div className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Weights <strong>{p.label}</strong>
            </span>
            <span className="viz__head-meta">{fmtGB(weightsGB)}</span>
          </span>
          <div className="seg" role="group" aria-label="Weight precision">
            {WEIGHT_PRECS.map((x) => (
              <button
                key={x.id}
                className={`seg__btn mono ${x.id === precId ? 'seg__btn--on' : ''}`}
                aria-pressed={x.id === precId}
                onClick={() => setPrecId(x.id)}
                title={x.note}
              >
                {x.label}
              </button>
            ))}
          </div>
          <span className="fit__hint">
            {upcast ? `Larger than the ${m.native} release: this only makes sense if you need ${p.label} kernels. ` : ''}
            {p.note}
          </span>
        </div>
        <div className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              KV cache <strong>{kv.label}</strong>
            </span>
          </span>
          <div className="seg" role="group" aria-label="KV cache precision">
            {KV_PRECS.map((x) => (
              <button key={x.id} className={`seg__btn mono ${x.id === kvId ? 'seg__btn--on' : ''}`} aria-pressed={x.id === kvId} onClick={() => setKvId(x.id)}>
                {x.label}
              </button>
            ))}
          </div>
        </div>
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Context per user <strong>{fmtCompact(ctx)}</strong>
            </span>
            <span className="viz__head-meta">
              model max {fmtCompact(m.maxContext)} · {fmtGB(kvPerUserGB)} of KV each
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            value={logSlider.toPos(ctx, ctxMin, m.maxContext)}
            onChange={(e) => setCtx(clamp(Math.round(logSlider.toVal(+e.target.value, ctxMin, m.maxContext) / 512) * 512, ctxMin, m.maxContext))}
            aria-label="Context per user"
          />
        </label>
        <label className="estimator__field">
          <span className="estimator__field-head mono">
            <span className="viz__head-label">
              Concurrent users <strong style={{ color: 'var(--magenta)' }}>{users}</strong>
            </span>
            <span className="viz__head-meta">{users === 1 ? 'just you' : 'served together in one batch'}</span>
          </span>
          <input
            type="range"
            min={0}
            max={1000}
            value={logSlider.toPos(users, 1, 1024)}
            onChange={(e) => setUsers(clamp(Math.round(logSlider.toVal(+e.target.value, 1, 1024)), 1, 1024))}
            aria-label="Concurrent users"
          />
        </label>
      </div>

      {/* ---- summary ---- */}
      <div className="fit__summary">
        {fits.length ? (
          <>
            <div className="viz__stat" style={{ ['--c' as string]: 'var(--cyan)' }}>
              <span className="viz__stat-k mono">Fastest for each user</span>
              <span className="viz__stat-v">{fmtTok(fastest.e.perUser)} tok/s</span>
              <span className="viz__stat-note">
                {fastest.e.n} × {fastest.dev.name}
              </span>
            </div>
            {cheapest && (
              <div className="viz__stat" style={{ ['--c' as string]: 'var(--lime)' }}>
                <span className="viz__stat-k mono">Cheapest hardware that runs it</span>
                <span className="viz__stat-v">{fmtUSD(cheapest.e.costUSD!)}</span>
                <span className="viz__stat-note">
                  {cheapest.e.n} × {cheapest.dev.name} · {fmtTok(cheapest.e.perUser)} tok/s each
                </span>
              </div>
            )}
            <div className="viz__stat" style={{ ['--c' as string]: 'var(--magenta)' }}>
              <span className="viz__stat-k mono">Memory to hold it</span>
              <span className="viz__stat-v">{fmtGB(weightsGB + users * kvPerUserGB)}</span>
              <span className="viz__stat-note">
                {fmtGB(weightsGB)} weights + {fmtGB(users * kvPerUserGB)} KV for {users} user{users > 1 ? 's' : ''}
              </span>
            </div>
          </>
        ) : (
          <div className="estimator__verdict estimator__verdict--down">
            <span className="estimator__verdict-tag mono">Nothing here runs it</span>
            <span className="estimator__verdict-note">
              {fmtGB(weightsGB + users * kvPerUserGB)} is more than any group we model can hold. Try fewer bits, a shorter context or fewer users.
            </span>
          </div>
        )}
      </div>

      {/* ---- filter + sort ---- */}
      <div className="fit__bar">
        <div className="seg" role="group" aria-label="Hardware type">
          {(
            [
              ['all', 'All hardware'],
              ['datacenter', 'Datacenter'],
              ['personal', 'Desk-side'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} className={`seg__btn mono ${segment === id ? 'seg__btn--on' : ''}`} aria-pressed={segment === id} onClick={() => setSegment(id)}>
              {label}
            </button>
          ))}
        </div>
        <label className="fit__sort mono">
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} aria-label="Sort hardware by">
            <option value="speed">speed per user</option>
            <option value="throughput">total throughput</option>
            <option value="cost">hardware cost</option>
            <option value="perM">cost per million tokens</option>
          </select>
        </label>
      </div>

      {/* ---- chart ---- */}
      {pts.length > 1 && (
        <>
          <div className="viz__legend mono">
            <span className="viz__legend-item">
              <span className="viz__dot" style={{ background: SEGMENT_COLOR.datacenter }} /> datacenter
            </span>
            <span className="viz__legend-item">
              <span className="viz__dot" style={{ background: SEGMENT_COLOR.personal }} /> desk-side
            </span>
            <span className="viz__legend-item">
              <span className="viz__swatch" style={{ background: 'var(--ink-dim)' }} /> best speed for the money
            </span>
            <span className="viz__legend-axis">priced hardware that fits · both axes log</span>
          </div>
          <div className="viz__scroll">
            <svg viewBox={`0 0 ${W} ${H}`} className="viz__svg" role="img" aria-label={`Hardware cost against speed per user for ${m.name}.`}>
              {logTicks(yLo, yHi).map((t) => (
                <g key={`y${t}`}>
                  <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="viz__grid" />
                  <text x={PAD.left - 10} y={y(t) + 4} className="viz__tick" textAnchor="end">
                    {fmtCompact(t)}
                  </text>
                </g>
              ))}
              {logTicks(xLo, xHi).map((t) => (
                <g key={`x${t}`}>
                  <line x1={x(t)} x2={x(t)} y1={PAD.top} y2={H - PAD.bottom} className="viz__grid" />
                  <text x={x(t)} y={H - PAD.bottom + 18} className="viz__tick" textAnchor="middle">
                    {fmtUSD(t)}
                  </text>
                </g>
              ))}
              <text x={(PAD.left + W - PAD.right) / 2} y={H - 10} className="viz__axistitle" textAnchor="middle">
                HARDWARE COST · purchase price of the whole setup →
              </text>
              <text transform={`translate(16 ${(PAD.top + H - PAD.bottom) / 2}) rotate(-90)`} className="viz__axistitle" textAnchor="middle">
                TOK / S PER USER
              </text>
              {frontier.length > 1 && (
                <path
                  d={frontier.map((r, i) => `${i ? 'L' : 'M'}${x(r.e.costUSD!).toFixed(1)},${y(r.e.perUser).toFixed(1)}`).join(' ')}
                  className="fit__frontier"
                />
              )}
              {pts.map((r) => {
                const onF = frontier.includes(r)
                return (
                  <g
                    key={r.dev.id}
                    onMouseEnter={() => setHover(r.dev.id)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(r.dev.id)}
                    onBlur={() => setHover(null)}
                    tabIndex={0}
                    className="fit__pt"
                  >
                    <circle cx={x(r.e.costUSD!)} cy={y(r.e.perUser)} r={14} fill="transparent" />
                    <circle cx={x(r.e.costUSD!)} cy={y(r.e.perUser)} r={onF ? 6 : 4.5} fill={SEGMENT_COLOR[r.dev.segment]} stroke="var(--bg)" strokeWidth={2} opacity={onF ? 1 : 0.6} />
                    {onF && spots[frontier.indexOf(r)] && (
                      <text x={spots[frontier.indexOf(r)]!.x} y={spots[frontier.indexOf(r)]!.y} textAnchor={spots[frontier.indexOf(r)]!.anchor} className="viz__note">
                        {label(r)}
                      </text>
                    )}
                  </g>
                )
              })}
              {hovered && (
                <g pointerEvents="none" transform={`translate(${x(hovered.e.costUSD!) > W * 0.6 ? x(hovered.e.costUSD!) - 214 : x(hovered.e.costUSD!) + 14} ${clamp(y(hovered.e.perUser) - 64, PAD.top, H - PAD.bottom - 70)})`}>
                  <rect width={200} height={66} rx={3} className="viz__tipbox" />
                  <text x={10} y={20} className="viz__tiptext">
                    {hovered.e.n} × {hovered.dev.name}
                  </text>
                  <text x={10} y={38} className="viz__tiptext viz__tiptext--dim">
                    {fmtTok(hovered.e.perUser)} tok/s each · {fmtUSD(hovered.e.costUSD!)}
                  </text>
                  <text x={10} y={55} className="viz__tiptext viz__tiptext--dim">
                    {hovered.e.usdPerM != null ? `${fmtPerM(hovered.e.usdPerM)} per M tokens` : ''}
                  </text>
                </g>
              )}
            </svg>
          </div>
        </>
      )}

      {/* ---- table ---- */}
      <div className="fit__tablewrap">
        <table className="fit__table cards-sm">
          <thead>
            <tr className="mono">
              <th scope="col">Hardware</th>
              <th scope="col">Setup</th>
              <th scope="col">Memory used</th>
              <th scope="col" className="num">
                Tok/s per user
              </th>
              <th scope="col" className="num">
                Total tok/s
              </th>
              <th scope="col" className="num">
                Max users
              </th>
              <th scope="col" className="num">
                Hardware
              </th>
              <th scope="col" className="num">
                $ / M tokens
              </th>
            </tr>
          </thead>
          <tbody>
            {fits.map(({ dev, e }) => {
              const wPct = (e.weightsGB / e.capacityGB) * 100
              const kPct = (e.kvGB / e.capacityGB) * 100
              return (
                <tr key={dev.id} className={hover === dev.id ? 'is-hover' : ''}>
                  <th scope="row">
                    <span className="fit__dev">
                      <span className="fit__dot" style={{ background: SEGMENT_COLOR[dev.segment] }} />
                      {dev.name}
                    </span>
                    <span className="fit__sub mono">
                      {dev.memGB} GB · {dev.bwTBs >= 1 ? `${+dev.bwTBs.toPrecision(3)} TB/s` : `${Math.round(dev.bwTBs * 1000)} GB/s`}
                    </span>
                  </th>
                  <td className="mono" data-label="Setup">
                    {e.n} ×{e.n > dev.scaleUp ? <span className="fit__sub">{Math.ceil(e.n / e.d)} stages of {e.d}</span> : null}
                  </td>
                  <td data-label="Memory used">
                    <span className="fit__mem" title={`${fmtGB(e.weightsGB)} weights, ${fmtGB(e.kvGB)} KV of ${fmtGB(e.capacityGB)} usable`}>
                      <span className="fit__mem-w" style={{ width: `${wPct}%` }} />
                      <span className="fit__mem-kv" style={{ width: `${kPct}%` }} />
                    </span>
                    <span className="fit__sub mono">
                      {fmtGB(e.weightsGB + e.kvGB)} of {fmtGB(e.capacityGB)}
                    </span>
                  </td>
                  <td className="num" data-label="Tok/s per user">
                    <strong>{fmtTok(e.perUser)}</strong>
                    <span className="fit__sub mono">{e.memBound ? 'memory-bound' : 'compute-bound'}</span>
                  </td>
                  <td className="num" data-label="Total tok/s">{fmtTok(e.throughput)}</td>
                  <td className="num" data-label="Max users">{e.maxUsers.toLocaleString()}</td>
                  <td className="num" data-label="Hardware">
                    {e.costUSD != null ? (
                      fmtUSD(e.costUSD)
                    ) : dev.rentUSDhr ? (
                      <>
                        ${(e.n * dev.rentUSDhr).toFixed(e.n * dev.rentUSDhr < 100 ? 2 : 0)}/h
                        <span className="fit__sub mono">rent only</span>
                      </>
                    ) : (
                      <span className="fit__dim">{dev.priceLabel}</span>
                    )}
                  </td>
                  <td className="num" data-label="$ / M tokens">
                    {e.usdPerM != null ? fmtPerM(e.usdPerM) : '—'}
                    {e.perMBasis === 'rent' && <span className="fit__sub mono">rented</span>}
                  </td>
                </tr>
              )
            })}
            {nofit.length > 0 && (
              <tr className="fit__divider">
                <td colSpan={8} className="mono">
                  Doesn’t fit
                </td>
              </tr>
            )}
            {nofit.map(({ dev, e }) => (
              <tr key={dev.id} className="fit__no">
                <th scope="row">
                  <span className="fit__dev">
                    <span className="fit__dot" style={{ background: SEGMENT_COLOR[dev.segment] }} />
                    {dev.name}
                  </span>
                </th>
                <td colSpan={7} className="fit__why">
                  Needs {fmtGB(e.weightsGB + e.kvGB)}; {e.n === 1 ? 'one' : `${e.n}`} {e.n === 1 ? 'device holds' : 'devices hold'} {fmtGB(e.capacityGB)}
                  {e.maxUsers > 0 && users > 1 ? `, enough for ${e.maxUsers} user${e.maxUsers > 1 ? 's' : ''}` : ''}.
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="estimator__foot mono">
        Estimates, not benchmarks: decode time per token = max(bytes read ÷ {ETA_BW * 100}% of peak bandwidth, FLOPs ÷ {ETA_C * 100}% of peak compute) plus a fixed
        per-layer cost, with bandwidth pooled only across a fast scale-up link. Real engines usually land below these numbers, most of all at batch
        1 on many GPUs. $ / M tokens = hardware amortized over 3 years running 24/7 plus power at $0.15/kWh, or the cheapest public hourly
        rental for chips you can only rent, at your number of users.
      </p>
    </div>
  )
}
