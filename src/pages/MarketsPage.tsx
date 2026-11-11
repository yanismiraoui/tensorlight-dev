import { useEffect, useState, useCallback } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PageIntro from '../components/PageIntro'
import { Reveal } from '../components/Reveal'
import StockDetail from '../components/StockDetail'
import Sources from '../components/Sources'
import { TICKERS, WATCH, ALL_TICKERS } from '../data/stocks'
import { getQuotesFor, getExtQuotes, bustCache, isIntraday, RANGES, type Quote, type RangeKey } from '../lib/stocks'

const ALL_SYMBOLS = ALL_TICKERS.map((t) => t.symbol)

// each kind of company on this page sells one part of the machine the guide explains
const WHY: { who: string; sells: string; to: string; label: string; c: string }[] = [
  { who: 'GPU designers', sells: 'the chip and the software around it', to: '/lineup', label: 'Lineup', c: 'var(--cyan)' },
  { who: 'Memory makers', sells: 'HBM, the part that sets tokens per second', to: '/memory', label: 'HBM', c: 'var(--magenta)' },
  { who: 'Foundries & packaging', sells: 'the die, and the package that joins it to memory', to: '/anatomy', label: 'Anatomy', c: 'var(--violet)' },
  { who: 'Networking & optics', sells: 'the links that make a rack act like one GPU', to: '/scaling', label: 'Scaling', c: 'var(--lime)' },
  { who: 'Custom-chip houses', sells: 'accelerators built for one buyer', to: '/silicon', label: 'Silicon', c: 'var(--amber)' },
]
const META = Object.fromEntries(ALL_TICKERS.map((t) => [t.symbol, t]))

function Sparkline({ series, up }: { series: number[]; up: boolean }) {
  if (!series || series.length < 2) return <div className="spark" />
  const w = 180
  const h = 44
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1
  const pts = series.map((v, i) => `${((i / (series.length - 1)) * w).toFixed(1)},${(h - ((v - min) / span) * (h - 6) - 3).toFixed(1)}`)
  const color = up ? 'var(--lime)' : 'var(--magenta)'
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
      <polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
    </svg>
  )
}

