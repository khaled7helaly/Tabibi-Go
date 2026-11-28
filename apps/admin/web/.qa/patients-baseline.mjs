import { chromium } from 'playwright'

const base = 'http://localhost:5173'
const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const page = await context.newPage()
const issues = []
let patientListRequests = 0

page.on('console', (message) => {
  if (['error', 'warning'].includes(message.type())) issues.push(`console.${message.type()}: ${message.text()}`)
})
page.on('pageerror', (error) => issues.push(`pageerror: ${error.message}`))
page.on('requestfailed', (request) => issues.push(`requestfailed: ${request.url()} ${request.failure()?.errorText}`))
page.on('response', (response) => {
  if (response.status() >= 400) issues.push(`http ${response.status()}: ${response.request().method()} ${response.url()}`)
})
page.on('request', (request) => {
  const url = new URL(request.url())
  if (url.pathname === '/api/v1/patients' && request.method() === 'GET') patientListRequests += 1
})

await page.goto(`${base}/login`, { waitUntil: 'networkidle' })
await page.locator('#email').fill('qa-admin@tabibigo.test')
await page.locator('#password').fill('QaAdmin12345!')
await Promise.all([
  page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20000 }),
  page.getByRole('button', { name: 'Sign in' }).click(),
])
await page.goto(`${base}/patients?tab=patients`, { waitUntil: 'networkidle' })
await page.getByRole('heading', { name: 'Patients', exact: true }).waitFor()

const beforeSearch = patientListRequests
await page.getByRole('searchbox', { name: 'Search patients by name' }).fill('no-such-patient')
await page.waitForTimeout(700)
console.log('Patient list requests caused by search:', patientListRequests - beforeSearch)
console.log('Main text:', (await page.locator('#main-content').innerText()).replace(/\s+/g, ' ').slice(0, 700))
console.log('Issues:', issues.length ? issues.join('\n') : '(clean)')

await context.close()
await browser.close()
