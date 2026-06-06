import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link } from 'react-router-dom'
import Chart from './Chart'
import { ALL_TICKERS } from '../data/stocks'
import { RANGES, getQuote, getExtQuotes, isIntraday, type Quote, type RangeKey } from '../lib/stocks'

const META = Object.fromEntries(ALL_TICKERS.map((t) => [t.symbol, t]))

export default function StockDetail({
  symbol,
  initialRange,
  onClose,
}: {
  symbol: string | null
  initialRange: RangeKey
  onClose: () => void
}) {
  const [range, setRange] = useState<RangeKey>(initialRange)
  const [quote, setQuote] = useState<Quote | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setRange(initialRange)
  }, [initialRange, symbol])

  useEffect(() => {
    if (!symbol) return
    let alive = true
    setLoading(true)
    getQuote(symbol, range).then((q) => {
      if (!alive) return
      setQuote(q)
      setLoading(false)
      // Longer ranges don't carry an `ext` quote — pull after-hours separately
      // so the badge shows regardless of the selected range.
      if (!isIntraday(range) && !q.ext) {
        getExtQuotes([symbol]).then((ext) => {
          if (alive && ext[symbol]) setQuote((prev) => (prev ? { ...prev, ext: ext[symbol] } : prev))
        })
      }
    })
    return () => {
      alive = false
    }
  }, [symbol, range])

  const t = symbol ? META[symbol] : null
  const up = (quote?.changePct ?? 0) >= 0

  return (
    <AnimatePresence>
      {symbol && t && (
        <>
          <motion.div className="modal__scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <div className="modal__wrap" onClick={onClose}>
            <motion.div
              className="modal panel ticks"
              initial={{ opacity: 0, y: 24, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.97 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-label={`${t.name} detail`}
              onClick={(e) => e.stopPropagation()}
            >
            <button className="drawer__close mono" onClick={onClose} aria-label="Close">
              CLOSE ✕
            </button>

            <div className="modal__head">
              <span className="modal__sym display">{symbol}</span>
              <span className="modal__name">{t.name}</span>
              <span className="mono modal__group">{t.group}</span>
            </div>

            <div className="modal__price-row">
              <span className="modal__price mono">
                {quote ? `$${quote.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '—'}
              </span>
              <span className={`modal__chg mono ${up ? 'up' : 'down'}`}>
                {quote
                  ? `${up ? '▲' : '▼'} ${Math.abs(quote.changePct).toFixed(Math.abs(quote.changePct) >= 100 ? 0 : 2)}%`
                  : ''}
                <span className="stock__period"> {range}</span>
              </span>
            </div>

            {quote?.ext && (
              <div className="modal__ext mono">
                <span className="modal__ext-label">{quote.ext.label}</span>
                <span className="modal__ext-price">
                  ${quote.ext.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </span>
                <span className={quote.ext.pct >= 0 ? 'up' : 'down'}>
                  {quote.ext.pct >= 0 ? '▲' : '▼'} {Math.abs(quote.ext.pct).toFixed(2)}%
                </span>
              </div>
            )}

            <div className="modal__ranges">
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

            <div className={`modal__chart ${loading ? 'is-loading' : ''}`}>
              <Chart series={quote?.series ?? []} times={quote?.times} up={up} height={240} range={range} />
            </div>

            <div className="modal__stats">
              <div className="modal__stat">
                <span className="mono modal__stat-k">{range} HIGH</span>
                <span className="modal__stat-v mono">{quote ? `$${quote.hi.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '—'}</span>
              </div>
              <div className="modal__stat">
                <span className="mono modal__stat-k">{range} LOW</span>
                <span className="modal__stat-v mono">{quote ? `$${quote.lo.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '—'}</span>
              </div>
              <div className="modal__stat">
                <span className="mono modal__stat-k">{range} CHANGE</span>
                <span className={`modal__stat-v mono ${up ? 'up' : 'down'}`}>
                  {quote ? `${up ? '+' : '−'}$${Math.abs(quote.changeAbs).toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '—'}
                </span>
              </div>
              <div className="modal__stat">
                <span className="mono modal__stat-k">SOURCE</span>
                <span className="modal__stat-v mono">{quote ? (quote.source === 'fallback' ? 'snapshot' : 'live') : '—'}</span>
              </div>
            </div>

            <p className="modal__desc">{t.desc}</p>
            <Link className="btn" to="/ecosystem" onClick={onClose}>
              Where it sits in the stack →
            </Link>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  )
}
