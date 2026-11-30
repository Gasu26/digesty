import { site } from '../config/site';

/**
 * Client-side simulated cart.
 * No payment is processed and nothing is sent from here; this module only
 * stores the selected items in the browser so the visitor can review them.
 *
 * Prices are stored as integer Peruvian soles cents. Line totals are the
 * rounded converted unit price in cents multiplied by quantity, and the
 * subtotal is the exact integer sum of those line totals.
 */

export const CART_KEY = 'digesty-cart-v2';
const OLD_CART_KEY = 'digesty-cart';

export type CartItemType = 'dish' | 'plan';

export type CartItem = {
  id: string;
  name: string;
  /** Price in Peruvian soles cents (integer). */
  price: number;
  quantity: number;
  type: CartItemType;
};

export type Cart = {
  items: CartItem[];
  updatedAt: number;
};

export function emptyCart(): Cart {
  return { items: [], updatedAt: 0 };
}

function isValidCartItem(item: unknown): item is CartItem {
  return (
    typeof item === 'object' &&
    item !== null &&
    typeof (item as CartItem).id === 'string' &&
    typeof (item as CartItem).name === 'string' &&
    typeof (item as CartItem).price === 'number' &&
    Number.isInteger((item as CartItem).price) &&
    (item as CartItem).price >= 0 &&
    typeof (item as CartItem).quantity === 'number' &&
    Number.isInteger((item as CartItem).quantity) &&
    (item as CartItem).quantity >= 1 &&
    ((item as CartItem).type === 'dish' || (item as CartItem).type === 'plan')
  );
}

function migrateOldCart(): Cart | null {
  try {
    const raw = localStorage.getItem(OLD_CART_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Cart>;
    const oldItems = Array.isArray(parsed.items) ? parsed.items : [];

    // Pre-cents carts stored USD floats (e.g. 4.99). New carts store soles cents
    // (e.g. 1871). Only migrate when every price is clearly a USD float; otherwise
    // discard the old cart so wrong amounts are never shown.
    const looksLikeUsdFloats = oldItems.every(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as CartItem).price === 'number' &&
        (item as CartItem).price < 1000,
    );

    const migrated: CartItem[] = looksLikeUsdFloats
      ? oldItems
          .filter(
            (item) =>
              typeof item === 'object' &&
              item !== null &&
              typeof (item as CartItem).id === 'string' &&
              typeof (item as CartItem).name === 'string' &&
              typeof (item as CartItem).quantity === 'number' &&
              ((item as CartItem).type === 'dish' || (item as CartItem).type === 'plan'),
          )
          .map((item) => ({
            id: (item as CartItem).id,
            name: (item as CartItem).name,
            price: toSolesCents((item as CartItem).price),
            quantity: Math.max(1, Math.floor((item as CartItem).quantity || 1)),
            type: (item as CartItem).type,
          }))
      : [];

    localStorage.removeItem(OLD_CART_KEY);
    const cart: Cart = { items: migrated, updatedAt: Date.now() };
    saveCart(cart);
    return cart;
  } catch {
    try {
      localStorage.removeItem(OLD_CART_KEY);
    } catch {
      // ignore
    }
    return null;
  }
}

export function loadCart(): Cart {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) {
      const migrated = migrateOldCart();
      if (migrated) return migrated;
      return emptyCart();
    }
    const parsed = JSON.parse(raw) as Partial<Cart>;
    const items = Array.isArray(parsed.items)
      ? parsed.items.filter(isValidCartItem)
      : [];
    return { items, updatedAt: Number(parsed.updatedAt) || Date.now() };
  } catch {
    return emptyCart();
  }
}

export function saveCart(cart: Cart): void {
  try {
    localStorage.setItem(
      CART_KEY,
      JSON.stringify({ ...cart, updatedAt: Date.now() }),
    );
  } catch {
    // Storage may be blocked or full; cart updates are best-effort.
  }
}

export function getCartCount(cart?: Cart): number {
  const c = cart ?? loadCart();
  return c.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function getCartSubtotal(cart?: Cart): number {
  const c = cart ?? loadCart();
  return c.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

/** Convert a US dollar source price to integer Peruvian soles cents. */
export function toSolesCents(usdPrice: number): number {
  return Math.round(usdPrice * 100 * site.exchangeRate);
}

export function addToCart(item: Omit<CartItem, 'quantity'> & { quantity?: number }): Cart {
  const cart = loadCart();
  const existing = cart.items.find((i) => i.id === item.id);
  const qty = Math.max(1, Math.floor(item.quantity ?? 1));
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.items.push({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: qty,
      type: item.type,
    });
  }
  saveCart(cart);
  return cart;
}

export function updateQuantity(id: string, quantity: number): Cart {
  const cart = loadCart();
  const qty = Math.max(0, Math.floor(quantity));
  const index = cart.items.findIndex((item) => item.id === id);
  if (index === -1) return cart;
  if (qty === 0) {
    cart.items.splice(index, 1);
  } else {
    cart.items[index].quantity = qty;
  }
  saveCart(cart);
  return cart;
}

export function removeFromCart(id: string): Cart {
  const cart = loadCart();
  cart.items = cart.items.filter((item) => item.id !== id);
  saveCart(cart);
  return cart;
}

export function clearCart(): Cart {
  const cart = emptyCart();
  saveCart(cart);
  return cart;
}

export function formatPrice(cents: number): string {
  const value = Math.round(cents);
  const soles = Math.floor(value / 100);
  const remainder = Math.abs(value % 100);
  return `S/ ${soles}.${remainder.toString().padStart(2, '0')}`;
}

export function updateCartBadge(): void {
  const count = getCartCount();
  document.querySelectorAll('[data-cart-count]').forEach((el) => {
    const span = el as HTMLElement;
    span.textContent = String(count);
    span.hidden = count === 0;
  });
}

/** Attach click handlers to every "Add to cart" button rendered by Menu and Plans. */
export function initAddToCartButtons(): void {
  document.querySelectorAll('[data-add-to-cart]').forEach((button) => {
    const btn = button as HTMLButtonElement;
    const id = btn.dataset.itemId;
    const name = btn.dataset.itemName;
    const price = Number(btn.dataset.itemPrice);
    const type = btn.dataset.itemType as CartItemType | undefined;
    if (!id || !name || Number.isNaN(price) || !type) return;

    btn.disabled =
      btn.dataset.available === 'false' ||
      btn.getAttribute('aria-disabled') === 'true';

    btn.addEventListener('click', () => {
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
      addToCart({ id, name, price: toSolesCents(price), type });
      updateCartBadge();
      announceCartChange(name);
    });
  });
}

function announceCartChange(name: string): void {
  let announcer = document.getElementById('digesty-cart-announcer');
  if (!announcer) {
    announcer = document.createElement('div');
    announcer.id = 'digesty-cart-announcer';
    announcer.setAttribute('aria-live', 'polite');
    announcer.setAttribute('aria-atomic', 'true');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);
  }
  announcer.textContent = '';
  window.setTimeout(() => {
    announcer.textContent = `${name} se agregó al pedido.`;
  }, 100);
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === CART_KEY) updateCartBadge();
  });
}
