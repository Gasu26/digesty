import { test, expect } from '@playwright/test';

/** S25 — Footer contact rows: single at-sign for Instagram, e-mail never split inside its local part. */
test('footer shows Instagram without a duplicated at-sign and keeps the e-mail readable', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('footer');

  const instagram = footer.locator('a[href*="instagram.com"]').first();
  await expect(instagram).toContainText('digesty_global');
  expect((await instagram.innerText()).match(/@/g)?.length ?? 0).toBeLessThanOrEqual(1);

  const mail = footer.locator('a[href^="mailto:"]').first();
  const localPartLines = await mail.evaluate((el) => {
    const text = el.textContent ?? '';
    const local = text.split('@')[0].trim();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node: Node | null = walker.nextNode();
    while (node && !(node.textContent ?? '').includes(local)) node = walker.nextNode();
    if (!node) return 1;
    const start = (node.textContent ?? '').indexOf(local);
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + local.length);
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
  });
  expect(localPartLines, 'the e-mail local part wraps across lines').toBe(1);
});
