import { test, expect } from '@playwright/test';
import { clearSiteData } from './helpers';

/**
 * S18 — Desktop hero copy is centered/balanced, not stuck to the right edge,
 * across common large viewports.
 */
test('desktop hero copy is centered at 1280, 1440 and 1920', async ({ page, isMobile }) => {
  test.skip(!!isMobile, 'Desktop-only test');

  await page.goto('/');
  const heroInner = page.locator('.hero-inner');
  await expect(heroInner).toBeVisible();

  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(100);

    const copy = page.locator('.hero-copy');
    const align = await copy.evaluate((el) => window.getComputedStyle(el).textAlign);
    expect(align, `hero copy text-align at ${width}px`).toBe('center');

    const box = await heroInner.boundingBox();
    expect(box).not.toBeNull();
    const viewportCenter = width / 2;
    const heroCenter = box!.x + box!.width / 2;
    const offset = Math.abs(heroCenter - viewportCenter);
    expect(offset, `hero container center offset at ${width}px`).toBeLessThanOrEqual(2);
  }
});

/**
 * S19 — Site-wide text/image selection and image dragging are disabled;
 * form fields and contenteditable stay selectable/editable.
 */
test('drag over hero text leaves an empty selection', async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
  await page.goto('/');

  const heading = page.locator('.hero-copy h1');
  await expect(heading).toBeVisible();

  const box = await heading.boundingBox();
  expect(box).not.toBeNull();

  await page.mouse.move(box!.x + 4, box!.y + 4);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width - 4, box!.y + box!.height - 4, { steps: 10 });
  await page.mouse.up();

  const selection = await page.evaluate(() => window.getSelection()?.toString() ?? '');
  expect(selection.trim()).toBe('');
});

test('hero image is not draggable', async ({ page }) => {
  await page.goto('/');

  const img = page.locator('.hero-app img.float-img');
  await expect(img).toBeVisible();
  await expect(img).toHaveAttribute('draggable', 'false');
});

test('contact inputs remain selectable and editable', async ({ page }) => {
  await page.goto('/contacto');

  const input = page.locator('input[name="name"], input[type="text"]').first();
  await expect(input).toBeVisible();
  await input.fill('María');
  await expect(input).toHaveValue('María');

  const selection = await input.evaluate((el) => {
    const style = window.getComputedStyle(el);
    return {
      userSelect: style.userSelect,
      webkitUserSelect: style.webkitUserSelect,
    };
  });
  expect(selection.userSelect).toBe('auto');
});
