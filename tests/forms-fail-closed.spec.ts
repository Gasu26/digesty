import { test, expect } from '@playwright/test';

/**
 * S7 / phase-1 rules — Forms fail closed: with JavaScript disabled, submit buttons
 * on /contacto, /registro, /login and /cuestionario are disabled.
 */
test('submit buttons are disabled without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();

  await page.goto('/contacto');
  await expect(page.locator('#order-form button[type="submit"]')).toBeDisabled();

  await page.goto('/registro');
  await expect(page.locator('#signup-form button[type="submit"]')).toBeDisabled();

  await page.goto('/login');
  await expect(page.locator('#login-form button[type="submit"]')).toBeDisabled();

  await page.goto('/cuestionario');
  await expect(page.locator('#digesty-questionnaire button[type="submit"]')).toBeDisabled();

  await context.close();
});
