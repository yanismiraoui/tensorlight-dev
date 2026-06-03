import puppeteer from 'puppeteer-core'
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--window-size=1440,900'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })
const errors = []
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))

const go = async (hash, label, scrollY = 0, wait = 2600) => {
  await page.goto('http://localhost:5173/#' + hash, { waitUntil: 'networkidle0', timeout: 30000 })
  await new Promise((r) => setTimeout(r, wait))
  if (scrollY) {
    await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), scrollY)
    await new Promise((r) => setTimeout(r, 1800))
  }
  await page.screenshot({ path: `/tmp/v2_${label}.png` })
  console.log('shot', label)
}

await go('/', 'home_top', 0)
await go('/', 'home_splat', 1100)
await go('/', 'home_hub', 2100)
await go('/anatomy', 'anatomy', 600)
// open a deep-dive drawer
await page.evaluate(() => document.querySelectorAll('.part-row')[2]?.click())
await new Promise((r) => setTimeout(r, 1400))
await page.screenshot({ path: '/tmp/v2_anatomy_drawer.png' })
console.log('shot anatomy_drawer')
await go('/memory', 'memory', 0)
await go('/memory', 'memory_gens', 900)
await go('/lineup', 'lineup', 700)
await go('/ecosystem', 'ecosystem', 300)
await go('/ecosystem', 'ecosystem_trends', 1700)
await go('/markets', 'markets', 0, 5000)

console.log('\n=== errors ===\n' + (errors.join('\n') || '(none)'))
await browser.close()
