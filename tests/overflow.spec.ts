import { test, expect, type Page } from '@playwright/test';
import { clearSiteData, SITE_NAV_ROUTES, ADMIN_SUBMODULES, CUENTA_SUBMODULES, loginForRoute } from './helpers';

/**
 * S21 — Card spacing and text overflow: every public route must keep text
 * inside its card/container and every card's first content child must have at
 * least 12 px of top inset from the card border box.
 */

test.setTimeout(60000);

const PUBLIC_ROUTES = [
  ...SITE_NAV_ROUTES.map((r) => r.path),
  '/cuestionario',
  '/carrito',
  '/checkout',
  '/terminos',
  '/privacidad',
  '/registro',
];

const PAYMENT_METHODS = ['yape', 'plin', 'card', 'transfer', 'cash'];

const CARD_SELECTOR = [
  // Card primitive root (Tailwind classes from src/components/ui/Card.astro)
  '.rounded-lg.border.bg-card',
  '.dish article',
  '.step-card',
  '.faq-item',
  '.teaser-card',
  '.plan-inner',
  '.value-card',
  '.team-card',
  '.nutri-thermal',
  '.health-callout',
  '.ai-disclaimer',
  '.investor-card',
  '.references',
  '.order-card',
  '.payment-method',
  '.bank-card',
  '.qr-card',
  '.profile-banner',
  '.hidden-warning',
].join(', ');

async function seedCart(page: Page) {
  await page.goto('/almuerzos');
  await page.evaluate(() => {
    localStorage.setItem(
      'digesty-cart-v2',
      JSON.stringify({
        items: [
          {
            id: 'pollo-arroz-verduras',
            name: 'Pollo al vapor con arroz y verduras',
            price: 1871,
            quantity: 1,
            type: 'dish',
          },
        ],
        updatedAt: Date.now(),
      }),
    );
  });
}

async function goToCheckoutWithPayment(page: Page, method: string) {
  await seedCart(page);
  await page.goto('/checkout');
  await page.locator('input[name="name"]').fill('Ana Pérez');
  await page.locator('input[name="phone"]').fill('+51 900 000 000');
  await page.locator('select[name="deliveryPoint"]').selectOption('Biblioteca central');
  await page.locator('[data-go-payment]').click();
  await page.locator(`input[value="${method}"]`).check();
}

async function assertNoTextOverflow(page: Page) {
  const overflows = await page.evaluate((cardSelector) => {
    const TOLERANCE = 2;
    const issues: Array<{
      tag: string;
      className: string;
      text: string;
      reason: 'right-edge' | 'scroll-width';
    }> = [];

    const textParents: Element[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    while ((node = walker.nextNode())) {
      const text = node.textContent?.trim();
      if (!text) continue;
      const parent = node.parentElement;
      if (!parent) continue;
      if (parent.closest('.visually-hidden')) continue;
      const style = window.getComputedStyle(parent);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (!parent.closest(cardSelector)) continue;
      if (textParents.includes(parent)) continue;
      textParents.push(parent);
    }

    function isInScrollableContainer(element: Element, upTo: Element) {
      let current: Element | null = element;
      while (current && current !== upTo) {
        const style = window.getComputedStyle(current as Element);
        if (
          style.overflowX === 'auto' ||
          style.overflowX === 'scroll' ||
          style.overflowY === 'auto' ||
          style.overflowY === 'scroll' ||
          style.overflow === 'auto' ||
          style.overflow === 'scroll'
        ) {
          return true;
        }
        current = current.parentElement;
      }
      return false;
    }

    for (const el of textParents) {
      const card = el.closest(cardSelector);
      if (!card) continue;
      const elRect = el.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const computed = window.getComputedStyle(el);
      if (computed.position === 'absolute' || computed.position === 'fixed') continue;
      if (isInScrollableContainer(el, card)) continue;

      if (elRect.right > cardRect.right + TOLERANCE) {
        issues.push({
          tag: el.tagName,
          className: el.className,
          text: el.textContent?.slice(0, 60) ?? '',
          reason: 'right-edge',
        });
      }
      if (el.scrollWidth > el.clientWidth + TOLERANCE) {
        issues.push({
          tag: el.tagName,
          className: el.className,
          text: el.textContent?.slice(0, 60) ?? '',
          reason: 'scroll-width',
        });
      }
    }

    return issues;
  }, CARD_SELECTOR);

  expect(overflows, `text overflow: ${JSON.stringify(overflows)}`).toHaveLength(0);
}

async function assertCardTopInset(page: Page) {
  const paddingSelector =
    '.rounded-lg.border.bg-card, .step-card, .faq-item, .payment-method, .bank-card, .qr-card, .nutri-thermal, .health-callout, .ai-disclaimer, .profile-banner, .hidden-warning';

  const issues = await page.evaluate((cardSelector) => {
    const TOLERANCE = 1;
    const issues: Array<{ cardClass: string; childTag: string; childClass: string; inset: number }> = [];

    for (const card of document.querySelectorAll(cardSelector)) {
      const cardRect = card.getBoundingClientRect();
      if (cardRect.width === 0 || cardRect.height === 0) continue;

      const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
      let textNode: Node | null;

      while ((textNode = walker.nextNode())) {
        const text = textNode.textContent?.trim();
        if (!text) continue;

        const parent = textNode.parentElement;
        if (!parent) continue;
        if (parent.closest('.visually-hidden')) continue;

        const style = window.getComputedStyle(parent);
        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          style.position === 'absolute' ||
          style.position === 'fixed'
        ) {
          continue;
        }

        const range = document.createRange();
        range.selectNode(textNode);
        const rect = range.getBoundingClientRect();
        range.detach();

        if (rect.width === 0 || rect.height === 0) continue;

        const inset = rect.top - cardRect.top;
        if (inset < 12 - TOLERANCE) {
          issues.push({
            cardClass: card.className,
            childTag: parent.tagName,
            childClass: parent.className,
            inset,
          });
        }
        break;
      }
    }

    return issues;
  }, paddingSelector);

  expect(issues, `card top inset < 12px: ${JSON.stringify(issues)}`).toHaveLength(0);
}

async function checkRoute(page: Page, route: string) {
  await page.emulateMedia({ reducedMotion: 'reduce' });

  if (route === '/checkout') {
    for (const method of PAYMENT_METHODS) {
      await goToCheckoutWithPayment(page, method);
      await assertNoTextOverflow(page);
      await assertCardTopInset(page);
    }
    return;
  }

  await page.goto(route);
  await assertNoTextOverflow(page);
  await assertCardTopInset(page);
}

test.beforeEach(async ({ page }) => {
  await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
});

for (const route of PUBLIC_ROUTES) {
  test(`no text overflow and cards have top padding on ${route === '/' ? 'index' : route}`, async ({ page }) => {
    await checkRoute(page, route);
  });
}

// T28 — dashboards are cards-heavy too: check them logged in (admins for /admin, a client for /cuenta).
const DASHBOARD_ROUTES = ['/cuenta', ...CUENTA_SUBMODULES, '/admin', ...ADMIN_SUBMODULES];
for (const route of DASHBOARD_ROUTES) {
  test(`no text overflow and cards have top padding on dashboard ${route}`, async ({ page }) => {
    await loginForRoute(page, route);
    await checkRoute(page, route);
  });
}
