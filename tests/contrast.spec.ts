import { test, expect } from '@playwright/test';
import { clearSiteData, ADMIN_SUBMODULES, CUENTA_SUBMODULES } from './helpers';

/**
 * S15 — Legibility: every public page must have normal text ≥ 4.5:1 and large text
 * ≥ 3:1 against its effective background in both light and dark modes.
 */

const PUBLIC_ROUTES = [
  '/',
  '/almuerzos',
  '/como-funciona',
  '/planes',
  '/personalizacion',
  '/nosotros',
  '/testimonios',
  '/preguntas',
  '/contacto',
  '/inversores',
  '/cuestionario',
  '/carrito',
  '/registro',
  '/terminos',
  '/privacidad',
];

const DASHBOARD_ROUTES = [
  '/login',
  '/cuenta',
  '/admin',
  ...ADMIN_SUBMODULES,
  ...CUENTA_SUBMODULES,
];

const SEEDED_CART = {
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
};

interface ContrastFailure {
  text: string;
  color: string;
  bg: string;
  ratio: number;
  fontSize: number;
  fontWeight: number;
  selector: string;
}

function isLargeText(fontSize: number, fontWeight: number): boolean {
  return fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);
}

async function collectContrastFailures(
  page: any,
  scheme: 'light' | 'dark',
): Promise<ContrastFailure[]> {
  return page.evaluate(
    (scheme) => {
      // Use a 1×1 canvas to parse any CSS color value (rgb, rgba, hex, oklab,
      // oklch, hsl, …) into sRGB/RGBA. This avoids maintaining regex parsers for
      // every modern color syntax.
      const parseCanvas = document.createElement('canvas');
      parseCanvas.width = 1;
      parseCanvas.height = 1;
      const parseCtx = parseCanvas.getContext('2d', { willReadFrequently: true })!;

      const parseColor = (value: string): [number, number, number, number] => {
        parseCtx.clearRect(0, 0, 1, 1);
        parseCtx.fillStyle = value;
        parseCtx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = parseCtx.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };

      const parseHex = (hex: string): [number, number, number, 1] => {
        const normalized = hex.replace('#', '');
        if (normalized.length === 3) {
          const [r, g, b] = normalized.split('').map((c) => parseInt(c + c, 16));
          return [r, g, b, 1];
        }
        const bigint = parseInt(normalized, 16);
        return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255, 1];
      };

      const firstColorFromGradient = (
        value: string,
      ): [number, number, number, number] | null => {
        const hex = value.match(/#(?:[0-9a-fA-F]{3}){1,2}/);
        if (hex) return parseHex(hex[0]);
        const rgb = value.match(/rgba?\([^)]+\)/);
        if (rgb) return parseColor(rgb[0]);
        return null;
      };

      const blend = (
        fg: [number, number, number, number],
        bg: [number, number, number, number],
      ): [number, number, number, number] => {
        const [r1, g1, b1, a1] = fg;
        const [r2, g2, b2, a2] = bg;
        const outA = a1 + a2 * (1 - a1);
        if (outA === 0) return [0, 0, 0, 0];
        return [
          Math.round((r1 * a1 + r2 * a2 * (1 - a1)) / outA),
          Math.round((g1 * a1 + g2 * a2 * (1 - a1)) / outA),
          Math.round((b1 * a1 + b2 * a2 * (1 - a1)) / outA),
          outA,
        ];
      };

      const luminance = (r: number, g: number, b: number): number => {
        const [rs, gs, bs] = [r, g, b].map((c) => {
          c /= 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
      };

      const contrastRatio = (color: string, bg: string): number => {
        const [r1, g1, b1] = parseColor(color);
        const [r2, g2, b2] = parseColor(bg);
        const l1 = luminance(r1, g1, b1);
        const l2 = luminance(r2, g2, b2);
        const lighter = Math.max(l1, l2);
        const darker = Math.min(l1, l2);
        return (lighter + 0.05) / (darker + 0.05);
      };

      const backgroundColor = (el: Element): [number, number, number, number] => {
        const style = window.getComputedStyle(el);
        const bgColor = parseColor(style.backgroundColor);
        if (bgColor[3] >= 0.99) return bgColor;
        const bgImage = style.backgroundImage;
        if (bgImage && bgImage !== 'none') {
          const first = firstColorFromGradient(bgImage);
          if (first) return first;
        }
        return bgColor;
      };

      const isLargeText = (fontSize: number, fontWeight: number): boolean =>
        fontSize >= 24 || (fontSize >= 18.66 && fontWeight >= 700);

      const effectiveBackground = (el: Element): string => {
        let current: Element | null = el;
        let accumulated: [number, number, number, number] | null = null;

        while (current) {
          const bg = backgroundColor(current);
          accumulated = accumulated ? blend(accumulated, bg) : bg;
          if (accumulated[3] >= 0.99) break;
          current = current.parentElement;
        }

        if (!accumulated || accumulated[3] < 0.99) {
          accumulated = blend(accumulated || [0, 0, 0, 0], backgroundColor(document.body));
          accumulated = blend(accumulated, backgroundColor(document.documentElement));
          if (accumulated[3] < 0.99) {
            const canvas =
              scheme === 'dark'
                ? ([13, 13, 13, 1] as [number, number, number, 1])
                : ([255, 255, 255, 1] as [number, number, number, 1]);
            accumulated = blend(accumulated, canvas);
          }
        }

        return `rgba(${accumulated[0]}, ${accumulated[1]}, ${accumulated[2]}, ${accumulated[3]})`;
      };

      const failures: ContrastFailure[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
          if (!node.textContent?.trim()) return NodeFilter.FILTER_REJECT;
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          const style = window.getComputedStyle(parent);
          if (parseFloat(style.opacity) <= 0.1) return NodeFilter.FILTER_REJECT;
          const rect = parent.getBoundingClientRect();
          if (rect.width < 1 || rect.height < 1) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      const seen = new Set<Element>();
      let textNode: Node | null;
      while ((textNode = walker.nextNode())) {
        const el = textNode.parentElement;
        if (!el || seen.has(el)) continue;
        seen.add(el);

        const style = window.getComputedStyle(el);
        const color = style.color;
        const bg = effectiveBackground(el);
        const fontSize = parseFloat(style.fontSize);
        const fontWeight = parseInt(style.fontWeight, 10) || 400;
        const ratio = contrastRatio(color, bg);
        const required = isLargeText(fontSize, fontWeight) ? 3 : 4.5;

        if (ratio < required) {
          const tag = el.tagName.toLowerCase();
          const id = el.id ? `#${el.id}` : '';
          const cls = Array.from(el.classList)
            .slice(0, 2)
            .map((c) => `.${c}`)
            .join('');
          failures.push({
            text: el.textContent?.slice(0, 80).trim() || '',
            color,
            bg,
            ratio: Math.round(ratio * 100) / 100,
            fontSize,
            fontWeight,
            selector: `${tag}${id}${cls}`,
          });
        }
      }

      return failures;
    },
    scheme,
  );
}

async function assertNoContrastFailures(
  page: any,
  scheme: 'light' | 'dark',
  label: string,
) {
  await page.evaluate((target) => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', target);
    document.documentElement.style.colorScheme = target;
  }, scheme);

  const failures = await collectContrastFailures(page, scheme);

  if (failures.length > 0) {
    // eslint-disable-next-line no-console
    console.log(`Contrast failures on ${label}:`, JSON.stringify(failures.slice(0, 20), null, 2));
  }
  expect(failures, `contrast failures on ${label}`).toHaveLength(0);
}

for (const route of PUBLIC_ROUTES) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`contrast on ${route || '/'} in ${scheme} mode`, async ({ page }) => {
      await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(route);
      await assertNoContrastFailures(page, scheme, route || '/');
    });
  }
}

