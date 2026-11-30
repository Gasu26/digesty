import { test, expect } from '@playwright/test';
import { clearSiteData } from './helpers';

const getColorScheme = (page: { evaluate: (fn: () => string | null) => Promise<string | null> }) =>
  page.evaluate(() => document.querySelector('meta[name="color-scheme"]')?.getAttribute('content') ?? null);

function contrastRatio(colorRgb: string, bgRgb: string): number {
  const parse = (rgb: string) => {
    const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    return m ? [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)] : [0, 0, 0];
  };
  const luminance = (r: number, g: number, b: number) => {
    const [rs, gs, bs] = [r, g, b].map((c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  };
  const l1 = luminance(...(parse(colorRgb) as [number, number, number]));
  const l2 = luminance(...(parse(bgRgb) as [number, number, number]));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * S20 — Theme follows the device color scheme by default and clears the
 * manual override when the emulated/device scheme changes.
 */
test('theme follows device color scheme when no override is set', async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);

  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect.poll(() => getColorScheme(page)).toBe('light');
  const overrideLight = await page.evaluate(() => localStorage.getItem('digesty-theme'));
  expect(overrideLight).toBeNull();

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => getColorScheme(page)).toBe('dark');
  const overrideDark = await page.evaluate(() => localStorage.getItem('digesty-theme'));
  expect(overrideDark).toBeNull();
});

test('changing emulated color scheme clears a matching manual override', async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);

  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const themeButton = page.locator('[data-theme-toggle]');

  await themeButton.click();
  await expect.poll(() => getColorScheme(page)).toBe('dark');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('digesty-theme'))).toBe('dark');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => getColorScheme(page)).toBe('dark');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('digesty-theme'))).toBeNull();
});

/**
 * S12 — Theme: one animated icon button toggles light/dark, default follows
 * device preference, and the choice persists across reload (localStorage).
 */
test('theme toggle changes color-scheme and persists across reload', async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
  await page.goto('/');

  const themeButton = page.locator('[data-theme-toggle]');
  await expect(themeButton).toBeVisible();

  const getStoredTheme = () =>
    page.evaluate(() => {
      try {
        return localStorage.getItem('digesty-theme');
      } catch {
        return null;
      }
    });

  // The page starts in the resolved mode (device preference or stored).
  // Click to toggle to the opposite mode.
  const before = await getColorScheme(page);
  await themeButton.click();
  const after = await page.evaluate(() =>
    document.querySelector('meta[name="color-scheme"]')?.getAttribute('content'),
  );
  expect(after).not.toBe(before);
  expect(after === 'light' || after === 'dark').toBe(true);
  await expect.poll(getStoredTheme).toBe(after);

  // Click again returns to the original mode. If that mode matches the device
  // scheme, the override is cleared so the site keeps following the device.
  const deviceMode = await page.evaluate(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
  );
  await themeButton.click();
  await expect.poll(() => getColorScheme(page)).toBe(before);
  if (before === deviceMode) {
    await expect.poll(getStoredTheme).toBeNull();
  } else {
    await expect.poll(getStoredTheme).toBe(before);
  }

  // Persist across reload: force dark then reload.
  let mode = await getColorScheme(page);
  if (mode !== 'dark') {
    await themeButton.click();
    mode = 'dark';
  }
  await page.reload();
  await expect.poll(() => getColorScheme(page)).toBe('dark');
  await expect(page.locator('[data-theme-toggle]')).toHaveAttribute('data-theme', 'dark');
});

/**
 * S15 — Hero badge text must reach ≥ 4.5:1 against its background in both
 * light and dark themes (selected via the header theme control).
 */
test('hero badge contrast is at least 4.5:1 in light and dark themes', async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
  await page.goto('/');

  const themeButton = page.locator('[data-theme-toggle]');
  const badge = page.locator('.float-badge');
  await expect(badge).toBeVisible();

  const setTheme = async (target: 'light' | 'dark') => {
    const current = await page.evaluate(() =>
      document.querySelector('meta[name="color-scheme"]')?.getAttribute('content'),
    );
    if (current !== target) {
      await themeButton.click();
      await expect.poll(() => getColorScheme(page)).toBe(target);
    }
  };

  const ratios: Record<string, number> = {};
  for (const theme of ['light', 'dark'] as const) {
    await setTheme(theme);

    const computed = await badge.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return { color: style.color, background: style.backgroundColor };
    });
    const ratio = contrastRatio(computed.color, computed.background);
    ratios[theme] = ratio;
    expect(ratio, `hero badge contrast in ${theme} theme`).toBeGreaterThanOrEqual(4.5);
  }

  console.log('Hero badge contrast ratios:', ratios);
});
