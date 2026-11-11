// Draws one 1200x630 share card per page into public/og/, from the same data
// the pages use (ogCard in src/lib/seoStatic.ts; the headline is each page's
// own <h1>). Run it after a build has produced dist-ssr/, whenever a page is
// added or its headline or thesis changes, and commit the PNGs:
//
//   npx vite build --ssr src/entry-server.tsx --outDir dist-ssr && node scripts/og-images.mjs
//
// Needs a local Chrome (puppeteer-core drives it); CI never runs this.
import { mkdirSync, readFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath, pathToFileURL } from 'url'
import puppeteer from 'puppeteer-core'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = join(ROOT, 'public', 'og')
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const { render, ogCard, ROUTES } = await import(pathToFileURL(join(ROOT, 'dist-ssr', 'entry-server.js')).href)

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const ENTITIES = { '&#x27;': "'", '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' }
const text = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/&#x27;|&quot;|&amp;|&lt;|&gt;|&nbsp;/g, (e) => ENTITIES[e]).trim()

function headline(route) {
  if (route === '/') return 'How the chips behind AI actually work'
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/.exec(render(route).html)
  if (!h1) throw new Error(`no <h1> on ${route}`)
  return text(h1[1])
}

const LOGO = readFileSync(join(ROOT, 'public', 'favicon.svg'), 'utf8')
const CHIP = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
  <rect x="18" y="18" width="28" height="28" rx="3"/><rect x="25" y="25" width="14" height="14" rx="1.5"/>
  <path d="M24 18V8M29 18V8M35 18V8M40 18V8M24 56V46M29 56V46M35 56V46M40 56V46M18 24H8M18 29H8M18 35H8M18 40H8M56 24H46M56 29H46M56 35H46M56 40H46"/>
</svg>`

const page = (card, title) => `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@600;700&family=JetBrains+Mono:wght@500&family=Sora:wght@400&display=block" rel="stylesheet">
<style>
  * { box-sizing: border-box; margin: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body {
    --c: ${card.accent};
    position: relative; padding: 60px 72px 54px; color: #eafcff; font-family: 'Sora', sans-serif;
    background:
      radial-gradient(700px 420px at 92% 8%, color-mix(in srgb, var(--c) 24%, transparent), transparent 70%),
      radial-gradient(620px 380px at 0% 110%, rgba(255, 45, 155, 0.16), transparent 70%),
      #05010f;
    display: flex; flex-direction: column;
  }
  .grid {
    position: absolute; left: -10%; right: -10%; bottom: -40px; height: 300px;
    background-image: linear-gradient(rgba(0, 229, 255, 0.10) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 229, 255, 0.10) 1px, transparent 1px);
    background-size: 64px 64px; transform: perspective(500px) rotateX(62deg); transform-origin: bottom;
    mask-image: linear-gradient(to top, #000, transparent 85%);
  }
  .chip { position: absolute; right: -70px; top: 70px; width: 470px; color: var(--c); opacity: 0.2; filter: drop-shadow(0 0 18px var(--c)); }
  .top { position: relative; display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 16px; font-family: 'Chakra Petch'; font-weight: 600; font-size: 26px; letter-spacing: 0.2em; }
  .brand svg { width: 44px; height: 44px; }
  .url { font-family: 'JetBrains Mono'; font-size: 19px; color: #5a6b92; letter-spacing: 0.04em; }
  .body { position: relative; margin-top: auto; margin-bottom: auto; max-width: 940px; }
  .eyebrow { display: flex; align-items: center; gap: 18px; font-family: 'JetBrains Mono'; font-size: 19px; letter-spacing: 0.28em; text-transform: uppercase; color: var(--c); }
  .eyebrow::before { content: ''; width: 46px; height: 2px; background: var(--c); box-shadow: 0 0 10px var(--c); }
  h1 { margin-top: 22px; font-family: 'Chakra Petch'; font-weight: 700; line-height: 1.02; letter-spacing: -0.01em; text-wrap: balance;
       background: linear-gradient(100deg, #ffffff 30%, color-mix(in srgb, var(--c) 55%, #ffffff)); -webkit-background-clip: text; color: transparent; }
  p { margin-top: 22px; font-size: 27px; line-height: 1.45; color: #9fb0d0; max-width: 900px; text-wrap: pretty;
      display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .stops { position: relative; display: flex; gap: 10px; }
  .stop { flex: 1; display: flex; flex-direction: column; gap: 10px; font-family: 'JetBrains Mono'; font-size: 13px; letter-spacing: 0.12em; text-transform: uppercase; color: #5a6b92; }
  .stop i { display: block; height: 4px; border-radius: 2px; background: #1a1f3d; }
  .stop.on { color: #eafcff; }
  .stop.on i { background: var(--s); box-shadow: 0 0 12px var(--s); }
</style></head><body>
  <div class="grid"></div>
  <div class="chip">${CHIP}</div>
  <div class="top"><span class="brand">${LOGO}TENSORLIGHT</span><span class="url">tensorlight.dev</span></div>
  <div class="body">
    <div class="eyebrow">${esc(card.eyebrow)}</div>
    <h1>${esc(title)}</h1>
    <p>${esc(card.sub)}</p>
  </div>
  <div class="stops">${card.stops.map((s) => `<span class="stop${s.on ? ' on' : ''}" style="--s:${s.accent}"><i></i>${esc(s.label)}</span>`).join('')}</div>
</body></html>`

mkdirSync(OUT, { recursive: true })
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' })
try {
  const tab = await browser.newPage()
  await tab.setViewport({ width: 1200, height: 630, deviceScaleFactor: 1 })
  for (const route of ROUTES) {
    const card = ogCard(route)
    await tab.setContent(page(card, headline(route)), { waitUntil: 'load', timeout: 60000 })
    await tab.evaluate(async () => {
      await document.fonts.ready
      // biggest headline that stays within two lines (three for long ones)
      const h1 = document.querySelector('h1')
      for (let size = 92; size >= 52; size -= 2) {
        h1.style.fontSize = size + 'px'
        if (h1.getBoundingClientRect().height <= size * 1.02 * 2 + 4) break
      }
    })
    await tab.screenshot({ path: join(OUT, `${card.file}.png`), type: 'png' })
    console.log('[og] wrote', `public/og/${card.file}.png`)
  }
} finally {
  await browser.close()
}
