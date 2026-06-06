// Client-side stock fetching. Browsers block Yahoo's finance endpoints via CORS,
// so we try a couple of free public CORS proxies, cache results in localStorage,
// and fall back to a bundled snapshot if everything fails.

import { TICKERS, ALL_TICKERS } from '../data/stocks'

export type RangeKey = '1D' | '5D' | '1M' | 'YTD' | '1Y' | '5Y'

export interface RangeDef {
  key: RangeKey
  label: string
  range: string
  interval: string
  ttl: number // cache lifetime (ms)
  intraday: boolean
}

// Display order matches the request: 5Y · 1Y · YTD · 1M · 5D · 1D
export const RANGES: RangeDef[] = [
  { key: '5Y', label: '5Y', range: '5y', interval: '1wk', ttl: 15 * 60 * 1000, intraday: false },
  { key: '1Y', label: '1Y', range: '1y', interval: '1d', ttl: 15 * 60 * 1000, intraday: false },
  { key: 'YTD', label: 'YTD', range: 'ytd', interval: '1d', ttl: 15 * 60 * 1000, intraday: false },
  { key: '1M', label: '1M', range: '1mo', interval: '1h', ttl: 10 * 60 * 1000, intraday: false },
  { key: '5D', label: '5D', range: '5d', interval: '2m', ttl: 5 * 60 * 1000, intraday: true },
  { key: '1D', label: '1D', range: '1d', interval: '1m', ttl: 2 * 60 * 1000, intraday: true },
]

const RANGE_BY_KEY: Record<RangeKey, RangeDef> = Object.fromEntries(
  RANGES.map((r) => [r.key, r]),
) as Record<RangeKey, RangeDef>

/** Intraday ranges already include an extended-hours `ext` quote in their own
 *  series; longer ranges need a separate `getExtQuotes` call to show after-hours. */
export const isIntraday = (key: RangeKey) => RANGE_BY_KEY[key].intraday

/** Extended-hours (after-hours / pre-market) quote, relative to the regular close. */
export interface ExtQuote {
  price: number
  pct: number
  label: 'After hours' | 'Pre-market'
}

export interface Quote {
  symbol: string
  price: number
  changePct: number // change over the requested range (matches the series)
  changeAbs: number
  series: number[]
  times: number[] // ms timestamps aligned to series (empty if unknown)
  hi: number
  lo: number
  range: RangeKey
  /** Extended-hours quote (after-hours / pre-market), when available. */
  ext?: ExtQuote
  source: 'live' | 'cache' | 'fallback'
  asOf: number
}

const CACHE_PREFIX = 'stk:v4:'

const yahoo = (sym: string, r: RangeDef) =>
  `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=${r.range}&interval=${r.interval}` +
  (r.intraday ? '&includePrePost=true' : '')

// same-origin serverless proxy (Vercel function in prod, Vite proxy in dev)
const apiUrl = (sym: string, r: RangeDef) =>
  `/api/quote?symbol=${encodeURIComponent(sym)}&range=${r.range}&interval=${r.interval}` +
  (r.intraday ? '&prepost=1' : '')

