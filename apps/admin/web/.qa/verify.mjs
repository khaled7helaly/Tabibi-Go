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

  // Scope console/network assertions to the provider flow; the route scan above intentionally
  // visits unrelated modules and the initial signed-out session restore returns 401.
  logs.length = 0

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

  // review action must be a real same-tab React Router link
  await page.goto(`${BASE}/providers`, { waitUntil: 'networkidle' })
  await page.waitForSelector('h1:has-text("Provider Applications")')
  const anchors = page.locator('a[href^="/providers/"]')
  const anchorCount = await anchors.count()
  note(anchorCount > 0, 'review action is a real <a href>', `${anchorCount} anchor(s)`)
  const reviewLink = anchors.first()
  note((await reviewLink.getAttribute('target')) === null, 'review link stays in the same SPA tab')

  if (anchorCount > 0) {
    const href = await reviewLink.getAttribute('href')
    await reviewLink.click()
    await page.waitForURL((u) => u.pathname.startsWith('/providers/'), { timeout: 10000 })
    note(page.url().endsWith(href), 'review link navigates to dedicated route', page.url())
    // back action returns to the list
    await page.getByRole('link', { name: /Back to Providers/i }).click();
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

  const darkSwitch = page.getByRole('button', { name: 'Switch to dark theme' })
  if (await darkSwitch.count()) {
    await darkSwitch.click()
    note(await page.locator('html').evaluate((element) => element.classList.contains('dark')), 'dark theme applies')
    await page.goto(`${BASE}/providers`, { waitUntil: 'networkidle' })
    await page.screenshot({ path: '.qa/providers-dark.png', fullPage: true })
    const darkReviewLink = page.locator('a[href^="/providers/"]').first()
    if (await darkReviewLink.count()) {
      await darkReviewLink.click()
      await page.waitForURL((url) => url.pathname.startsWith('/providers/'), { timeout: 10000 })
      await page.screenshot({ path: '.qa/provider-review-dark.png', fullPage: true })
    }
    note(
      await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
      'provider review has no page overflow in dark theme',
    )
  } else {
    note(false, 'theme switch is available')
  }

  const expectedInvalidId = logs.some((l) =>
    l.includes('[http 404] GET') && l.includes('/provider-applications/000000000000000000000000'),
  )
  const realLogs = logs.filter(
    (l) =>
      !/Download the React DevTools/i.test(l) &&
      !(expectedInvalidId && l.includes('/provider-applications/000000000000000000000000')) &&
      !(expectedInvalidId && l.includes('Failed to load resource: the server responded with a status of 404')),
  )
  console.log('\n--- console/network (providers run) ---')
  console.log(realLogs.length ? realLogs.join('\n') : '(clean)')
  note(realLogs.length === 0, 'console + network clean on providers run')

  await context.close()
}

async function runCrossTabRefresh(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const first = await context.newPage()
  await login(first)
  await first.goto(`${BASE}/dashboard`, { waitUntil: 'networkidle' })
  const second = await context.newPage()

  let refreshRequests = 0
  const refreshStatuses = []
  for (const page of [first, second]) {
    page.on('response', (response) => {
      const request = response.request()
      const url = new URL(request.url())
      if (url.pathname === '/api/v1/auth/refresh' && request.method() === 'POST') {
        refreshStatuses.push(response.status())
      }
    })
    await page.route('**/api/v1/auth/refresh', async (route) => {
      if (route.request().method() === 'POST') {
        refreshRequests += 1
        if (refreshRequests === 1) await new Promise((resolve) => setTimeout(resolve, 1500))
      }
      await route.continue()
    })
  }

  // Both tabs start with the same HttpOnly cookie but no in-memory token or broadcast cache.
  // Their AuthGate session restores therefore race on the same rotating refresh token.
  await Promise.all([
    first.reload({ waitUntil: 'domcontentloaded' }),
    second.goto(`${BASE}/dashboard`, { waitUntil: 'domcontentloaded' }),
  ])
  await Promise.all([
    first.getByRole('heading', { name: /Welcome back,/ }).waitFor({ timeout: 20000 }),
    second.getByRole('heading', { name: /Welcome back,/ }).waitFor({ timeout: 20000 }),
  ])
  await first.waitForTimeout(750)

  note(refreshRequests === 1, 'simultaneous tab restores share one refresh request', `${refreshRequests} request(s)`)
  note(
    refreshStatuses.length === 1 && refreshStatuses[0] === 200,
    'shared refresh succeeds once',
    refreshStatuses.join(', '),
  )
  await Promise.all([
    first.unroute('**/api/v1/auth/refresh'),
    second.unroute('**/api/v1/auth/refresh'),
  ])

  // A later protected 401 in either tab should reuse the token broadcast by that successful refresh.
  const providerStatuses = new Map()
  const blocked = new Set()
  for (const page of [first, second]) {
    providerStatuses.set(page, [])
    page.on('response', (response) => {
      const request = response.request()
      const url = new URL(request.url())
      if (url.pathname === '/api/v1/provider-applications' && request.method() === 'GET') {
        providerStatuses.get(page).push(response.status())
      }
    })

    await page.route('**/api/v1/provider-applications**', async (route) => {
      const request = route.request()
      const url = new URL(request.url())
      if (
        request.method() === 'GET' &&
        url.pathname === '/api/v1/provider-applications' &&
        !blocked.has(page)
      ) {
        blocked.add(page)
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ status: 'fail', message: 'Controlled expired-token response' }),
        })
        return
      }
      await route.continue()
    })
  }

  await Promise.all([
    first.locator('#console-sidebar a[href="/providers"]').click(),
    second.locator('#console-sidebar a[href="/providers"]').click(),
  ])
  await Promise.all([
    first.getByRole('heading', { name: 'Provider Applications', exact: true }).waitFor({ timeout: 20000 }),
    second.getByRole('heading', { name: 'Provider Applications', exact: true }).waitFor({ timeout: 20000 }),
  ])
  await first.waitForTimeout(750)

  note(refreshRequests === 1, 'broadcast token reuse avoids a second rotation', `${refreshRequests} total request(s)`)
  for (const [index, page] of [first, second].entries()) {
    const statuses = providerStatuses.get(page)
    note(
      statuses[0] === 401 && statuses.at(-1) === 200,
      `tab ${index + 1} replays the protected request successfully`,
      statuses.join(' -> '),
    )
    note(!page.url().startsWith(`${BASE}/login`), `tab ${index + 1} stays authenticated`, page.url())
  }

  await context.close()
}

const mode = process.argv[2] || 'providers'
const browser = await chromium.launch()
try {
  if (mode === 'providers') await runProviders(browser)
  else if (mode === 'cross-tab-refresh') await runCrossTabRefresh(browser)
  else console.log('unknown mode', mode)
} finally {
  await browser.close()
}

console.log(`\n=== ${issues.length === 0 ? 'ALL CHECKS PASSED' : issues.length + ' CHECK(S) FAILED'} ===`)
if (issues.length) console.log(issues.map((i) => ' - ' + i).join('\n'))
process.exit(issues.length ? 1 : 0)
