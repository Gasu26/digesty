import { test, expect } from '@playwright/test';
import { clearSiteData, SITE_NAV_ROUTES, EXTRA_ROUTES } from './helpers';

/**
 * S14 — Photos: every dish on /almuerzos shows a loaded image with a non-empty
 * alt; no "próximamente" placeholder text appears on any public page.
 */

const PUBLIC_ROUTES = [
  ...SITE_NAV_ROUTES.map((r) => r.path),
  ...EXTRA_ROUTES.filter((r) => !r.startsWith('/demo')),
];

test('every dish card shows a loaded image with non-empty alt', async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
  await page.goto('/almuerzos');

  const dishes = await page.locator('[data-dish-grid] .dish').all();
  expect(dishes.length).toBeGreaterThan(0);

  for (const dish of dishes) {
    const img = dish.locator('img');
    await img.scrollIntoViewIfNeeded();
    await expect(img).toBeVisible();

    const alt = await img.getAttribute('alt');
    expect(alt).toBeTruthy();
    expect(alt?.trim().length).toBeGreaterThan(0);

    await expect
      .poll(async () => img.evaluate((el: HTMLImageElement) => el.naturalWidth))
      .toBeGreaterThan(0);
  }
});

test('no proximamente placeholder text on public pages', async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);

  for (const route of PUBLIC_ROUTES) {
    await page.goto(route);
    const bodyText = await page.locator('body').textContent();
    expect(bodyText?.toLowerCase()).not.toContain('próximamente');
    expect(bodyText?.toLowerCase()).not.toContain('proximamente');
  }
});
