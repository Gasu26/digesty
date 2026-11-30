import {
  loadCart,
  getCartSubtotal,
  formatPrice,
  clearCart,
  type CartItem,
} from './cart';
import { createOrder, refreshOrderStatus, orderSteps } from '../lib/db';
import { getCurrentUser } from './session';

const paymentLabels: Record<string, string> = {
  yape: 'Yape',
  plin: 'Plin',
  card: 'Tarjeta de débito o crédito',
  transfer: 'Transferencia bancaria',
  cash: 'Efectivo contra entrega',
};

function $(selector: string, context: ParentNode = document) {
  return context.querySelector<HTMLElement>(selector);
}

function $$<T extends HTMLElement>(selector: string, context: ParentNode = document) {
  return Array.from(context.querySelectorAll<T>(selector));
}

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 19);
  const parts: string[] = [];
  for (let i = 0; i < digits.length; i += 4) {
    parts.push(digits.slice(i, i + 4));
  }
  return parts.join(' ');
}

function cardDigits(value: string): string {
  return value.replace(/\s/g, '');
}

function detectCardBrand(numberValue: string): string {
  const digits = cardDigits(numberValue);
  if (/^4/.test(digits)) return 'Visa';
  if (/^3[47]/.test(digits)) return 'American Express';
  if (/^5[1-5]/.test(digits) || /^2(2[2-9]|[3-6]|7[01]|720)/.test(digits)) return 'Mastercard';
  return '';
}

