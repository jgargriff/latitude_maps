// The cart, kept in the browser (localStorage) so it survives a refresh.
// It only stores WHICH products, options and how many. Names and prices come
// from /cart-data.json, and checkout re-checks everything on the server.
import type { CartData } from '../lib/cartTypes';

export interface CartLine {
  id: string;
  variant: string | null;
  quantity: number;
}

const STORAGE_KEY = 'latitude-cart-v1';
const MAX_QUANTITY = 10;
const CHANGE_EVENT = 'cart:change';

const lineKey = (l: Pick<CartLine, 'id' | 'variant'>) => `${l.id}:${l.variant ?? ''}`;

export function getCart(): CartLine[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((l) => l && typeof l.id === 'string' && Number.isInteger(l.quantity) && l.quantity > 0)
      .map((l) => ({ id: l.id, variant: l.variant ?? null, quantity: Math.min(MAX_QUANTITY, l.quantity) }));
  } catch {
    return [];
  }
}

function saveCart(lines: CartLine[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    // Private browsing can block storage; the cart still works until the page closes.
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: lines }));
}

export function addToCart(id: string, variant: string | null = null, quantity = 1) {
  const lines = getCart();
  const existing = lines.find((l) => lineKey(l) === lineKey({ id, variant }));
  if (existing) existing.quantity = Math.min(MAX_QUANTITY, existing.quantity + quantity);
  else lines.push({ id, variant, quantity: Math.min(MAX_QUANTITY, quantity) });
  saveCart(lines);
}

export function setQuantity(id: string, variant: string | null, quantity: number) {
  const lines = getCart()
    .map((l) => (lineKey(l) === lineKey({ id, variant }) ? { ...l, quantity: Math.min(MAX_QUANTITY, quantity) } : l))
    .filter((l) => l.quantity > 0);
  saveCart(lines);
}

export function removeFromCart(id: string, variant: string | null) {
  saveCart(getCart().filter((l) => lineKey(l) !== lineKey({ id, variant })));
}

export function clearCart() {
  saveCart([]);
}

export function cartCount(lines = getCart()) {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function onCartChange(listener: (lines: CartLine[]) => void) {
  window.addEventListener(CHANGE_EVENT, () => listener(getCart()));
  // Keep other open tabs in step.
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) listener(getCart());
  });
}

export { MAX_QUANTITY };

// ── Current names and prices ────────────────────────────────────────────────
let dataPromise: Promise<CartData> | undefined;

export function loadCartData(): Promise<CartData> {
  dataPromise ??= fetch('/cart-data.json', { cache: 'no-cache' }).then((res) => {
    if (!res.ok) throw new Error('Could not load prices');
    return res.json() as Promise<CartData>;
  });
  dataPromise.catch(() => (dataPromise = undefined));
  return dataPromise;
}

export interface PricedLine extends CartLine {
  name: string;
  optionName?: string;
  url: string;
  image: string | null;
  imageAlt: string;
  price: number;
  available: boolean;
}

/** Match cart lines to current data. Lines for products that no longer exist are dropped. */
export function priceCart(lines: CartLine[], data: CartData): { priced: PricedLine[]; removed: number } {
  const priced: PricedLine[] = [];
  let removed = 0;
  for (const line of lines) {
    const item = data.items[line.id];
    const option = line.variant ? item?.variants.find((v) => v.key === line.variant) : undefined;
    if (!item || (line.variant && !option) || (!line.variant && item.variants.length > 0)) {
      removed++;
      continue;
    }
    priced.push({
      ...line,
      name: item.name,
      optionName: option?.name,
      url: item.url,
      image: item.image,
      imageAlt: item.imageAlt,
      price: option?.price ?? item.price,
      available: item.inStock && (option ? option.inStock : true),
    });
  }
  return { priced, removed };
}

// ── Checkout ────────────────────────────────────────────────────────────────
/** Ask the server for a Stripe Checkout page and go there. Returns an error message if it fails. */
export async function startCheckout(lines: CartLine[]): Promise<string | undefined> {
  try {
    const res = await fetch('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: lines.map(({ id, variant, quantity }) => ({ id, variant, quantity })) }),
    });
    const body = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
    if (res.ok && body.url) {
      window.location.assign(body.url);
      return undefined;
    }
    return body.error ?? 'Sorry, checkout is not working right now. Please try again.';
  } catch {
    return 'Could not reach checkout. Check your internet connection and try again.';
  }
}
