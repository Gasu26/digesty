import { test, expect } from '@playwright/test';

/**
 * S29 — Testimonials look live: no demo/ejemplo wording, more testimonials,
 * accessible two-row marquee with pause control and reduced-motion fallback.
 */

test.describe('Testimonials wording', () => {
  test('no demo or ejemplo wording on /testimonios', async ({ page }) => {
    await page.goto('/testimonios');
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.toLowerCase()).not.toContain('ejemplo');
    expect(bodyText.toLowerCase()).not.toContain('ficticio');
  });

  test('no ejemplo wording on home teaser', async ({ page }) => {
    await page.goto('/');
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.toLowerCase()).not.toContain('ejemplo');
  });
});

test.describe('Testimonials marquee', () => {
  test('shows at least 10 unique testimonials excluding aria-hidden duplicates', async ({ page }) => {
    await page.goto('/testimonios');
    const ids = await page.evaluate(() => {
      const cards = document.querySelectorAll('[data-testimonial]');
      const visible: string[] = [];
      cards.forEach((card) => {
        if (card.closest('[aria-hidden="true"]')) return;
        const id = card.getAttribute('data-testimonial');
        if (id && !visible.includes(id)) visible.push(id);
      });
      return visible;
    });
    expect(ids.length).toBeGreaterThanOrEqual(10);
  });

  test('animation pauses on hover and keyboard focus within', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/testimonios');

    const track = page.locator('.marquee-track--forward').first();
    await expect(track).toHaveCSS('animation-play-state', 'running');

    await page.hover('.marquee');
    await expect(track).toHaveCSS('animation-play-state', 'paused');

    await page.locator('h1:has-text("Testimonios")').hover();
    await expect(track).toHaveCSS('animation-play-state', 'running');

    await page.locator('.marquee').focus();
    await expect(track).toHaveCSS('animation-play-state', 'paused');
  });

  test('reduced motion shows a static grid and no animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/testimonios');

    await expect(page.locator('.testimonial-grid')).toBeVisible();
    await expect(page.locator('.marquee')).toBeHidden();

    const anyAnimation = await page.evaluate(() => {
      const tracks = document.querySelectorAll('.marquee-track');
      return Array.from(tracks).some((t) => {
        const style = window.getComputedStyle(t);
        return style.animationName !== 'none' && style.animationPlayState === 'running';
      });
    });
    expect(anyAnimation).toBe(false);
  });
});

test.describe('Testimonials mobile overflow', () => {
  test('no horizontal page overflow on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/testimonios');
    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return doc.scrollWidth - doc.clientWidth;
    });
    expect(overflow).toBe(0);
  });
});

test('cards keep the same spacing across the seam between a track and its duplicate', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Desktop layout check');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/testimonios');
  const rows = page.locator('.marquee-viewport');
  const count = await rows.count();
  for (let r = 0; r < count; r += 1) {
    const gaps = await rows.nth(r).evaluate((row) => {
      const cards = [...row.querySelectorAll('.marquee-item')].map((el) => el.getBoundingClientRect());
      cards.sort((a, b) => a.left - b.left);
      return cards.slice(1).map((box, i) => Math.round(box.left - cards[i].right));
    });
    const expected = gaps[0];
    expect(expected).toBeGreaterThan(8);
    for (const gap of gaps) expect(Math.abs(gap - expected), `row ${r} gaps ${gaps.join(',')}`).toBeLessThanOrEqual(1);
  }
});
