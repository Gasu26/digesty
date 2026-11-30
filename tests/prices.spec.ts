import { test, expect } from '@playwright/test';

/**
 * S7 / S9 — Prices: /planes shows the three plan totals converted to soles,
 * the per-lunch prices, and the savings amounts.
 */
test('/planes shows totals, per-lunch prices and savings in soles', async ({ page }) => {
  await page.goto('/planes');

  const body = page.locator('body');
  // Totals
  await expect(body).toContainText('S/ 18.30');
  await expect(body).toContainText('S/ 81.45');
  await expect(body).toContainText('S/ 244.91');

  // Per-lunch prices
  await expect(body).toContainText('S/ 16.28');
  await expect(body).toContainText('S/ 15.30');

  // Savings
  await expect(body).toContainText('S/ 6.00');
  await expect(body).toContainText('S/ 34.99');
});
