import { test, expect } from '@playwright/test';

/**
 * S28 / S26 / S5 / S22 — Chatbot: every quick-reply option gets its intended
 * non-fallback answer, the chip pool rotates in place, and no demo wording is
 * shown in the header or greeting. Free-text fallback still derives to the team.
 */

test('chatbot opens, replies as bubbles, falls back with contact link and closes with Escape', async ({ page, isMobile }) => {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  const dialog = page.locator('#chat-dialog');
  const openButton = page.locator('[data-chat-open]').first();

  await expect(dialog).toBeHidden();

  await openButton.click();
  await expect(dialog).toBeVisible();

  // Initial bot greeting is rendered as a bubble.
  const initialBot = page.locator('[data-chat-log] .chat-message--bot').first();
  await expect(initialBot).toBeVisible();

  // Quick reply
  const quickReply = page.locator('[data-chat-reply="¿Cuáles son los planes y precios?"]');
  await quickReply.click();

  const userMessages = page.locator('[data-chat-log] .chat-message--user');
  await expect(userMessages.last()).toContainText('planes y precios');

  const botMessages = page.locator('[data-chat-log] .chat-message--bot');
  await expect(botMessages.last()).toContainText('plan', { timeout: 5000 });

  // Unknown question
  await page.locator('[data-chat-input]').fill('xyzabc123456');
  await page.locator('[data-chat-form]').press('Enter');
  await expect(botMessages.last()).toContainText('derivo', { timeout: 5000 });
  await expect(botMessages.last().locator('a[href*="/contacto"]')).toBeVisible();

  // Escape closes
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

/** S22 — Typing indicator appears before each assistant reply and is hidden from assistive tech. */
test('typing indicator appears then disappears before assistant reply', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.locator('[data-chat-open]').first().click();
  await expect(page.locator('#chat-dialog')).toBeVisible();

  const typing = page.locator('[data-chat-log] .chat-message--typing');

  // Click a quick reply and wait for the assistant reaction cycle.
  await page.locator('[data-chat-reply="¿Cuáles son los planes y precios?"]').click();

  await expect(typing).toBeVisible({ timeout: 1000 });
  await expect(typing).toHaveAttribute('aria-hidden', 'true');
  await expect(typing).toBeHidden({ timeout: 3000 });

  const botMessages = page.locator('[data-chat-log] .chat-message--bot');
  await expect(botMessages.last()).toContainText('plan', { timeout: 5000 });

  // The assistant message is rendered inside a bubble.
  await expect(botMessages.last()).toHaveClass(/chat-message--bot/);
});

/** Mobile: the header chat button stays inside the viewport and opens the chat. */
test('mobile header chat button is reachable', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile-only test');

  await page.goto('/');
  const openButton = page.locator('[data-chat-open]').first();
  await openButton.click();
  await expect(page.locator('#chat-dialog')).toBeVisible();
});

test('runtime chat messages are styled as bubbles and the typing dots animate', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('[data-chat-open]').first().click();
  await page.locator('[data-chat-reply="¿Cuáles son los planes y precios?"]').click();

  // The typing indicator is created by the script: its dots must be visible and animated.
  const dot = page.locator('[data-chat-log] .chat-message--typing .typing-dots span').first();
  await expect(dot).toBeVisible();
  expect(await dot.evaluate((el) => getComputedStyle(el).animationName)).toBe('typing-bounce');

  const bubbleStyle = (selector: string) =>
    page.locator(selector).last().evaluate((el) => {
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, radius: parseFloat(cs.borderTopLeftRadius), padding: parseFloat(cs.paddingLeft) };
    });

  await expect(page.locator('[data-chat-log] .chat-message--bot')).toHaveCount(2, { timeout: 5000 });
  for (const selector of ['[data-chat-log] .chat-message--user', '[data-chat-log] .chat-message--bot']) {
    const style = await bubbleStyle(selector);
    expect(style.bg, `${selector} background`).not.toBe('rgba(0, 0, 0, 0)');
    expect(style.radius, `${selector} radius`).toBeGreaterThan(0);
    expect(style.padding, `${selector} padding`).toBeGreaterThan(0);
  }
});

