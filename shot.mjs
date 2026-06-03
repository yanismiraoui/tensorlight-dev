import puppeteer from 'puppeteer-core'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const URL = 'http://localhost:5173/'

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: [
    '--no-sandbox',
    '--use-angle=metal',
    '--ignore-gpu-blocklist',
    '--enable-gpu-rasterization',
    '--window-size=1440,900',
  ],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 })

const errors = []
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message))

await page.goto(URL, { waitUntil: 'networkidle0', timeout: 30000 })
await new Promise((r) => setTimeout(r, 2500))

const targets = ['top', 'what', 'anatomy', 'nvidia', 'amd', 'compare']
for (const id of targets) {
  await page.evaluate((id) => {
    const el = id === 'top' ? document.body : document.getElementById(id)
    el?.scrollIntoView({ behavior: 'instant', block: 'start' })
  }, id)
  await new Promise((r) => setTimeout(r, 2200))
  await page.screenshot({ path: `/tmp/sec_${id}.png` })
  console.log('shot', id)
}

console.log('\n=== console errors ===')
console.log(errors.length ? errors.join('\n') : '(none)')
await browser.close()
