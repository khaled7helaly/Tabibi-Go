/**
 * Throwaway QA harness (NOT part of the app). Run:  node .qa/verify.mjs providers
 * Signs in with the temporary QA admin, drives the real dev server + API, and
 * asserts behaviour in the real DOM. Delete this folder when the QA pass ends.
 */
import { chromium } from 'playwright'

const BASE = 'http://localhost:5173'
const EMAIL = 'qa-admin@tabibigo.test'
const PASSWORD = 'QaAdmin12345!'

const issues = []

function note(ok, label, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  — ' + detail : ''}`)
  if (!ok) issues.push(label)
}

async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#email', { timeout: 15000 })
  await page.fill('#email', EMAIL)
  await page.fill('#password', PASSWORD)
  await Promise.all([
    page.waitForURL((u) => !u.pathname.startsWith('/login'), { timeout: 20000 }),
    page.click('button[type=submit]'),
  ])
  return page.url()
}

async function runProviders(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const logs = []
  page.on('console', (m) => {
    const t = m.type()
    if (t === 'error' || t === 'warning') logs.push(`[console.${t}] ${m.text()}`)
  })
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message}`))
  page.on('requestfailed', (r) => logs.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`))
  page.on('response', (r) => {
    const s = r.status()
    if (s >= 400) logs.push(`[http ${s}] ${r.request().method()} ${r.url()}`)
  })

  const url = await login(page)
  console.log('LOGIN ->', url)

  // --- 1.3 Leak scan across every dashboard route -------------------------
  const DASH = ['Welcome back,', 'Everything the console is tracking', 'Control Center']
  const PROVIDERS = ['Verify credentials, inspect documents']
  // Dashboard-exclusive copy must never bleed into another route's outlet.
  const routes = ['/providers', '/patients', '/services', '/bookings', '/finance']
  for (const route of routes) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'networkidle' })
    await page.waitForTimeout(400)
    const text = await page.locator('#main-content').innerText().catch(() => '')
    const found = DASH.filter((m) => text.includes(m))
    note(found.length === 0, `no dashboard leak on ${route}`, found.join(' | '))
  }
  // Sanity: the dashboard itself DOES render its own content, and no providers copy leaks in.
  await page.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(400)
  const dashText = await page.locator('#main-content').innerText().catch(() => '')
  note(DASH.some((m) => dashText.includes(m)), 'dashboard renders its own content')
  note(
    !PROVIDERS.some((m) => dashText.includes(m)),
    'no providers content on /dashboard',
  )

  // --- 1.1 / 1.2 URL-synced filters + real review link --------------------
  await page.goto(`${BASE}/providers?status=submitted`, { waitUntil: 'networkidle' })
  await page.waitForSelector('h1:has-text("Provider Applications")')
  const trigger = page.getByRole('combobox', { name: 'Filter by application status' })
  const triggerText = (await trigger.innerText()).trim()
  note(triggerText.includes('Submitted'), 'deep link restores status filter', triggerText)

  // change filter through the UI -> URL must update
  await trigger.click()
  await page.getByRole('option', { name: 'Approved' }).click()
  await page.waitForTimeout(300)
  note(page.url().includes('status=approved'), 'filter change writes to URL', page.url())

  // review action must be a real link (open-in-new-tab capable)
  await page.goto(`${BASE}/providers`, { waitUntil: 'networkidle' })
  await page.waitForSelector('h1:has-text("Provider Applications")')
  const anchors = page.locator('a[href^="/providers/"]')
  const anchorCount = await anchors.count()
  note(anchorCount > 0, 'review action is a real <a href>', `${anchorCount} anchor(s)`)

  if (anchorCount > 0) {
    const href = await anchors.first().getAttribute('href')
    await anchors.first().click()
    await page.waitForURL((u) => u.pathname.startsWith('/providers/'), { timeout: 10000 })
    note(page.url().endsWith(href), 'review link navigates to dedicated route', page.url())
    // back action returns to the list
    await page.getByRole('button', { name: /All applications/i }).click()
    await page.waitForURL((u) => u.pathname === '/providers', { timeout: 10000 })
    note(page.url().includes('/providers'), 'back action returns to list', page.url())

    // deep link + refresh survival
    const reviewUrl = `${BASE}${href}`
    await page.goto(reviewUrl, { waitUntil: 'networkidle' })
    await page.reload({ waitUntil: 'networkidle' })
    const h1 = await page.locator('h1').first().innerText()
    note(h1.includes('Provider Application Review'), 'review route survives refresh', h1)
  }

  // invalid id -> error state
  await page.goto(`${BASE}/providers/000000000000000000000000`, { waitUntil: 'networkidle' })
  await page.waitForTimeout(1500)
  const invalidText = await page.locator('main').innerText()
  note(
    /no application found|failed to load|not found|invalid/i.test(invalidText),
    'invalid review id shows an error state',
    invalidText.replace(/\s+/g, ' ').slice(0, 120),
  )

  await page.screenshot({ path: '.qa/providers-light.png', fullPage: true })

  const realLogs = logs.filter(
    (l) => !/Download the React DevTools/i.test(l),
  )
  console.log('\n--- console/network (providers run) ---')
  console.log(realLogs.length ? realLogs.join('\n') : '(clean)')
  note(realLogs.length === 0, 'console + network clean on providers run')

  await context.close()
}

const mode = process.argv[2] || 'providers'
const browser = await chromium.launch()
try {
  if (mode === 'providers') await runProviders(browser)
  else console.log('unknown mode', mode)
} finally {
  await browser.close()
}

console.log(`\n=== ${issues.length === 0 ? 'ALL CHECKS PASSED' : issues.length + ' CHECK(S) FAILED'} ===`)
if (issues.length) console.log(issues.map((i) => ' - ' + i).join('\n'))
process.exit(issues.length ? 1 : 0)
