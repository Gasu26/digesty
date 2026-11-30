import { test, expect, type Page } from '@playwright/test';
import { clearSiteData } from './helpers';

test.slow();

test.beforeEach(async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

const TEST_USER = {
  name: 'Luis Prueba',
  email: `luis.prueba.${Date.now()}@digesty.example`,
  phone: '+51 900 000 888',
  city: 'Arequipa',
  address: 'Av. Prueba 456',
  password: 'DigestyTest2025!',
};

async function registerAndLogin(page: Page) {
  await page.goto('/registro');
  await page.locator('input[name="name"]').fill(TEST_USER.name);
  await page.locator('input[name="email"]').fill(TEST_USER.email);
  await page.locator('input[name="password"]').fill(TEST_USER.password);
  await page.locator('input[name="phone"]').fill(TEST_USER.phone);
  await page.locator('button[data-go-step-2]').click();
  await page.locator('input[name="city"]').fill(TEST_USER.city);
  await page.locator('textarea[name="address"]').fill(TEST_USER.address);
  await page.locator('input[name="consent"]').check();
  await page.locator('#signup-form button[type="submit"]').click();
  await page.waitForURL('/cuenta', { timeout: 10000 });
}

async function addPolloAndCheckout(page: Page) {
  await page.goto('/almuerzos');
  const addPollo = page.locator('[data-dish-id="pollo-arroz-verduras"] [data-add-to-cart]');
  await expect(addPollo).toBeEnabled({ timeout: 15000 });
  await addPollo.click();
  await page.goto('/checkout');
  await page.locator('input[name="name"]').fill(TEST_USER.name);
  await page.locator('input[name="phone"]').fill(TEST_USER.phone);
  await page.locator('select[name="deliveryPoint"]').selectOption('Biblioteca central');
  await page.locator('[data-go-payment]').click();
  await page.locator('input[value="yape"]').check();
  await page.locator('[data-panel="yape"] input[name="operationCode"]').fill('12345678');
  await page.locator('[data-submit-payment]').click();
  await page.waitForURL(/pedido-confirmado/, { timeout: 10000 });
}

test('checkout order appears in /cuenta/pedidos and /admin/pedidos with correct total', async ({ page }) => {
  await registerAndLogin(page);
  await addPolloAndCheckout(page);

  const orderNumberEl = await page.locator('[data-order-number]').textContent();
  const orderNumber = orderNumberEl?.match(/DGT-\d{6}/)?.[0];
  expect(orderNumber).toMatch(/DGT-\d{6}/);

  await page.goto('/cuenta/pedidos');
  await expect(page.locator('main tbody')).toContainText(orderNumber ?? '');
  await expect(page.locator('main tbody')).toContainText('S/ 18.71');

  await page.goto('/login');
  await page.locator('input[name="email"]').fill('caleb@digesty.example');
  await page.locator('input[name="password"]').fill('Digesty2025!');
  await page.locator('#login-form button[type="submit"]').click();
  await page.waitForURL('/admin', { timeout: 10000 });

  await page.goto('/admin/pedidos');
  await expect(page.locator('main tbody')).toContainText(orderNumber ?? '');
  await expect(page.locator('main tbody')).toContainText('S/ 18.71');
});

test('order status advances over time', async ({ page }) => {
  await registerAndLogin(page);
  await page.evaluate(() => {
    (window as unknown as { __digesty?: { status?: { setStatusInterval: (ms: number) => void } } }).__digesty?.status?.setStatusInterval(1000);
    window.sessionStorage.setItem('__digesty-status-interval', '1000');
  });
  await addPolloAndCheckout(page);
  const orderNumberEl = await page.locator('[data-order-number]').textContent();
  const orderNumber = orderNumberEl?.match(/DGT-\d{6}/)?.[0];

  await page.goto('/cuenta/pedidos');
  await expect(page.locator('main tbody')).toContainText(orderNumber ?? '');
  const initialStatus = await page.locator('tbody tr:first-child td:nth-child(6)').textContent();
  expect(initialStatus).toBeTruthy();

  // Wait for the status to advance (1 s per step in test override).
  await page.waitForTimeout(2500);
  await page.reload();
  await expect(page.locator('main tbody')).toContainText(orderNumber ?? '');
  const laterStatus = await page.locator('tbody tr:first-child td:nth-child(6)').textContent();
  expect(laterStatus).not.toBe(initialStatus);
});

test('card data is never stored in IndexedDB/localStorage/sessionStorage', async ({ page }) => {
  await registerAndLogin(page);
  await page.goto('/almuerzos');
  const addPollo = page.locator('[data-dish-id="pollo-arroz-verduras"] [data-add-to-cart]');
  await expect(addPollo).toBeEnabled({ timeout: 15000 });
  await addPollo.click();
  await page.goto('/checkout');
  await page.locator('input[name="name"]').fill(TEST_USER.name);
  await page.locator('input[name="phone"]').fill(TEST_USER.phone);
  await page.locator('select[name="deliveryPoint"]').selectOption('Biblioteca central');
  await page.locator('[data-go-payment]').click();
  await page.locator('input[value="card"]').check();
  await page.locator('input[name="cardNumber"]').fill('4242424242424242');
  await page.locator('input[name="cardExpiry"]').fill('1230');
  await page.locator('input[name="cardCvv"]').fill('123');
  await page.locator('input[name="cardName"]').fill(TEST_USER.name);
  await page.locator('[data-submit-payment]').click();
  await page.waitForURL(/pedido-confirmado/, { timeout: 10000 });

  const sensitiveFound = await page.evaluate(() => {
    const sensitive = ['4242424242424242', '12/30', '123'];
    const allValues: unknown[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      allValues.push(localStorage.getItem(localStorage.key(i) ?? '') ?? '');
    }
    for (let i = 0; i < sessionStorage.length; i += 1) {
      allValues.push(sessionStorage.getItem(sessionStorage.key(i) ?? '') ?? '');
    }
    function collectValues(value: unknown) {
      if (value === null || value === undefined) return;
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        allValues.push(String(value));
        return;
      }
      if (Array.isArray(value)) {
        value.forEach(collectValues);
        return;
      }
      if (typeof value === 'object') {
        Object.values(value as Record<string, unknown>).forEach(collectValues);
      }
    }
    return new Promise<boolean>((resolve) => {
      const request = indexedDB.open('digesty-db', 1);
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction(['orders', 'users', 'profiles', 'sessions'], 'readonly');
        const checkStores = ['orders', 'users', 'profiles', 'sessions'] as const;
        let done = 0;
        let found = false;
        checkStores.forEach((name) => {
          const store = tx.objectStore(name);
          const getAll = store.getAll();
          getAll.onsuccess = () => {
            collectValues(getAll.result);
            done += 1;
            if (done === checkStores.length) {
              resolve(allValues.some((v) => sensitive.includes(String(v))));
            }
          };
        });
      };
      request.onerror = () => resolve(false);
    });
  });

  expect(sensitiveFound).toBe(false);
});

test('reset database clears registered users and orders', async ({ page }) => {
  await registerAndLogin(page);
  await addPolloAndCheckout(page);

  await page.goto('/cuenta/perfil');
  await page.locator('[data-reset-db]').click({ force: true });
  await expect(page.locator('[data-reset-feedback]')).toContainText('Datos reiniciados.');

  const usersCount = await page.evaluate(async () => {
    const db = await indexedDB.open('digesty-db', 1);
    await new Promise<void>((resolve, reject) => {
      db.onerror = () => reject(db.error);
      db.onsuccess = () => resolve();
    });
    const tx = db.result.transaction('users', 'readonly');
    const store = tx.objectStore('users');
    const request = store.getAll();
    return new Promise<number>((resolve, reject) => {
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result.length);
    });
  });

  // After reset, only seeded users remain (4 admins + 1 demo client = 5).
  expect(usersCount).toBe(5);
});
