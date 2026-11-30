import { test, expect } from '@playwright/test';

const DESKTOP_WIDTHS = [1280, 1440, 1920] as const;

/**
 * S18 — Desktop header and hero stay balanced, centered and inside the
 * viewport at common large widths. Screenshots are saved for visual review.
 */
for (const width of DESKTOP_WIDTHS) {
  test(`header and hero are balanced at ${width}px`, async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'Desktop-only layout test');

    await page.goto('/');
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(200);

    const header = page.locator('.header-inner');
    await expect(header).toBeVisible();
    const headerBox = await header.boundingBox();
    expect(headerBox, `header bounding box at ${width}px`).not.toBeNull();

    // The header container must be horizontally centered.
    const headerLeftGap = headerBox!.x;
    const headerRightGap = width - (headerBox!.x + headerBox!.width);
    expect(
      Math.abs(headerLeftGap - headerRightGap),
      `header container not centered at ${width}px`,
    ).toBeLessThanOrEqual(2);

    // Every visible flex child must stay inside the header container.
    const headerRight = headerBox!.x + headerBox!.width;
    const childRects = await page.locator('.header-inner > *').evaluateAll((els) =>
      els
        .filter((el) => window.getComputedStyle(el).display !== 'none')
        .map((el) => el.getBoundingClientRect().toJSON()),
    );
    for (const [i, rect] of childRects.entries()) {
      expect(
        rect.left,
        `header child ${i} overflows left at ${width}px`,
      ).toBeGreaterThanOrEqual(headerBox!.x - 1);
      expect(
        rect.right,
        `header child ${i} overflows right at ${width}px`,
      ).toBeLessThanOrEqual(headerRight + 1);
    }

    // Inline nav labels must not wrap to a second line.
    const navLinks = page.locator('.site-menu a');
    const navCount = await navLinks.count();
    if (navCount > 0) {
      const wrapChecks = await navLinks.evaluateAll((els) =>
        els.map((el) => ({ scrollHeight: el.scrollHeight, clientHeight: el.clientHeight })),
      );
      for (const [i, check] of wrapChecks.entries()) {
        expect(
          check.scrollHeight,
          `nav link ${i} wraps at ${width}px`,
        ).toBeLessThanOrEqual(check.clientHeight + 1);
      }
    }

    // Hero content block must be centered and use the available width.
    const hero = page.locator('.hero-inner');
    await expect(hero).toBeVisible();
    const heroBox = await hero.boundingBox();
    expect(heroBox, `hero bounding box at ${width}px`).not.toBeNull();

    const heroCenter = heroBox!.x + heroBox!.width / 2;
    expect(
      Math.abs(heroCenter - width / 2),
      `hero container not centered at ${width}px`,
    ).toBeLessThanOrEqual(2);

    const minHeroWidth = Math.min(width - 48, 1280); // viewport - 3rem, capped at 80rem
    expect(
      heroBox!.width,
      `hero container too narrow at ${width}px`,
    ).toBeGreaterThanOrEqual(minHeroWidth - 1);

    // Whole document must not have horizontal overflow.
    const hOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(hOverflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);

    // Save a screenshot for this width.
    await page.screenshot({
      path: `screenshots/layout/home-${width}.png`,
      fullPage: false,
    });
  });
}

/**
 * S10 / S18 — The hero visual group fills its column, stays vertically
 * aligned with the copy block, and no decorative-card text is covered by
 * another hero element.
 */
for (const width of DESKTOP_WIDTHS) {
  test(`hero visual group is uncovered and fills its column at ${width}px`, async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'Desktop-only hero visual test');

    await page.goto('/');
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(200);

    const hero = page.locator('.hero-inner');
    await expect(hero).toBeVisible();
    const heroBox = await hero.boundingBox();
    expect(heroBox, `hero bounding box at ${width}px`).not.toBeNull();

    const visual = page.locator('.float-visual');
    await expect(visual).toBeVisible();
    const visualBox = await visual.boundingBox();
    expect(visualBox, `visual group bounding box at ${width}px`).not.toBeNull();

    // Visual group must occupy at least ~80% of its column (or ≥420 px).
    const columnWidth = heroBox!.width / 2;
    const minVisualWidth = Math.max(columnWidth * 0.8, 420);
    expect(
      visualBox!.width,
      `visual group width ${visualBox!.width}px is less than ${minVisualWidth}px at ${width}px`,
    ).toBeGreaterThanOrEqual(minVisualWidth - 1);

    // Visual group centre must line up vertically with the copy block centre.
    const copy = page.locator('.hero-copy');
    await expect(copy).toBeVisible();
    const copyBox = await copy.boundingBox();
    expect(copyBox, `copy block bounding box at ${width}px`).not.toBeNull();

    const visualCenter = visualBox!.y + visualBox!.height / 2;
    const copyCenter = copyBox!.y + copyBox!.height / 2;
    expect(
      Math.abs(visualCenter - copyCenter),
      `visual group not vertically aligned with copy at ${width}px`,
    ).toBeLessThanOrEqual(24);

    // No text node inside the visual group may be covered by another element.
    const coverage = await page.locator('.float-visual').evaluate((zone) => {
      const results: { text: string; covered: boolean; hitTag?: string; expectedTag?: string }[] = [];
      const walker = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT, null);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const text = node.textContent?.trim();
        if (!text) continue;

        const range = document.createRange();
        range.selectNodeContents(node);
        const rect = range.getBoundingClientRect();
        range.detach();

        if (rect.width === 0 || rect.height === 0) continue;

        const x = rect.left + rect.width / 2;
        const y = rect.top + rect.height / 2;
        const hit = document.elementFromPoint(x, y);
        const expected = node.parentElement;
        const covered = !hit || !expected || !expected.contains(hit);
        results.push({
          text: text.slice(0, 60),
          covered,
          hitTag: hit?.tagName,
          expectedTag: expected?.tagName,
        });
      }
      return results;
    });

    for (const item of coverage) {
      expect(
        item.covered,
        `Text "${item.text}" is covered by ${item.hitTag} (expected inside ${item.expectedTag}) at ${width}px`,
      ).toBe(false);
    }
  });
}
