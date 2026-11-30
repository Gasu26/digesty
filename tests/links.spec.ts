import { test, expect } from '@playwright/test';
import { SITE_NAV_ROUTES, clearSiteData } from './helpers';

/**
 * S7 — Links: crawl internal links from the home page and every nav page;
 * none returns a 404.
 */
const START_PAGES = [...new Set(['/', ...SITE_NAV_ROUTES.map((r) => r.path)])];

for (const startPath of START_PAGES) {
  test(`no internal links 404 starting from ${startPath}`, async ({ page }) => {
    await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
    await page.goto(startPath);

    const links = await page.locator('a[href]').evaluateAll((anchors: HTMLAnchorElement[]) => {
      return anchors
        .map((a) => a.getAttribute('href'))
        .filter((href): href is string => !!href)
        .filter((href) => href.startsWith('/') || href.startsWith('http://localhost:4321'))
        .filter((href) => !href.startsWith('#'));
    });

    const unique = [...new Set(links)];
    for (const href of unique) {
      const response = await page.request.get(href);
      expect(response.status(), `Link ${href} from ${startPath} should not 404`).not.toBe(404);
    }
  });
}
