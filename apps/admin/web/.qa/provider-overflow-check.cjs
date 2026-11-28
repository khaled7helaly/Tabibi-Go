const { chromium } = require('@playwright/test');

const BASE = 'http://localhost:5173';
const REVIEW = '/providers/6b0a4f4c6b8fa95c7a78bd3f';

async function login(page) {
  await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
  await page.locator('#email').fill('qa-admin@tabibigo.test');
  await page.locator('#password').fill('QaAdmin12345!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => !url.pathname.includes('/login'), { timeout: 20000 });
}

async function measure(page, width, path) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const overflow = [...document.querySelectorAll('body *')]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          tag: element.tagName.toLowerCase(),
          className: typeof element.className === 'string' ? element.className : '',
          text: (element.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 120),
          left: Math.round(rect.left * 10) / 10,
          right: Math.round(rect.right * 10) / 10,
          width: Math.round(rect.width * 10) / 10,
          position: style.position,
          overflowX: style.overflowX,
        };
      })
      .filter((item) => item.right > viewport + 1 || item.left < -1)
      .filter((item) => item.position !== 'fixed')
      .slice(0, 30);
    return {
      viewport,
      scrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      overflow,
    };
  });
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await login(page);

  for (const path of ['/providers', REVIEW]) {
    for (const width of [320, 375, 768, 1024, 1280, 1536]) {
      const result = await measure(page, width, path);
      console.log(JSON.stringify({ path, width, ...result }));
    }
  }

  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
