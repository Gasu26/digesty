import { test, expect } from '@playwright/test';
import {
  ADMIN_SUBMODULES,
  CUENTA_SUBMODULES,
  OLD_DEMO_ROUTES,
} from './helpers';

const DASHBOARD_ROUTES = [
  '/cuenta',
  '/admin',
  ...ADMIN_SUBMODULES,
  ...CUENTA_SUBMODULES,
];

/**
 * S27 — Every dashboard sidebar link responds 200 with an h1.
 */
for (const path of ['/admin', ...ADMIN_SUBMODULES]) {
  test(`admin sidebar link ${path} responds 200 and has h1`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  });
}

for (const path of ['/cuenta', ...CUENTA_SUBMODULES]) {
  test(`cuenta sidebar link ${path} responds 200 and has h1`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  });
}

/**
 * S27 — Old /demo routes redirect away from /demo.
 */
for (const path of OLD_DEMO_ROUTES) {
  test(`legacy demo route ${path} redirects`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBeLessThan(400);
    await page.waitForURL((url) => !url.pathname.startsWith('/demo'), { timeout: 5000 });
    const url = new URL(page.url());
    expect(url.pathname).not.toMatch(/^\/demo/);
  });
}

/**
 * S27 — Dashboard submit buttons are disabled when JavaScript is off.
 */
for (const path of DASHBOARD_ROUTES) {
  test(`dashboard submit buttons disabled with JS off on ${path}`, async ({ baseURL }) => {
    const response = await fetch(`${baseURL}${path}`);
    const html = await response.text();
    const bodyMatch = html.match(/<main[^>]*class="[^"]*dashboard-main[^"]*"[^>]*>([\s\S]*?)<\/main>/i);
    const mainHtml = bodyMatch ? bodyMatch[1] : '';
    const submitButtonMatches = mainHtml.match(/<button[^>]*type=["']submit["'][^>]*>/gi) ?? [];
    for (const buttonTag of submitButtonMatches) {
      expect(
        buttonTag,
        `submit button without disabled on ${path}: ${buttonTag}`,
      ).toMatch(/\sdisabled[\s>=]/i);
    }
  });
}

/**
 * S27 — Dashboard pages do not scroll horizontally on mobile.
 */
test('mobile /cuenta and /admin do not scroll horizontally', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'Mobile-only test');

  for (const path of ['/cuenta', '/admin']) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  }
});
