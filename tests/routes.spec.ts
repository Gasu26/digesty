import { test, expect } from '@playwright/test';
import {
  SITE_NAV_ROUTES,
  EXTRA_ROUTES,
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
 * S7 — Routes: every listed public page responds 200 and has an h1.
 */
for (const { path, label } of SITE_NAV_ROUTES) {
  test(`site nav page ${path} (${label}) responds 200 and has h1`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('h1').first()).toContainText(label === 'Inicio' ? 'Digesty' : label);
  });
}

for (const path of EXTRA_ROUTES) {
  test(`extra page ${path} responds 200 and has h1`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  });
}

for (const path of ADMIN_SUBMODULES) {
  test(`admin submodule ${path} responds 200 and has h1`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  });
}

for (const path of CUENTA_SUBMODULES) {
  test(`cuenta submodule ${path} responds 200 and has h1`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('h1').first()).toBeVisible();
  });
}

/**
 * S7 — Header nav marks the current page with aria-current="page".
 */
for (const { path, label } of SITE_NAV_ROUTES) {
  const testFn = test;
  testFn(`site nav marks ${path} (${label}) as current`, async ({ page }) => {
    await page.goto(path);
    const currentLink = page.locator('.site-menu a[aria-current="page"]');
    await expect(currentLink).toHaveAttribute('href', path === '/' ? '/' : path);
    await expect(currentLink).toContainText(label);
  });
}

/**
 * S27 — Dashboard nav marks the current dashboard page with aria-current="page".
 * On mobile the sidebar is hidden off-canvas, so we assert presence rather than visibility.
 */
async function loginAs(page: import('@playwright/test').Page, email: string, password: string) {
  await page.goto('/login');
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('#login-form button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 10000 });
}

for (const path of DASHBOARD_ROUTES) {
  test(`dashboard nav marks ${path} as current`, async ({ page }) => {
    const isAdmin = path.startsWith('/admin');
    await loginAs(
      page,
      isAdmin ? 'caleb@digesty.example' : 'camila.vega@digesty.example',
      'Digesty2025!',
    );
    await page.goto(path);
    const currentLinks = page.locator(`a[href="${path}"][aria-current="page"]`);
    await expect.poll(() => currentLinks.count(), { timeout: 10000 }).toBeGreaterThanOrEqual(1);
  });
}

/**
 * S27 — Old /demo URLs redirect to the new /cuenta or /admin routes.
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
