import { test, expect } from '@playwright/test';
import { clearSiteData } from './helpers';

test.slow();

test.beforeEach(async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
});

const TEST_USER = {
  name: 'Ana Prueba',
  email: `ana.prueba.${Date.now()}@digesty.example`,
  phone: '+51 900 000 999',
  city: 'Arequipa',
  address: 'Calle Prueba 123',
  password: 'DigestyTest2025!',
};

async function register(page: import('@playwright/test').Page) {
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

test('registration creates account and redirects to /cuenta showing the name', async ({ page }) => {
  await register(page);
  await expect(page.locator('main h1')).toContainText(TEST_USER.name);
});

test('password is not stored in clear text in IndexedDB', async ({ page }) => {
  await register(page);
  const stored = await page.evaluate(async (email) => {
    const db = await indexedDB.open('digesty-db', 1);
    await new Promise<void>((resolve, reject) => {
      db.onerror = () => reject(db.error);
      db.onsuccess = () => resolve();
    });
    const tx = db.result.transaction('users', 'readonly');
    const store = tx.objectStore('users');
    const index = store.index('email');
    const request = index.get(email);
    return new Promise((resolve, reject) => {
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }, TEST_USER.email);

  expect(stored).toBeTruthy();
  const user = stored as Record<string, string>;
  expect(user.passwordHash).toBeDefined();
  expect(user.passwordHash).not.toContain(TEST_USER.password);
  expect(user.salt).toBeDefined();
});

test('logout removes session and redirects to home', async ({ page }) => {
  await register(page);
  await page.evaluate(async () => {
    try {
      await (window as unknown as { __digesty?: { session?: { logout: () => Promise<void> } } }).__digesty?.session?.logout();
    } catch {
      // logout() throws after navigation; ignore.
    }
  });
  await page.waitForURL('/', { timeout: 10000 });
  await expect(page.locator('main h1')).toBeVisible();
  const token = await page.evaluate(() => {
    return localStorage.getItem('digesty-session-token') ?? sessionStorage.getItem('digesty-session-token');
  });
  expect(token).toBeNull();
});

test('login with wrong password fails', async ({ page }) => {
  await register(page);
  await page.goto('/login');
  await page.locator('input[name="email"]').fill(TEST_USER.email);
  await page.locator('input[name="password"]').fill('wrong-password-123');
  await page.locator('#login-form button[type="submit"]').click();
  await expect(page.locator('.auth-status--error')).toContainText('incorrectos');
});

test('/cuenta without session redirects to /login', async ({ page }) => {
  await page.goto('/cuenta');
  await page.waitForURL('/login?next=%2Fcuenta', { timeout: 10000 });
  await expect(page.locator('h2.auth-title')).toContainText('Inicia sesión');
});

test('admin login redirects to /admin', async ({ page }) => {
  await page.goto('/login');
  await page.locator('input[name="email"]').fill('caleb@digesty.example');
  await page.locator('input[name="password"]').fill('Digesty2025!');
  await page.locator('#login-form button[type="submit"]').click();
  await page.waitForURL('/admin', { timeout: 10000 });
  await expect(page.locator('main h1')).toContainText('Panel de administración');
});
