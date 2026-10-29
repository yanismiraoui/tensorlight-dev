// Cloudflare Worker for tensorlight.dev.
//
// Static files (the Vite build in dist/, including one prerendered HTML file
// per route) are served by Workers static assets without invoking this script.
// wrangler.jsonc routes only /api/* here via `run_worker_first`.
//
// /api/quote is a same-origin proxy for Yahoo Finance chart data. Browsers
// can't call Yahoo directly (CORS), so the Worker fetches it and returns the
// JSON unchanged, cached at the edge for 60 seconds.

const SYMBOL = /^[A-Za-z0-9.\-^]{1,12}$/
const TOKEN = /^[A-Za-z0-9]{1,4}$/
const TTL = 60

function json(body, status, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', ...extra },
  })
}

async function quote(request, ctx) {
  const url = new URL(request.url)
  const symbol = url.searchParams.get('symbol')
  if (!symbol || !SYMBOL.test(symbol)) return json({ error: 'invalid symbol' }, 400)

  const range = url.searchParams.get('range') ?? '1y'
  const interval = url.searchParams.get('interval') ?? '1d'
  const safeRange = TOKEN.test(range) ? range : '1y'
  const safeInterval = TOKEN.test(interval) ? interval : '1d'
  const prepost = url.searchParams.get('prepost')

  // normalised cache key so equivalent requests share one entry
  const key = new Request(
    `${url.origin}/api/quote?symbol=${encodeURIComponent(symbol)}&range=${safeRange}&interval=${safeInterval}${prepost ? '&prepost=1' : ''}`,
  )
  const cache = caches.default
  const hit = await cache.match(key)
  if (hit) return hit

  const upstream =
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}` +
    `?range=${safeRange}&interval=${safeInterval}${prepost ? '&includePrePost=true' : ''}`

  try {
    const r = await fetch(upstream, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; tensorlight/1.0)' } })
    const body = await r.text()
    const res = new Response(body, {
      status: r.ok ? 200 : 502,
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'access-control-allow-origin': '*',
        'cache-control': `public, max-age=${TTL}`,
      },
    })
    if (r.ok) ctx.waitUntil(cache.put(key, res.clone()))
    return res
  } catch (e) {
    return json({ error: 'upstream fetch failed', detail: String(e) }, 502)
  }
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/quote') {
      if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method not allowed' }, 405, { allow: 'GET, HEAD' })
      return quote(request, ctx)
    }
    if (pathname.startsWith('/api/')) return json({ error: 'not found' }, 404)
    return env.ASSETS.fetch(request)
  },
}
