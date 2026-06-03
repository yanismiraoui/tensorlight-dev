import puppeteer from 'puppeteer-core'
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--use-angle=metal', '--ignore-gpu-blocklist', '--window-size=1440,900'],
})
const errors = []
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 900 })
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message))
await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 2000))

// 1) anatomy fully exploded
await page.evaluate(() => document.getElementById('anatomy')?.scrollIntoView())
await new Promise((r) => setTimeout(r, 1200))
await page.$eval('#anatomy input[type=range]', (el) => {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
  setter.call(el, '1')
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
})
// click a different part
await page.$$eval('#anatomy .part-row', (els) => els[2]?.click())
await new Promise((r) => setTimeout(r, 1800))
await page.screenshot({ path: '/tmp/i_anatomy_exploded.png' })
console.log('shot anatomy exploded')

// 2) NVIDIA -> select GB200
await page.evaluate(() => document.getElementById('nvidia')?.scrollIntoView())
await new Promise((r) => setTimeout(r, 800))
await page.$$eval('#nvidia .vendor__tab', (els) => els[3]?.click())
await new Promise((r) => setTimeout(r, 1600))
await page.screenshot({ path: '/tmp/i_nvidia_gb200.png' })
console.log('shot nvidia gb200')

// 3) mobile hero
const m = await browser.newPage()
await m.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 })
m.on('console', (x) => x.type() === 'error' && errors.push('MOBILE ' + x.text()))
await m.goto('http://localhost:5173/', { waitUntil: 'networkidle0' })
await new Promise((r) => setTimeout(r, 2500))
await m.screenshot({ path: '/tmp/i_mobile_hero.png' })
console.log('shot mobile hero')
await m.evaluate(() => document.getElementById('nvidia')?.scrollIntoView())
await new Promise((r) => setTimeout(r, 1800))
await m.screenshot({ path: '/tmp/i_mobile_nvidia.png' })
console.log('shot mobile nvidia')

console.log('\n=== errors ===\n' + (errors.join('\n') || '(none)'))
await browser.close()