/** S28 — Every quick-reply option (including ones not visible initially) produces the intended answer, never the fallback. */
test('every quick-reply option gets a non-fallback answer with expected content', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.locator('[data-chat-open]').first().click();
  await expect(page.locator('#chat-dialog')).toBeVisible();

  const list = page.locator('[data-chat-quick-replies]');
  await expect(list).toBeVisible();

  const pool: { id: string; label: string; intent: string; prompt: string }[] = await list.evaluate((el) => {
    const raw = el.getAttribute('data-chat-reply-pool');
    return raw ? JSON.parse(raw) : [];
  });
  expect(pool.length, 'quick-reply pool is exported to the UI').toBeGreaterThan(0);

  const clicked = new Set<string>();
  const botMessages = page.locator('[data-chat-log] .chat-message--bot');

  while (clicked.size < pool.length) {
    const chips = list.locator('button[data-chat-id]');
    const count = await chips.count();
    expect(count).toBeGreaterThan(0);

    let madeProgress = false;

    for (let i = 0; i < count && clicked.size < pool.length; i++) {
      const chip = chips.nth(i);
      const id = await chip.getAttribute('data-chat-id');
      if (!id || clicked.has(id)) continue;

      const intent = await chip.getAttribute('data-chat-intent');
      const label = await chip.textContent();
      expect(intent).toBeTruthy();

      const countBefore = await botMessages.count();
      await chip.click();
      await expect(botMessages).toHaveCount(countBefore + 1, { timeout: 3000 });

      const reply = botMessages.last();
      const text = (await reply.textContent()) ?? '';

      expect(text, `option "${label}" (${id} / ${intent}) fell back to the derivation message`).not.toContain('No tengo una respuesta');
      expect(text).not.toContain('derivo');

      switch (intent) {
        case 'plans':
        case 'prices':
          expect(text).toContain('Diario');
          expect(text).toContain('Semanal');
          expect(text).toContain('Mensual');
          expect(text).toMatch(/S\/\s*\d/);
          break;
        case 'menu':
          expect(text).toContain('Pollo al vapor con arroz y verduras');
          break;
        case 'order':
          expect(text).toMatch(/pedido|WhatsApp|contacto/i);
          break;
        case 'payments':
          expect(text).toMatch(/Yape/i);
          expect(text).toMatch(/Plin/i);
          expect(text).toMatch(/tarjeta/i);
          expect(text).toMatch(/transferencia/i);
          expect(text).toMatch(/efectivo/i);
          break;
        case 'coverage':
          expect(text).toContain('punto de encuentro');
          break;
        case 'personalization':
          expect(text).toMatch(/perfil digestivo|nutricionista/i);
          break;
        case 'account':
          expect(text).toMatch(/registro|login|cuenta/i);
          break;
        case 'contact':
          await expect(reply.locator('a[href^="mailto:"]')).toContainText('digestysupport@gmail.com');
          await expect(reply.locator('a[href*="wa.me"]')).toContainText('+51 958 794 106');
          await expect(reply.locator('a[href*="instagram.com"]')).toContainText('@digesty_global');
          break;
        case 'investors':
          expect(text).toMatch(/inversores|pitch/i);
          break;
        case 'faq':
          expect(text).toMatch(/pregunta|¿Qué es/i);
          break;
        default:
          throw new Error(`Unexpected quick-reply intent: ${intent}`);
      }

      clicked.add(id);
      madeProgress = true;
    }

    expect(madeProgress, 'at least one new chip was clickable in the visible set').toBe(true);
  }
});

/** S28 — Clicking a chip replaces only that chip in place and keeps focus sensible. */
test('clicking a quick-reply chip replaces only that chip in order', async ({ page }) => {
  await page.goto('/');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.locator('[data-chat-open]').first().click();
  const list = page.locator('[data-chat-quick-replies]');
  const chips = list.locator('button[data-chat-id]');
  await expect(chips).toHaveCount(6);

  const beforeLabels = await chips.allTextContents();
  const beforeIds = await chips.evaluateAll((els) => els.map((el) => el.getAttribute('data-chat-id')));
  expect(new Set(beforeIds).size).toBe(beforeIds.length);

  const index = 2;
  await chips.nth(index).click();
  await expect(chips).toHaveCount(6);

  const afterLabels = await chips.allTextContents();
  const afterIds = await chips.evaluateAll((els) => els.map((el) => el.getAttribute('data-chat-id')));

  expect(afterLabels.length).toBe(beforeLabels.length);
  for (let i = 0; i < beforeLabels.length; i++) {
    if (i !== index) {
      expect(afterLabels[i], `chip ${i} label stayed the same`).toBe(beforeLabels[i]);
      expect(afterIds[i], `chip ${i} id stayed the same`).toBe(beforeIds[i]);
    }
  }
  expect(afterIds[index], 'clicked position got a new id').not.toBe(beforeIds[index]);
  expect(beforeIds, 'new id was not visible before').not.toContain(afterIds[index]);

  // Focus moves to the new chip in the same position.
  await expect(chips.nth(index)).toBeFocused();
});

/** S26 — The chatbot header/greeting no longer shows demo wording, while the free-text fallback is kept. */
test('chatbot header and greeting do not show demo wording', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-chat-open]').first().click();

  const subtitle = page.locator('.chat-subtitle');
  await expect(subtitle).toContainText('Respuestas al instante');
  await expect(subtitle).not.toContainText('demo');
  await expect(subtitle).not.toContainText('no es IA real');

  const greeting = page.locator('[data-chat-log] .chat-message--bot').first();
  await expect(greeting).not.toContainText('demo');
  await expect(greeting).not.toContainText('no es IA real');
});

test('a chip that replaces the chosen option keeps the chip styling', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-chat-open]').first().click();
  const chips = page.locator('[data-chat-quick-replies] .chat-chip');
  const styleOf = (index: number) =>
    chips.nth(index).evaluate((el) => {
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, radius: cs.borderTopLeftRadius, padding: cs.paddingLeft, border: cs.borderTopWidth };
    });
  const original = await styleOf(1);
  await chips.nth(0).click();
  await expect(page.locator('[data-chat-log] .chat-message--bot')).toHaveCount(2, { timeout: 5000 });
  // The clicked chip (position 0) is replaced in place; it must look like the untouched ones.
  expect(await styleOf(0)).toEqual(original);
  expect(original.bg).not.toBe('rgba(0, 0, 0, 0)');
});