function StockCard({ symbol, range, quote, onOpen }: { symbol: string; range: RangeKey; quote?: Quote; onOpen: () => void }) {
  const up = (quote?.changePct ?? 0) >= 0
  return (
    <button className="stock panel ticks" onClick={onOpen}>
      <div className="stock__head">
        <div>
          <span className="stock__sym display">{symbol}</span>
          <span className="stock__name">{META[symbol]?.name}</span>
        </div>
        <span className="mono stock__group">{META[symbol]?.group}</span>
      </div>

      <div className="stock__row">
        <span className="stock__price mono">
          {quote ? `$${quote.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '—'}
        </span>
        <span className={`stock__chg mono ${up ? 'up' : 'down'}`}>
          {quote ? `${up ? '▲' : '▼'} ${Math.abs(quote.changePct).toFixed(Math.abs(quote.changePct) >= 100 ? 0 : 1)}%` : ''}
          <span className="stock__period"> {range}</span>
        </span>
      </div>

      {quote?.ext && (
        <span className="stock__ext mono">
          {quote.ext.label === 'After hours' ? 'AH' : 'PRE'} ${quote.ext.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}{' '}
          <span className={quote.ext.pct >= 0 ? 'up' : 'down'}>
            {quote.ext.pct >= 0 ? '▲' : '▼'} {Math.abs(quote.ext.pct).toFixed(2)}%
          </span>
        </span>
      )}

      <Sparkline series={quote?.series ?? META[symbol]?.snapshot.spark ?? []} up={up} />

      {quote?.source === 'fallback' && <span className="stock__badge mono">snapshot</span>}
      <span className="stock__expand mono" aria-hidden>⤢</span>
    </button>
  )
}

export default function MarketsPage() {
  const [range, setRange] = useState<RangeKey>('1Y')
  const [quotes, setQuotes] = useState<Record<string, Quote>>({})
  const [loading, setLoading] = useState(true)
  // the open ticker modal is deep-linkable via ?ticker=NVDA
  const [params, setParams] = useSearchParams()
  const ticker = params.get('ticker')
  const open = ticker && ALL_SYMBOLS.includes(ticker) ? ticker : null
  const setOpen = (sym: string | null) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (sym) next.set('ticker', sym)
        else next.delete('ticker')
        return next
      },
      { replace: true },
    )

  const load = useCallback(async (r: RangeKey) => {
    setLoading(true)
    const all = await getQuotesFor(ALL_SYMBOLS, r)
    setQuotes(Object.fromEntries(all.map((q) => [q.symbol, q])))
    setLoading(false)
    // Intraday ranges already carry an `ext` quote from their own series. For
    // longer ranges, pull the current after-hours/pre-market quote separately so
    // the AH/PRE badge still shows — merged in after the range view is up.
    if (!isIntraday(r)) {
      const ext = await getExtQuotes(ALL_SYMBOLS)
      setQuotes((prev) => {
        const next = { ...prev }
        for (const [sym, e] of Object.entries(ext)) if (next[sym]) next[sym] = { ...next[sym], ext: e }
        return next
      })
    }
  }, [])

  useEffect(() => {
    load(range)
  }, [range, load])

  const refresh = () => {
    bustCache(range)
    load(range)
  }

  const all = Object.values(quotes)
  const allFallback = all.length > 0 && all.every((q) => q.source === 'fallback')
  const updated = all.length ? Math.max(...all.map((q) => q.asOf)) : 0

  return (
    <>
      <PageIntro eyebrow="Markets" title={<>Following the money.</>}>
        The AI build-out is the biggest capital story in tech. These are the public companies across
        the silicon stack — designers, memory makers, foundries, interconnect and IP. Pick a range,
        or click any ticker for the full chart.
      </PageIntro>

      <section className="section">
        <div className="markets__bar">
          <div className="range-tabs">
            {RANGES.map((r) => (
              <button
                key={r.key}
                className={`range-tab mono ${range === r.key ? 'range-tab--active' : ''}`}
                onClick={() => setRange(r.key)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <div className="markets__meta">
            <span className="mono markets__status">
              {loading
                ? 'FETCHING…'
                : allFallback
                  ? 'SNAPSHOT (live blocked)'
                  : `LIVE · updated ${new Date(updated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
            </span>
            <button className="btn" onClick={refresh} disabled={loading}>
              ↻
            </button>
          </div>
        </div>

        <div className="why-money" aria-label="What each kind of company sells">
          <span className="why-money__k mono">What each of them sells</span>
          <ul className="why-money__list">
            {WHY.map((w) => (
              <li key={w.who} style={{ ['--c' as string]: w.c }}>
                <strong>{w.who}</strong>
                <span>{w.sells}</span>
                <Link to={w.to} className="xlink mono">
                  {w.label} →
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="markets__grid">
          {TICKERS.map((t, i) => (
            <Reveal key={t.symbol} delay={0.02 * i} className="stock-cell">
              <StockCard symbol={t.symbol} range={range} quote={quotes[t.symbol]} onOpen={() => setOpen(t.symbol)} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ones to watch */}
      <section id="radar" className="section">
        <div className="section-head">
          <Reveal>
            <span className="eyebrow">On the radar</span>
          </Reveal>
          <Reveal delay={0.05}>
            <h2>
              The next <span className="neon" style={{ color: 'var(--amber)' }}>tier</span>.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              Less-famous, smaller-cap names leveraged to AI’s real bottlenecks — power, optics,
              packaging, timing and test. Higher upside, higher risk, and far more volatile than the
              megacaps above. <span className="radar__warn mono">Speculative · not investment advice.</span>
            </p>
          </Reveal>
        </div>

        <div className="radar-grid">
          {WATCH.map((t, i) => {
            const q = quotes[t.symbol]
            const up = (q?.changePct ?? 0) >= 0
            return (
              <Reveal key={t.symbol} delay={0.04 * i} className="stock-cell">
                <button className="radar-card panel ticks" onClick={() => setOpen(t.symbol)}>
                  <div className="radar-card__top">
                    <span className="chip mono radar-card__angle">{t.angle}</span>
                    <span className="radar-card__expand mono" aria-hidden>⤢</span>
                  </div>
                  <div className="radar-card__head">
                    <span className="radar-card__sym display">{t.symbol}</span>
                    <span className="radar-card__name">{t.name}</span>
                  </div>
                  <p className="radar-card__thesis">{t.thesis}</p>
                  <div className="radar-card__foot">
                    <div className="radar-card__price">
                      <span className="mono">{q ? `$${q.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '—'}</span>
                      <span className={`mono ${up ? 'up' : 'down'}`}>
                        {q ? `${up ? '▲' : '▼'} ${Math.abs(q.changePct).toFixed(Math.abs(q.changePct) >= 100 ? 0 : 1)}% ${range}` : ''}
                      </span>
                    </div>
                    <Sparkline series={q?.series ?? META[t.symbol]?.snapshot.spark ?? []} up={up} />
                  </div>
                </button>
              </Reveal>
            )
          })}
        </div>
      </section>

      <Sources items={[{ label: 'Market data: Yahoo Finance', href: 'https://finance.yahoo.com' }]} />

      <StockDetail symbol={open} initialRange={range} onClose={() => setOpen(null)} />
    </>
  )
}
