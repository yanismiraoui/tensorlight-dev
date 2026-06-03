import { useRef, useState } from 'react'

/** Interactive SVG area/line chart with a hover crosshair + value tooltip. */
export default function Chart({
  series,
  times,
  up,
  height = 240,
  range,
}: {
  series: number[]
  times?: number[]
  up: boolean
  height?: number
  range?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [hi, setHi] = useState<number | null>(null)

  if (!series || series.length < 2) return <div className="chart chart--empty mono">no data</div>

  const w = 600
  const h = height
  const padY = 14
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1
  const px = (i: number) => i / (series.length - 1) // 0..1
  const py = (v: number) => (padY + (1 - (v - min) / span) * (h - padY * 2)) / h // 0..1

  const line = series.map((v, i) => `${(px(i) * w).toFixed(1)},${(py(v) * h).toFixed(1)}`).join(' ')
  const area = `0,${h} ${line} ${w},${h}`
  const color = up ? 'var(--lime)' : 'var(--magenta)'
  const id = up ? 'gradUp' : 'gradDown'

  const onMove = (clientX: number) => {
    const el = wrap.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const frac = Math.min(1, Math.max(0, (clientX - r.left) / r.width))
    setHi(Math.round(frac * (series.length - 1)))
  }

  const fmtDate = (t: number) => {
    if (!t) return ''
    const d = new Date(t)
    const intraday = range === '1D' || range === '5D'
    return intraday
      ? d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { year: '2-digit', month: 'short', day: 'numeric' })
  }

  const hv = hi != null ? series[hi] : null
  const ht = hi != null && times && times[hi] ? times[hi] : 0
  const leftPct = hi != null ? px(hi) * 100 : 0
  const topPct = hv != null ? py(hv) * 100 : 0

  return (
    <div
      className="chart-wrap"
      ref={wrap}
      onMouseMove={(e) => onMove(e.clientX)}
      onMouseLeave={() => setHi(null)}
      onTouchStart={(e) => onMove(e.touches[0].clientX)}
      onTouchMove={(e) => onMove(e.touches[0].clientX)}
      onTouchEnd={() => setHi(null)}
    >
      <svg className="chart" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={w} y1={padY + f * (h - padY * 2)} y2={padY + f * (h - padY * 2)} className="chart__grid" />
        ))}
        <polygon points={area} fill={`url(#${id})`} />
        <polyline points={line} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
      </svg>

      {hi != null && hv != null && (
        <>
          <div className="chart__crosshair" style={{ left: `${leftPct}%` }} />
          <div className="chart__dot" style={{ left: `${leftPct}%`, top: `${topPct}%`, background: color, boxShadow: `0 0 10px ${color}` }} />
          <div
            className="chart__tip mono"
            style={{ left: `${leftPct}%`, transform: `translateX(${leftPct > 65 ? '-100%' : leftPct < 8 ? '0' : '-50%'})` }}
          >
            <span className="chart__tip-val" style={{ color }}>
              ${hv.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </span>
            {ht > 0 && <span className="chart__tip-date">{fmtDate(ht)}</span>}
          </div>
        </>
      )}
    </div>
  )
}