// public CORS proxies, used only as a fallback if the same-origin route fails
const PROXIES: ((url: string) => string)[] = [
  (u) => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
  (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  (u) => u, // direct, in case CORS happens to be allowed
]

const key = (sym: string, r: RangeKey) => `${CACHE_PREFIX}${r}:${sym}`

function readCache(sym: string, r: RangeDef): Quote | null {
  try {
    const raw = localStorage.getItem(key(sym, r.key))
    if (!raw) return null
    const q = JSON.parse(raw) as Quote
    if (Date.now() - q.asOf > r.ttl) return null
    return { ...q, source: 'cache' }
  } catch {
    return null
  }
}

function writeCache(q: Quote) {
  try {
    localStorage.setItem(key(q.symbol, q.range), JSON.stringify(q))
  } catch {
    /* ignore quota / private mode */
  }
}

function fallback(sym: string, r: RangeKey): Quote {
  const t = ALL_TICKERS.find((x) => x.symbol === sym)!
  const full = t.snapshot.spark
  // crude slice so shorter ranges show a shorter tail of the snapshot
  const frac: Record<RangeKey, number> = { '5Y': 1, '1Y': 0.5, YTD: 0.35, '1M': 0.22, '5D': 0.16, '1D': 0.12 }
  const n = Math.max(2, Math.round(full.length * frac[r]))
  const series = full.slice(-n)
  const first = series[0]
  const price = t.snapshot.price
  return {
    symbol: sym,
    price,
    changePct: first > 0 ? ((price - first) / first) * 100 : 0,
    changeAbs: price - first,
    series,
    times: [],
    hi: Math.max(...series, price),
    lo: Math.min(...series, price),
    range: r,
    source: 'fallback',
    asOf: Date.now(),
  }
}

function parseYahoo(sym: string, r: RangeDef, json: any): Quote | null {
  const res = json?.chart?.result?.[0]
  if (!res) return null
  const meta = res.meta || {}
  const rawCloses: unknown[] = res.indicators?.quote?.[0]?.close ?? []
  const rawTimes: number[] = res.timestamp ?? []
  // keep close + timestamp aligned, dropping null gaps
  const series: number[] = []
  const times: number[] = []
  for (let i = 0; i < rawCloses.length; i++) {
    const c = rawCloses[i]
    if (typeof c === 'number' && isFinite(c)) {
      series.push(c)
      times.push(typeof rawTimes[i] === 'number' ? rawTimes[i] * 1000 : 0)
    }
  }
  if (series.length < 2) return null
  const price = isFinite(Number(meta.regularMarketPrice)) ? Number(meta.regularMarketPrice) : series[series.length - 1]

  // extended-hours: points whose timestamp falls outside the regular session
  let ext: Quote['ext']
  const ctp = meta.currentTradingPeriod
  if (r.intraday && ctp?.regular) {
    const lastTsSec = times[times.length - 1] / 1000
    const lastClose = series[series.length - 1]
    if (ctp.regular.end && lastTsSec > ctp.regular.end + 60 && price > 0) {
      ext = { price: lastClose, pct: ((lastClose - price) / price) * 100, label: 'After hours' }
    } else if (ctp.regular.start && lastTsSec < ctp.regular.start && price > 0) {
      ext = { price: lastClose, pct: ((lastClose - price) / price) * 100, label: 'Pre-market' }
    }
  }

  // on non-intraday ranges the series ends at a (possibly stale) close — pin it to live price
  if (!r.intraday && Math.abs(series[series.length - 1] - price) / price > 0.005) {
    series.push(price)
    times.push(Date.now())
  }

  // change over the window: vs the close just before the window (true reference), else first point
  const prev = Number(meta.chartPreviousClose ?? meta.previousClose)
  const base = isFinite(prev) && prev > 0 ? prev : series[0]
  return {
    symbol: sym,
    price,
    changePct: base > 0 ? ((price - base) / base) * 100 : 0,
    changeAbs: price - base,
    series,
    times,
    hi: Math.max(...series),
    lo: Math.min(...series),
    range: r.key,
    ext,
    source: 'live',
    asOf: Date.now(),
  }
}

async function fetchLive(sym: string, r: RangeDef): Promise<Quote | null> {
  const target = yahoo(sym, r)
  // same-origin function first, then public proxies, then direct
  const sources = [apiUrl(sym, r), ...PROXIES.map((p) => p(target))]
  for (const src of sources) {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 7000)
      const fetchRes = await fetch(src, { signal: ctrl.signal })
      clearTimeout(timer)
      if (!fetchRes.ok) continue
      const json = await fetchRes.json()
      const q = parseYahoo(sym, r, json)
      if (q) return q
    } catch {
      // try next source
    }
  }
  return null
}

/** Resolve one symbol at a range: cache → live → fallback. */
export async function getQuote(sym: string, rangeKey: RangeKey = '1Y'): Promise<Quote> {
  const r = RANGE_BY_KEY[rangeKey]
  const cached = readCache(sym, r)
  if (cached) return cached
  const live = await fetchLive(sym, r)
  if (live) {
    writeCache(live)
    return live
  }
  return fallback(sym, rangeKey)
}

/** Resolve a specific set of symbols at a range concurrently; never rejects. */
export async function getQuotesFor(symbols: string[], rangeKey: RangeKey = '1Y'): Promise<Quote[]> {
  return Promise.all(symbols.map((s) => getQuote(s, rangeKey)))
}

/** Resolve all core tickers at a range concurrently; never rejects. */
export async function getAllQuotes(rangeKey: RangeKey = '1Y'): Promise<Quote[]> {
  return getQuotesFor(TICKERS.map((t) => t.symbol), rangeKey)
}

/**
 * Current extended-hours (pre/post-market) quote per symbol, independent of the
 * chart range. After-hours is "now" data, so it lives on a 1D intraday request —
 * this lets the AH/PRE badge show on any range, not just the intraday tabs.
 * Reuses the cached 1D quotes; symbols with no extended session are omitted.
 */
export async function getExtQuotes(symbols: string[]): Promise<Record<string, ExtQuote>> {
  const quotes = await getQuotesFor(symbols, '1D')
  const out: Record<string, ExtQuote> = {}
  for (const q of quotes) if (q.ext) out[q.symbol] = q.ext
  return out
}

/** Drop cached entries for a range so the next fetch is fresh. */
export function bustCache(rangeKey?: RangeKey) {
  try {
    ALL_TICKERS.forEach((t) => {
      if (rangeKey) localStorage.removeItem(key(t.symbol, rangeKey))
      else RANGES.forEach((r) => localStorage.removeItem(key(t.symbol, r.key)))
    })
  } catch {
    /* ignore */
  }
}
