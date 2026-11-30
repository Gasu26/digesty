import { test, expect, type Page } from '@playwright/test';
import { clearSiteData } from './helpers';

/**
 * S13 — Realistic checkout simulation: contact/delivery, payment method UIs,
 * processing state, order confirmation, no demo text, card data never stored.
 */
test.setTimeout(60000);

test.beforeEach(async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

const CART_KEY = 'digesty-cart-v2';
const THEME_KEY = 'digesty-theme';

interface StorageWrite {
  key: string;
  value: string;
}

async function installStorageObserver(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __storageWrites: StorageWrite[] }).__storageWrites = [];
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      (window as unknown as { __storageWrites: StorageWrite[] }).__storageWrites.push({
        key,
        value,
      });
      return original.call(this, key, value);
    };
  });
}

async function getStorageWrites(page: Page): Promise<StorageWrite[]> {
  return page.evaluate(
    () => (window as unknown as { __storageWrites: StorageWrite[] }).__storageWrites,
  );
}

async function submitAndWaitForConfirmation(page: Page) {
  await page.locator('[data-submit-payment]').click();
  await page.waitForURL(/pedido-confirmado/, { timeout: 10000 });
}

async function addPolloAndStartCheckout(page: Page) {
  await page.goto('/almuerzos');
  const addPollo = page.locator('[data-dish-id="pollo-arroz-verduras"] [data-add-to-cart]');
  await expect(addPollo).toBeEnabled({ timeout: 15000 });
  await addPollo.click();
  await page.goto('/checkout');
  await page.locator('input[name="name"]').fill('Ana Pérez');
  await page.locator('input[name="phone"]').fill('+51 900 000 000');
  await page.locator('select[name="deliveryPoint"]').selectOption('Biblioteca central');
  await page.locator('[data-go-payment]').click();
}

function assertNoSensitiveDataInStorage(writes: StorageWrite[]) {
  const keys = writes.map((w) => w.key);
  const values = writes.map((w) => w.value).join('\n');

  // Only the cart (and optionally the theme toggle) may be written.
  expect(keys.every((k) => k === CART_KEY || k === THEME_KEY)).toBe(true);

  // Customer and payment data must never reach storage.
  expect(values).not.toContain('4242');
  expect(values).not.toContain('1230');
  expect(values).not.toContain('Ana Pérez');
  expect(values).not.toContain('+51 900 000 000');
}

function confirmationFragment(page: Page) {
  const url = new URL(page.url());
  return { url, fragment: new URLSearchParams(url.hash.slice(1)) };
}

test('card payment with valid Luhn number completes order', async ({ page }) => {
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="card"]').check();
  await page.locator('input[name="cardNumber"]').fill('4242424242424242');
  await page.locator('input[name="cardExpiry"]').fill('1230');
  await page.locator('input[name="cardCvv"]').fill('123');
  await page.locator('input[name="cardName"]').fill('Ana Pérez');
  await submitAndWaitForConfirmation(page);

  await expect(page.locator('[data-confirmation-title]')).toContainText('¡Pago realizado!');
  await expect(page.locator('[data-order-number]')).toContainText('DGT-');
  await expect(page.locator('[data-order-total]')).toContainText('S/ 18.71');
  await expect(page.locator('[data-order-tracker]')).toContainText('Pago confirmado');

  await page.goto('/carrito');
  await expect(page.locator('[data-cart-empty]')).toBeVisible();
});

test('Yape payment with operation code completes order', async ({ page }) => {
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="yape"]').check();
  await page.locator('[data-panel="yape"] input[name="operationCode"]').fill('12345678');
  await submitAndWaitForConfirmation(page);

  await expect(page.locator('[data-confirmation-title]')).toContainText('¡Pago realizado!');
  await expect(page.locator('[data-order-number]')).toContainText('DGT-');
  await expect(page.locator('[data-order-tracker]')).toContainText('Pago confirmado');
});

test('invalid card number shows error and does not proceed', async ({ page }) => {
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="card"]').check();
  await page.locator('input[name="cardNumber"]').fill('4242424242424241');
  await page.locator('input[name="cardExpiry"]').fill('1230');
  await page.locator('input[name="cardCvv"]').fill('123');
  await page.locator('input[name="cardName"]').fill('Ana Pérez');
  await page.locator('[data-submit-payment]').click();

  await expect(page.locator('[data-payment-error]')).toContainText('tarjeta');
  await expect(page).toHaveURL(/checkout/);
});

test('invalid CVV with non-digit characters shows error and stays on checkout', async ({ page }) => {
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="card"]').check();
  await page.locator('input[name="cardNumber"]').fill('4242424242424242');
  await page.locator('input[name="cardExpiry"]').fill('1230');
  await page.locator('input[name="cardCvv"]').fill('12a3');
  await page.locator('input[name="cardName"]').fill('Ana Pérez');
  await page.locator('[data-submit-payment]').click();

  await expect(page.locator('[data-payment-error]')).toContainText('seguridad');
  await expect(page).toHaveURL(/checkout/);
});

test('cash on delivery shows confirmed-order message', async ({ page }) => {
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="cash"]').check();
  await page.locator('input[name="cashAmount"]').fill('50.00');
  await submitAndWaitForConfirmation(page);

  await expect(page.locator('[data-confirmation-title]')).toContainText('¡Pedido confirmado!');
  await expect(page.locator('[data-confirmation-subtitle]')).toContainText('Pagarás al recibir');
});