function luhnCheck(value: string): boolean {
  const digits = cardDigits(value);
  if (digits.length < 13) return false;
  let sum = 0;
  let alternate = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return sum % 10 === 0;
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function validateExpiry(value: string): boolean {
  const match = value.match(/^(\d{2})\/(\d{2})$/);
  if (!match) return false;
  const month = parseInt(match[1], 10);
  const year = parseInt(match[2], 10);
  if (month < 1 || month > 12) return false;
  const now = new Date();
  const currentYear = now.getFullYear() % 100;
  const currentMonth = now.getMonth() + 1;
  if (year < currentYear) return false;
  if (year === currentYear && month < currentMonth) return false;
  return true;
}

function validateCvv(value: string, brand?: string): boolean {
  // Reject non-digit characters BEFORE normalization/length checks.
  if (!/^\d+$/.test(value)) return false;
  const length = brand === 'American Express' ? 4 : 3;
  return value.length === length;
}

function parseMoney(value: string): number {
  const normalized = value.replace(',', '.');
  const parsed = parseFloat(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : NaN;
}

function generateOrderNumber(): string {
  const random = Math.floor(100000 + Math.random() * 900000);
  return `DGT-${random}`;
}

function renderSummary(
  itemsList: HTMLElement,
  subtotalEl: HTMLElement,
  totalEl: HTMLElement,
) {
  const cart = loadCart();
  const subtotal = getCartSubtotal(cart);

  itemsList.innerHTML = cart.items
    .map(
      (item: CartItem) => `
        <li class="summary-item">
          <span class="summary-item__name">${escapeHtml(item.name)} × ${item.quantity}</span>
          <span class="summary-item__price">${formatPrice(item.price * item.quantity)}</span>
        </li>
      `,
    )
    .join('');

  subtotalEl.textContent = formatPrice(subtotal);
  totalEl.textContent = formatPrice(subtotal);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function syncAriaInvalid(form: HTMLFormElement) {
  form.querySelectorAll('input, select, textarea').forEach((el) => {
    const htmlEl = el as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    if (htmlEl.matches(':user-invalid')) {
      htmlEl.setAttribute('aria-invalid', 'true');
      const errorId = htmlEl.dataset.error;
      if (errorId) {
        const ids = (htmlEl.getAttribute('aria-describedby') ?? '')
          .split(/\s+/)
          .filter((id) => id && id !== errorId);
        ids.push(errorId);
        htmlEl.setAttribute('aria-describedby', ids.join(' '));
      }
    } else {
      htmlEl.setAttribute('aria-invalid', 'false');
      const errorId = htmlEl.dataset.error;
      if (errorId) {
        const ids = (htmlEl.getAttribute('aria-describedby') ?? '')
          .split(/\s+/)
          .filter((id) => id && id !== errorId);
        if (ids.length) htmlEl.setAttribute('aria-describedby', ids.join(' '));
        else htmlEl.removeAttribute('aria-describedby');
      }
    }
  });
}

function init() {
  const form = document.querySelector<HTMLFormElement>('#checkout-form');
  if (!form) return;

  const carritoHref = form.dataset.carrito || '/carrito';
  const redirectHref = form.dataset.redirect || '/pedido-confirmado';

  if (loadCart().items.length === 0) {
    window.location.href = carritoHref;
    return;
  }

  const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  submitBtn?.removeAttribute('disabled');

  const stepContact = form.querySelector<HTMLElement>('[data-step="contact"]');
  const stepPayment = form.querySelector<HTMLElement>('[data-step="payment"]');
  const goPaymentBtn = form.querySelector<HTMLButtonElement>('[data-go-payment]');
  const backContactBtn = form.querySelector<HTMLButtonElement>('[data-back-contact]');

  const nameInput = form.querySelector<HTMLInputElement>('input[name="name"]');
  const phoneInput = form.querySelector<HTMLInputElement>('input[name="phone"]');
  const deliverySelect = form.querySelector<HTMLSelectElement>('select[name="deliveryPoint"]');
  const deliveryOtherField = document.getElementById('delivery-other-field');
  const deliveryOtherInput = form.querySelector<HTMLInputElement>('input[name="deliveryPointOther"]');

  const radios = $$<HTMLInputElement>('input[name="paymentMethod"]', form);
  const panels = $$<HTMLElement>('[data-panel]', form);
  const errorEl = $('[data-payment-error]', form);

  const cardNumber = form.querySelector<HTMLInputElement>('input[name="cardNumber"]');
  const cardExpiry = form.querySelector<HTMLInputElement>('input[name="cardExpiry"]');
  const cardCvv = form.querySelector<HTMLInputElement>('input[name="cardCvv"]');
  const cardName = form.querySelector<HTMLInputElement>('input[name="cardName"]');
  const cardBrandEl = $('[data-card-brand]', form);
  const cardBrandTextEl = $('[data-card-brand-text]', form);

  const cashAmount = form.querySelector<HTMLInputElement>('input[name="cashAmount"]');
  const cashChangeEl = $('[data-cash-change]', form);

  const itemsList = $('[data-checkout-items]');
  const subtotalEl = $('[data-checkout-subtotal]');
  const totalEl = $('[data-checkout-total]');

  if (itemsList && subtotalEl && totalEl) {
    renderSummary(itemsList, subtotalEl, totalEl);
  }

  function showPaymentStep(show: boolean) {
    if (stepContact) stepContact.hidden = show;
    if (stepPayment) stepPayment.hidden = !show;
    if (show) {
      stepPayment?.focus({ preventScroll: true });
      stepPayment?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function validateContactStep(): boolean {
    let valid = true;
    [nameInput, phoneInput, deliverySelect].forEach((el) => {
      if (el && !el.checkValidity()) valid = false;
    });

    if (deliverySelect?.value === 'other' && deliveryOtherInput) {
      if (!deliveryOtherInput.value.trim()) {
        deliveryOtherInput.setCustomValidity('Especifica el punto de encuentro.');
        valid = false;
      } else {
        deliveryOtherInput.setCustomValidity('');
      }
      if (!deliveryOtherInput.checkValidity()) valid = false;
    }

    return valid;
  }

  goPaymentBtn?.addEventListener('click', () => {
    syncAriaInvalid(form);
    if (validateContactStep()) {
      showPaymentStep(true);
    } else {
      form.reportValidity();
      const firstInvalid = form.querySelector<HTMLElement>(':user-invalid');
      firstInvalid?.focus({ preventScroll: true });
    }
  });

  backContactBtn?.addEventListener('click', () => showPaymentStep(false));

  deliverySelect?.addEventListener('change', () => {
    const isOther = deliverySelect.value === 'other';
    if (deliveryOtherField) deliveryOtherField.hidden = !isOther;
    if (isOther) {
      deliveryOtherInput?.focus();
    } else if (deliveryOtherInput) {
      deliveryOtherInput.setCustomValidity('');
    }
  });

  function showPanel(method: string) {
    panels.forEach((panel) => {
      const active = panel.dataset.panel === method;
      panel.hidden = !active;
    });
    if (submitBtn) {
      submitBtn.textContent = method === 'cash' ? 'Confirmar pedido' : 'Confirmar pago';
    }
  }

  radios.forEach((radio) => {
    radio.addEventListener('change', () => {
      if (radio.checked) showPanel(radio.value);
    });
  });

  const checkedRadio = radios.find((r) => r.checked);
  if (checkedRadio) showPanel(checkedRadio.value);

  // Card formatting and brand detection
  cardNumber?.addEventListener('input', () => {
    if (!cardNumber) return;
    const start = cardNumber.selectionStart ?? 0;
    const before = cardNumber.value.length;
    const brand = detectCardBrand(cardNumber.value);
    cardNumber.value = formatCardNumber(cardNumber.value);
    const after = cardNumber.value.length;
    const cursor = start + (after - before);
    cardNumber.setSelectionRange(cursor, cursor);
    if (cardBrandEl) cardBrandEl.hidden = !brand;
    if (cardBrandTextEl) cardBrandTextEl.textContent = brand;
  });

  cardExpiry?.addEventListener('input', () => {
    if (!cardExpiry) return;
    const start = cardExpiry.selectionStart ?? 0;
    const before = cardExpiry.value.length;
    cardExpiry.value = formatExpiry(cardExpiry.value);
    const after = cardExpiry.value.length;
    const cursor = start + (after - before);
    cardExpiry.setSelectionRange(cursor, cursor);
  });

  function showPaymentError(message: string) {
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.hidden = false;
    errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hidePaymentError() {
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  cashAmount?.addEventListener('input', () => {
    if (!cashAmount || !cashChangeEl) return;
    const total = getCartSubtotal(loadCart());
    const amount = parseMoney(cashAmount.value);
    if (Number.isNaN(amount)) {
      cashChangeEl.textContent = '';
      return;
    }
    const changeCents = Math.round(amount * 100) - total;
    if (changeCents < 0) {
      cashChangeEl.textContent = 'El monto debe cubrir el total.';
      return;
    }
    cashChangeEl.textContent = `Vuelto: ${formatPrice(changeCents)}`;
  });

  form.addEventListener('blur', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.matches('input, select, textarea')) syncAriaInvalid(form);
  }, true);

  form.addEventListener('input', (e) => {
    const target = e.target as HTMLElement | null;
    if (target?.matches('input, select, textarea')) syncAriaInvalid(form);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    hidePaymentError();

    if (!validateContactStep()) {
      showPaymentStep(false);
      form.reportValidity();
      return;
    }

    const method = form.querySelector<HTMLInputElement>('input[name="paymentMethod"]:checked')?.value ?? 'yape';

    if (method === 'card') {
      const brand = detectCardBrand(cardNumber?.value ?? '');
      if (!cardNumber?.value || !luhnCheck(cardNumber.value)) {
        showPaymentError('El número de tarjeta no es válido. Usa un número con dígito verificador correcto.');
        cardNumber?.focus();
        return;
      }
      if (!validateExpiry(cardExpiry?.value ?? '')) {
        showPaymentError('La fecha de vencimiento no es válida.');
        cardExpiry?.focus();
        return;
      }
      if (!cardCvv?.value || !validateCvv(cardCvv.value, brand)) {
        showPaymentError('El código de seguridad no es válido.');
        cardCvv?.focus();
        return;
      }
      if (!cardName?.value.trim()) {
        showPaymentError('Ingresa el nombre que aparece en la tarjeta.');
        cardName?.focus();
        return;
      }
    }

    if ((method === 'yape' || method === 'plin') || method === 'transfer') {
      const input = form.querySelector<HTMLInputElement>(`[data-panel="${method}"] input[name="operationCode"]`)
        ?? form.querySelector<HTMLInputElement>(`[data-panel="${method}"] input[name="transferNumber"]`);
      if (!input?.value.trim()) {
        showPaymentError('Ingresa el número de operación para confirmar el pago.');
        input?.focus();
        return;
      }
    }

    if (method === 'cash') {
      const total = getCartSubtotal(loadCart());
      const amount = parseMoney(cashAmount?.value ?? '');
      if (Number.isNaN(amount) || Math.round(amount * 100) < total) {
        showPaymentError('El monto en efectivo debe cubrir el total del pedido.');
        cashAmount?.focus();
        return;
      }
    }

    const cart = loadCart();
    const total = getCartSubtotal(cart);
    const deliveryPoint =
      deliverySelect?.value === 'other'
        ? deliveryOtherInput?.value.trim() ?? ''
        : deliverySelect?.value ?? '';

    const processing = $('[data-processing]');
    const layout = $('[data-checkout-page]');
    if (processing) processing.hidden = false;
    if (layout) layout.hidden = true;

    // Clear sensitive card fields from the DOM as soon as processing begins.
    if (cardNumber) cardNumber.value = '';
    if (cardExpiry) cardExpiry.value = '';
    if (cardCvv) cardCvv.value = '';
    if (cardName) cardName.value = '';

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = prefersReduced ? 400 : 1500 + Math.floor(Math.random() * 1001);

    window.setTimeout(async () => {
      const orderNumber = generateOrderNumber();
      const user = await getCurrentUser().catch(() => null);

      const order = await createOrder({
        orderNumber,
        userId: user?.id ?? null,
        guestContact: user
          ? null
          : { name: nameInput?.value.trim() ?? '', phone: phoneInput?.value.trim() ?? '' },
        items: cart.items.map((item: CartItem) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          type: item.type,
        })),
        totalCents: total,
        deliveryPoint,
        paymentMethod: paymentLabels[method] ?? method,
        status: method === 'cash' ? orderSteps[1] : orderSteps[1],
        paidAt: method === 'cash' ? null : Date.now(),
      });

      // Advance status immediately for visual feedback on the confirmation page.
      await refreshOrderStatus(order);

      // Carry only non-personal order data to the confirmation page.
      // No customer name, phone, or card data is included in the URL or storage.
      const orderParams = new URLSearchParams();
      orderParams.set('orden', orderNumber);
      orderParams.set('total', String(total));
      orderParams.set('entrega', deliveryPoint);
      orderParams.set('pago', paymentLabels[method] ?? method);
      orderParams.set('estado', method === 'cash' ? 'confirmed' : 'paid');
      orderParams.set(
        'items',
        cart.items
          .map(
            (item: CartItem) =>
              `${encodeURIComponent(item.name)}:${item.quantity}:${item.price * item.quantity}`,
          )
          .join(';'),
      );

      clearCart();
      // Carry the non-personal order summary in the URL fragment so it is never
      // sent in an HTTP request and no personal data is written to storage.
      window.location.href = `${redirectHref}#${orderParams.toString()}`;
    }, duration);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
