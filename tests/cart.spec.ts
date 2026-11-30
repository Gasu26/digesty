import { test, expect } from '@playwright/test';
import { clearSiteData } from './helpers';

/**
 * S13 — Realistic cart: items, exact cents subtotal in S/, delivery block,
 * continue to checkout, no demo labels.
 */
test.setTimeout(60000);

test.beforeEach(async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
});

test('add dish and plan updates badge and cart summary', async ({ page }) => {
  await page.goto('/almuerzos');

  const addPollo = page.locator('[data-dish-id="pollo-arroz-verduras"] [data-add-to-cart]');
  await expect(addPollo).toBeEnabled({ timeout: 15000 });
  await addPollo.click();

  const badge = page.locator('.cart-link [data-cart-count]');
  await expect(badge).toBeVisible();
  await expect(badge).toHaveText('1');

  await page.goto('/planes');
  const addMonthly = page.locator('[data-plan-id="monthly"] [data-add-to-cart]');
  await expect(addMonthly).toBeEnabled({ timeout: 15000 });
  await addMonthly.click();

  await expect(badge).toHaveText('2');

  await page.goto('/carrito');
  await expect(page.locator('[data-cart-content]')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('[data-cart-items]')).toContainText('Pollo al vapor con arroz y verduras');
  await expect(page.locator('[data-cart-items]')).toContainText('Mensual');

  const subtotal = page.locator('[data-cart-subtotal]');
  await expect(subtotal).toContainText('S/');
  await expect(subtotal).toHaveText(/S\/\s*\d+[.,]?\d*/);
});

test('unavailable dish add button is disabled', async ({ page }) => {
  await page.goto('/almuerzos');
  const unavailableButton = page.locator('[data-dish-id="crema-zapallo"] [data-add-to-cart]');
  await expect(unavailableButton).toBeDisabled();
  await expect(unavailableButton).toContainText('No disponible');
});

test('pre-cents USD-float cart migrates to soles cents and removes old key', async ({ page }) => {
  await page.goto('/almuerzos');
  const oldItem = {
    id: 'pollo-arroz-verduras',
    name: 'Pollo al vapor con arroz y verduras',
    price: 4.99,
    quantity: 1,
    type: 'dish',
  };
  await page.evaluate(
    (item) => localStorage.setItem('digesty-cart', JSON.stringify({ items: [item], updatedAt: Date.now() })),
    oldItem,
  );

  await page.goto('/carrito');
  await expect(page.locator('[data-cart-subtotal]')).toContainText('S/ 18.71', { timeout: 15000 });
  const oldKeyExists = await page.evaluate(() => localStorage.getItem('digesty-cart') !== null);
  expect(oldKeyExists).toBe(false);
});

test('cart page has no demo text and links to checkout', async ({ page }) => {
  await page.goto('/almuerzos');
  await page.locator('[data-dish-id="pollo-arroz-verduras"] [data-add-to-cart]').click();

  await page.goto('/carrito');

  const mainText = await page.locator('main').textContent();
  expect(mainText?.toLowerCase()).not.toContain('demo');
  expect(mainText?.toLowerCase()).not.toContain('demostración');

  const goCheckout = page.locator('[data-go-checkout]');
  await expect(goCheckout).toBeVisible();
  await expect(goCheckout).toHaveAttribute('href', '/checkout');
});

/** S23 — Quantity and remove controls are real styled buttons with accessible names. */
test('quantity and remove controls are styled buttons with accessible names', async ({ page }) => {
  await page.goto('/almuerzos');
  await page.locator('[data-dish-id="pollo-arroz-verduras"] [data-add-to-cart]').click();

  await page.goto('/carrito');
  await expect(page.locator('[data-cart-content]')).toBeVisible({ timeout: 15000 });

  const dishName = 'Pollo al vapor con arroz y verduras';
  const decrease = page.getByRole('button', { name: `Quitar uno de ${dishName}` });
  const increase = page.getByRole('button', { name: `Agregar uno de ${dishName}` });
  const remove = page.getByRole('button', { name: `Eliminar ${dishName}` });

  await expect(decrease).toBeVisible();
  await expect(increase).toBeVisible();
  await expect(remove).toBeVisible();

  // Outline icon buttons should show a visible border.
  await expect(decrease).toHaveClass(/border/);
  await expect(increase).toHaveClass(/border/);
  await expect(remove).toHaveClass(/border/);

  await increase.click();
  await expect(page.locator('[data-cart-items]')).toContainText('2');

  await decrease.click();
  await expect(page.locator('[data-cart-items]')).toContainText('1');

  await remove.click();
  await expect(page.locator('[data-cart-empty]')).toBeVisible();
});

/**
 * S4 — Cart rounding: line totals are computed in soles cents and the subtotal
 * is the exact integer sum. Adding "Pollo al vapor con arroz y verduras" and the
 * Mensual plan must display S/ 263.62.
 */
test('cart subtotal equals exact sum of rounded line totals', async ({ page }) => {
  await page.goto('/almuerzos');
  await page.locator('[data-dish-id="pollo-arroz-verduras"] [data-add-to-cart]').click();

  await page.goto('/planes');
  await page.locator('[data-plan-id="monthly"] [data-add-to-cart]').click();

  await page.goto('/carrito');
  await expect(page.locator('[data-cart-content]')).toBeVisible({ timeout: 15000 });

  const linePriceTexts = await page.locator('.cart-item-price').allTextContents();
  const subtotalText = await page.locator('[data-cart-subtotal]').textContent();

  const parseCents = (text: string) => {
    const normalized = text.replace('S/', '').replace(',', '.').trim();
    return Math.round(parseFloat(normalized) * 100);
  };

  const sumCents = linePriceTexts.map(parseCents).reduce((a, b) => a + b, 0);
  const subtotalCents = parseCents(subtotalText ?? '0');

  expect(subtotalCents).toBe(sumCents);
  expect(subtotalText).toContain('S/ 263.62');
});