test('cart is empty after completing checkout', async ({ page }) => {
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="yape"]').check();
  await page.locator('[data-panel="yape"] input[name="operationCode"]').fill('87654321');
  await submitAndWaitForConfirmation(page);

  await expect(page.locator('[data-confirmation-title]')).toBeVisible();

  await page.goto('/carrito');
  await expect(page.locator('[data-cart-empty]')).toBeVisible();
});

test('no demo text appears on cart, checkout or confirmation pages', async ({ page }) => {
  await page.goto('/carrito');
  expect((await page.locator('main').textContent())?.toLowerCase()).not.toContain('demo');

  await page.goto('/checkout');
  expect((await page.locator('main').textContent())?.toLowerCase()).not.toContain('demo');

  await page.goto('/pedido-confirmado');
  expect((await page.locator('main').textContent())?.toLowerCase()).not.toContain('demo');
});

test('checkout submit button is disabled without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/checkout');
  await expect(page.locator('#checkout-form button[type="submit"]')).toBeDisabled();
  await context.close();
});

test('card payment writes only cart/theme keys and no personal data', async ({ page }) => {
  await installStorageObserver(page);
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="card"]').check();
  await page.locator('input[name="cardNumber"]').fill('4242424242424242');
  await page.locator('input[name="cardExpiry"]').fill('1230');
  await page.locator('input[name="cardCvv"]').fill('123');
  await page.locator('input[name="cardName"]').fill('Ana Pérez');
  await submitAndWaitForConfirmation(page);

  await expect(page.locator('[data-confirmation-title]')).toContainText('¡Pago realizado!');
  assertNoSensitiveDataInStorage(await getStorageWrites(page));
});

test('Yape payment writes only cart/theme keys and no personal data', async ({ page }) => {
  await installStorageObserver(page);
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="yape"]').check();
  await page.locator('[data-panel="yape"] input[name="operationCode"]').fill('12345678');
  await submitAndWaitForConfirmation(page);

  await expect(page.locator('[data-confirmation-title]')).toContainText('¡Pago realizado!');
  assertNoSensitiveDataInStorage(await getStorageWrites(page));
});

test('cash payment writes only cart/theme keys and no personal data', async ({ page }) => {
  await installStorageObserver(page);
  await addPolloAndStartCheckout(page);

  await page.locator('input[value="cash"]').check();
  await page.locator('input[name="cashAmount"]').fill('50.00');
  await submitAndWaitForConfirmation(page);

  await expect(page.locator('[data-confirmation-title]')).toContainText('¡Pedido confirmado!');
  assertNoSensitiveDataInStorage(await getStorageWrites(page));
});

test('confirmation fragment contains only allowed keys and no personal data', async ({ page }) => {
  const requestUrls: string[] = [];
  page.on('request', (req) => requestUrls.push(req.url()));

  await addPolloAndStartCheckout(page);

  await page.locator('input[value="yape"]').check();
  await page.locator('[data-panel="yape"] input[name="operationCode"]').fill('12345678');
  await submitAndWaitForConfirmation(page);

  const { url, fragment } = confirmationFragment(page);
  expect(url.search).toBe('');

  const allowedKeys = ['orden', 'items', 'total', 'entrega', 'pago', 'estado'];
  expect(Array.from(fragment.keys()).every((k) => allowedKeys.includes(k))).toBe(true);
  expect(fragment.get('orden')).toMatch(/^DGT-\d{6}$/);
  expect(fragment.get('estado')).toMatch(/^(paid|confirmed)$/);
  expect(fragment.get('items')).toContain('Pollo');

  const fragmentText = url.hash.toLowerCase();
  expect(fragmentText).not.toContain('ana pérez');
  expect(fragmentText).not.toContain('+51 900 000 000');
  expect(fragmentText).not.toContain('4242');
  expect(fragmentText).not.toContain('1230');
  expect(fragmentText).not.toContain('cardcvv');

  const allUrls = requestUrls.join('\n').toLowerCase();
  expect(allUrls).not.toContain('ana pérez');
  expect(allUrls).not.toContain('+51 900 000 000');
  expect(allUrls).not.toContain('4242');
  expect(allUrls).not.toContain('1230');
});

test('confirmation page without order data shows empty state linking to almuerzos', async ({
  page,
}) => {
  await page.goto('/pedido-confirmado');

  await expect(page.locator('[data-confirmation]')).toBeHidden();
  await expect(page.locator('[data-confirmation-empty]')).toBeVisible();

  const link = page.locator('[data-confirmation-empty] a');
  await expect(link).toContainText('Ver almuerzos');
  await expect(link).toHaveAttribute('href', '/almuerzos');
});

test('card details never appear in the confirmation URL, storage or any request URL', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));
  await addPolloAndStartCheckout(page);
  await page.locator('input[value="card"]').check();
  await page.locator('input[name="cardNumber"]').fill('4242424242424242');
  await page.locator('input[name="cardExpiry"]').fill('1230');
  await page.locator('input[name="cardCvv"]').fill('987');
  await page.locator('input[name="cardName"]').fill('Ana Pérez');
  await submitAndWaitForConfirmation(page);

  const url = new URL(page.url());
  expect(url.search).toBe('');
  const typedCardValues = ['4242424242424242', '4242 4242 4242 4242', '12/30', '1230', '987', 'Ana Pérez', 'Ana%20P'];
  const stored = await page.evaluate(() =>
    JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }),
  );
  for (const value of typedCardValues) {
    expect(url.href, `URL contains ${value}`).not.toContain(value);
    expect(stored, `storage contains ${value}`).not.toContain(value);
    expect(requested.some((r) => r.includes(value)), `a request URL contains ${value}`).toBe(false);
  }
});
