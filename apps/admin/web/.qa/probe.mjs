// Throwaway probe: capture the call stack of React key warnings.
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const EMAIL = 'qa-admin@tabibigo.test'
const PASSWORD = 'QaAdmin12345!'
const route = process.argv[2] || '/providers'

const browser = await chromium.launch()
const page = await browser.newPage()

await page.addInitScript(() => {
  window.__keyWarnStacks = []
  const orig = console.error
  console.error = function (...args) {
    if (typeof args[0] === 'string' && args[0].includes('unique "key" prop')) {
      window.__keyWarnStacks.push(new Error('key-warning').stack)
    }
    return orig.apply(console, args)
  }
})

await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' })
await page.waitForSelector('#email')
await page.fill('#email', EMAIL)
await page.fill('#password', PASSWORD)
await Promise.all([
  page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 }),
  page.click('button[type=submit]'),
])
await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
await page.waitForTimeout(1500)

const stacks = await page.evaluate(() => window.__keyWarnStacks || [])
console.log('warnings captured:', stacks.length)
stacks.slice(0, 2).forEach((s, i) => {
  console.log(`\n--- warning ${i + 1}: raw stack ---`)
  console.log(String(s).split('\n').slice(0, 30).join('\n'))
})
await browser.close()
