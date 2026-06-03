// Vercel Serverless Function: same-origin proxy for Yahoo Finance chart data.
// Browsers can't call Yahoo directly (CORS); this fetches it server-side and
// returns the JSON unchanged, with a short edge cache.
export default async function handler(req, res) {
  const { symbol, range = '1y', interval = '1d', prepost } = req.query || {}

  if (typeof symbol !== 'string' || !/^[A-Za-z0-9.\-^]{1,12}$/.test(symbol)) {
    res.status(400).json({ error: 'invalid symbol' })
    return
  }
  const safeRange = /^[A-Za-z0-9]{1,4}$/.test(String(range)) ? range : '1y'
  const safeInterval = /^[A-Za-z0-9]{1,4}$/.test(String(interval)) ? interval : '1d'

  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}` +
    `?range=${safeRange}&interval=${safeInterval}${prepost ? '&includePrePost=true' : ''}`

  try {
    const r = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; tensorlight/1.0)' },
    })
    const body = await r.text()
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Access-Control-Allow-Origin', '*')
    // cache at the edge: fresh 60s, serve-stale up to 5 min while revalidating
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300')
    res.status(r.ok ? 200 : 502).send(body)
  } catch (e) {
    res.status(502).json({ error: 'upstream fetch failed', detail: String(e) })
  }
}
