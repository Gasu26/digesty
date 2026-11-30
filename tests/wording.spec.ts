import { test, expect } from '@playwright/test';
import { clearSiteData, SITE_NAV_ROUTES, ADMIN_SUBMODULES, CUENTA_SUBMODULES } from './helpers';

const FORBIDDEN_WORDS = /\b(demos?|simulaci[oó]n(es)?|simulad[oa]s?|fictici[oa]s?|de ejemplo|no es IA)\b/i;
const ACADEMIC_NOTE = /borrador académico|proyecto universitario/i;

const PUBLIC_ROUTES = [
  ...SITE_NAV_ROUTES.map((r) => r.path),
  '/cuestionario',
  '/carrito',
  '/registro',
  '/login',
  '/terminos',
  '/privacidad',
];

async function getVisibleText(page: import('@playwright/test').Page): Promise<string> {
  return page.locator('body').innerText();
}

function assertNoForbiddenWording(text: string, path: string) {
  const match = text.match(FORBIDDEN_WORDS);
  expect(
    match,
    `Forbidden demo/simulation wording found on ${path}: "${match?.[0]}"`,
  ).toBeNull();
}

test.beforeEach(async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
});

test.describe('public pages look live', () => {
  for (const path of PUBLIC_ROUTES) {
    test(`${path} has no demo wording`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const text = await getVisibleText(page);
      assertNoForbiddenWording(text, path);
    });
  }

  test('academic note appears only on /terminos', async ({ page }) => {
    for (const path of PUBLIC_ROUTES) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const text = await getVisibleText(page);
      const hasNote = ACADEMIC_NOTE.test(text);
      if (path === '/terminos') {
        expect(hasNote, `Academic note missing on ${path}`).toBe(true);
      } else {
        expect(
          hasNote,
          `Academic note should not appear on ${path}`,
        ).toBe(false);
      }
    }
  });
});

test.describe('logged-in /cuenta pages look live', () => {
  const TEST_USER = {
    name: 'Ana Prueba',
    email: `ana.wording.${Date.now()}@digesty.example`,
    phone: '+51 900 000 999',
    city: 'Arequipa',
    address: 'Calle Prueba 123',
    password: 'DigestyTest2025!',
  };

  test.beforeEach(async ({ page }) => {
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
  });

  for (const path of ['/cuenta', ...CUENTA_SUBMODULES]) {
    test(`${path} has no demo wording`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const text = await getVisibleText(page);
      assertNoForbiddenWording(text, path);
      expect(ACADEMIC_NOTE.test(text), `Academic note should not appear on ${path}`).toBe(false);
    });
  }
});

test.describe('admin /admin pages look live', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[name="email"]').fill('caleb@digesty.example');
    await page.locator('input[name="password"]').fill('Digesty2025!');
    await page.locator('#login-form button[type="submit"]').click();
    await page.waitForURL('/admin', { timeout: 10000 });
  });

  for (const path of ['/admin', ...ADMIN_SUBMODULES]) {
    test(`${path} has no demo wording`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const text = await getVisibleText(page);
      assertNoForbiddenWording(text, path);
      expect(ACADEMIC_NOTE.test(text), `Academic note should not appear on ${path}`).toBe(false);
    });
  }
});

test.describe('login redirect stays internal', () => {
  test('next=https://evil.example is ignored and redirects to /cuenta', async ({ page }) => {
    await page.goto('/login?next=https%3A%2F%2Fevil.example');
    await page.locator('input[name="email"]').fill('caleb@digesty.example');
    await page.locator('input[name="password"]').fill('Digesty2025!');
    await page.locator('#login-form button[type="submit"]').click();
    await page.waitForURL('/admin', { timeout: 10000 });
    const url = new URL(page.url());
    expect(url.hostname).toBe('localhost');
    expect(url.pathname).not.toMatch(/^\/https/);
    expect(url.pathname).not.toContain('evil');
  });

  test('next=/cuenta/pedidos is honored for regular users', async ({ page }) => {
    const TEST_USER = {
      name: 'Luis Prueba',
      email: `luis.wording.${Date.now()}@digesty.example`,
      phone: '+51 900 000 998',
      city: 'Arequipa',
      address: 'Calle Prueba 456',
      password: 'DigestyTest2025!',
    };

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

    await page.goto('/login?next=%2Fcuenta%2Fpedidos');
    await page.locator('input[name="email"]').fill(TEST_USER.email);
    await page.locator('input[name="password"]').fill(TEST_USER.password);
    await page.locator('#login-form button[type="submit"]').click();
    await page.waitForURL('/cuenta/pedidos', { timeout: 10000 });
    expect(new URL(page.url()).pathname).toBe('/cuenta/pedidos');
  });
});

test.describe('login ignores external next targets for regular users', () => {
  for (const next of ['https://evil.example', '//evil.example', '/\\evil.example']) {
    test(`next=${next} keeps the client on /cuenta`, async ({ page }) => {
      await page.goto(`/login?next=${encodeURIComponent(next)}`);
      await page.locator('input[name="email"]').fill('camila.vega@digesty.example');
      await page.locator('input[name="password"]').fill('Digesty2025!');
      await page.locator('#login-form button[type="submit"]').click();
      await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 10000 });
      const url = new URL(page.url());
      expect(url.hostname).toBe('localhost');
      expect(url.pathname.replace(/\/$/, '')).toBe('/cuenta');
    });
  }
});
