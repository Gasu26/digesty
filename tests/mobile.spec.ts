import { test, expect } from '@playwright/test';

/**
 * S11 — Mobile: header collapses to the drawer trigger, drawer opens from the
 * side and navigates.
 */
test('mobile header drawer opens, closes with the close button and navigates', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile-only test');

  await page.goto('/');

  const drawer = page.locator('#site-drawer');
  const trigger = page.locator('[data-drawer-trigger="site-drawer"]');
  await expect(trigger).toBeVisible();
  await expect(drawer).toHaveAttribute('role', 'dialog');

  await trigger.click();
  await expect(drawer).toBeVisible();

  // Wait for the slide-in animation to settle before interacting with the
  // close button inside the moving panel.
  await page.waitForTimeout(400);

  const closeButton = drawer.locator('[data-drawer-close="site-drawer"]');
  await expect(closeButton).toBeVisible();
  await closeButton.click();
  await expect(drawer).toBeHidden();

  await trigger.click();
  await expect(drawer).toBeVisible();
  await page.waitForTimeout(400);

  const almuerzosLink = drawer.locator('a[href="/almuerzos"]');
  await almuerzosLink.click();

  await expect(page).toHaveURL('/almuerzos');
  await expect(page.locator('h1').first()).toBeVisible();
  await expect(drawer).toBeHidden();
});

test('mobile pages do not scroll horizontally', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile-only test');

  for (const path of ['/', '/almuerzos', '/planes', '/inversores', '/carrito']) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  }
});
