import { test, expect } from '@playwright/test';
import { SCREENSHOT_ROUTES, screenshotName, clearSiteData, loginForRoute } from './helpers';
import fs from 'node:fs';
import path from 'node:path';

/**
 * S7 — Screenshots: full-page screenshot of every main page in both projects,
 * saved under screenshots/<project>/<page>.png.
 */
const screenshotsDir = path.resolve(process.cwd(), 'screenshots');

test.beforeEach(async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
});

for (const route of SCREENSHOT_ROUTES) {
  test(`screenshot ${route}`, async ({ page }, testInfo) => {
    const projectName = testInfo.project.name;
    const dir = path.join(screenshotsDir, projectName);
    fs.mkdirSync(dir, { recursive: true });

    // Protected dashboards redirect to /login without a session, which would end the page mid-screenshot.
    await loginForRoute(page, route);
    await page.goto(route);
    const landed = new URL(page.url()).pathname;
    expect([route, `${route}/`]).toContain(landed);
    await page.waitForLoadState('networkidle');

    const filePath = path.join(dir, screenshotName(route));
    await page.screenshot({ path: filePath, fullPage: true });

    expect(fs.existsSync(filePath)).toBe(true);
    expect(fs.statSync(filePath).size).toBeGreaterThan(0);
  });
}