for (const route of DASHBOARD_ROUTES) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`contrast on ${route} in ${scheme} mode`, async ({ page }) => {
      await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
      await page.emulateMedia({ colorScheme: scheme });
      const response = await page.goto(route);
      expect(response?.status(), `expected ${route} to respond 200`).toBe(200);
      await assertNoContrastFailures(page, scheme, route);
    });
  }
}

for (const scheme of ['light', 'dark'] as const) {
  test(`contrast on /checkout in ${scheme} mode`, async ({ page }) => {
    await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/almuerzos');
    await page.evaluate((cart) => {
      localStorage.setItem('digesty-cart-v2', JSON.stringify(cart));
    }, SEEDED_CART);
    await page.goto('/checkout');
    await assertNoContrastFailures(page, scheme, '/checkout');
  });

  test(`contrast on /pedido-confirmado in ${scheme} mode`, async ({ page }) => {
    await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
    await page.emulateMedia({ colorScheme: scheme });
    const params = new URLSearchParams({
      orden: 'DGT-123456',
      total: '1871',
      entrega: 'Biblioteca central',
      pago: 'Yape',
      estado: 'paid',
      items: 'Pollo%20al%20vapor%20con%20arroz%20y%20verduras:1:1871',
    });
    await page.goto(`/pedido-confirmado#${params.toString()}`);
    await assertNoContrastFailures(page, scheme, '/pedido-confirmado');
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test(`contrast on open mobile drawer in ${scheme} mode`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Mobile-only test');
    await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await page.locator('[data-drawer-trigger="site-drawer"]').click();
    await expect(page.locator('#site-drawer')).toBeVisible();
    await assertNoContrastFailures(page, scheme, 'open mobile drawer');
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test(`contrast on open chatbot dialog in ${scheme} mode`, async ({ page }) => {
    await clearSiteData(page as unknown as Parameters<typeof clearSiteData>[0]);
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await page.locator('[data-chat-open]').first().click();
    await expect(page.locator('#chat-dialog')).toBeVisible();
    await assertNoContrastFailures(page, scheme, 'open chatbot dialog');
  });
}
