import { test, expect } from '@playwright/test';
import { clearSiteData } from './helpers';

/**
 * S7 / S3 — Questionnaire + catalog: selecting allergens/conditions on /cuestionario
 * carries the answers to /almuerzos in the URL fragment (#...), without writing
 * profile data to sessionStorage/localStorage/cookies. Because URL fragments are
 * never sent to the server, the answers never leave the browser.
 * "Borrar mis respuestas" clears the fragment by navigating to /almuerzos without it.
 */
test.beforeEach(async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
});

test('privacy note states answers stay in the browser', async ({ page }) => {
  await page.goto('/cuestionario');
  const note = page.locator('.privacy-note');
  await expect(note).toContainText('Tus respuestas solo se usan en tu navegador');
  await expect(note).toContainText('Si inicias sesión, se guardan en tu cuenta');
});

test('selecting gluten hides gluten dishes via URL fragment and does not leak answers', async ({ page }) => {
  const requestUrls: string[] = [];
  page.on('request', (req) => requestUrls.push(req.url()));

  await page.goto('/cuestionario');

  const glutenCheckbox = page.locator('input[name="allergies"][value="Gluten"]');
  await glutenCheckbox.check();

  await page.locator('#digesty-questionnaire button[type="submit"]').click();
  await page.waitForURL('/almuerzos#**', { waitUntil: 'commit' });

  const url = new URL(page.url());
  expect(url.search).toBe('');
  const fragment = new URLSearchParams(url.hash.slice(1));
  expect(fragment.get('alergias')).toContain('Gluten');

  // The answers must never be present in any HTTP request URL.
  const answerPattern = /alergias|Gluten|condiciones|intolerancias|preferencias|evitar/i;
  expect(requestUrls.some((u) => answerPattern.test(u))).toBe(false);

  // Profile data must not be persisted in browser storage (cart/theme keys are allowed).
  const storageKeys = await page.evaluate(() => ({
    localStorage: Object.keys(localStorage),
    sessionStorage: Object.keys(sessionStorage),
  }));
  const allowedKeys = ['digesty-cart', 'digesty-cart-v2', 'digesty-theme'];
  expect(storageKeys.localStorage.every((k) => allowedKeys.includes(k))).toBe(true);
  expect(storageKeys.sessionStorage.every((k) => allowedKeys.includes(k))).toBe(true);

  const hiddenWarning = page.locator('[data-hidden-warning]');
  await expect(hiddenWarning).toBeVisible();
  await expect(hiddenWarning).toContainText('oculto');

  const hiddenCount = page.locator('[data-hidden-count]');
  await expect(hiddenCount).toContainText('1');

  // The tallarines dish contains gluten and should be hidden by default.
  await expect(page.locator('[data-dish-id="tallarines-zanahoria"]')).toBeHidden();

  // A non-gluten dish should still be visible.
  await expect(page.locator('[data-dish-id="pollo-arroz-verduras"]')).toBeVisible();
});

test('clearing answers navigates to catalog without fragment or query params', async ({ page }) => {
  await page.goto('/cuestionario');
  await page.locator('input[name="allergies"][value="Gluten"]').check();
  await page.locator('#digesty-questionnaire button[type="submit"]').click();
  await page.waitForURL('/almuerzos#**', { waitUntil: 'commit' });
  await expect(page.locator('[data-dish-id="tallarines-zanahoria"]')).toBeHidden();

  await page.goto('/cuestionario');
  await page.locator('#q-clear').click();
  await page.waitForURL('/almuerzos');

  const url = new URL(page.url());
  expect(url.search).toBe('');
  expect(url.hash).toBe('');
  await expect(page.locator('[data-hidden-warning]')).toBeHidden();
  await expect(page.locator('[data-dish-id="tallarines-zanahoria"]')).toBeVisible();
});

/**
 * S3 — Allergens are safety restrictions: when "Mostrar platos no seguros" reveals
 * dishes containing the visitor's allergens, those dishes are clearly marked not safe
 * and their "Agregar al pedido" button is disabled (with text explaining why).
 */
test('shown unsafe dishes are marked and have a disabled add button explaining why', async ({ page }) => {
  await page.goto('/cuestionario');
  await page.locator('input[name="allergies"][value="Gluten"]').check();
  await page.locator('#digesty-questionnaire button[type="submit"]').click();
  await page.waitForURL('/almuerzos#**', { waitUntil: 'commit' });

  await page.getByRole('button', { name: 'Mostrar platos no seguros' }).click();

  const unsafeDish = page.locator('[data-dish-id="tallarines-zanahoria"]');
  await expect(unsafeDish).toBeVisible();
  await expect(unsafeDish).toHaveClass(/is-shown-unsafe/);
  await expect(unsafeDish).toContainText('No seguro');

  const addButton = unsafeDish.locator('[data-add-to-cart]');
  await expect(addButton).toBeDisabled();
  await expect(addButton).toContainText('contiene');
  await expect(addButton).toContainText('Gluten');
});
