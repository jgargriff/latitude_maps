// Draws the cart (drawer and /cart page), the item count in the header, and
// handles opening/closing the drawer.
import { formatPrice } from '../lib/format';
import type { CartData } from '../lib/cartTypes';
import {
  addToCart,
  cartCount,
  getCart,
  loadCartData,
  MAX_QUANTITY,
  onCartChange,
  priceCart,
  removeFromCart,
  setQuantity,
  startCheckout,
  type CartLine,
  type PricedLine,
} from './cart';

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

let started = false;
let lastOpener: HTMLElement | null = null;
let notice = '';

// ── Drawer ──────────────────────────────────────────────────────────────────
const drawer = () => document.getElementById('cart-drawer');

export function openCart(opener?: HTMLElement | null) {
  const el = drawer();
  if (!el) return;
  lastOpener = opener ?? (document.activeElement as HTMLElement | null);
  el.classList.remove('hidden');
  document.documentElement.style.overflow = 'hidden';
  requestAnimationFrame(() => {
    el.querySelectorAll<HTMLElement>('[data-cart-panel], [data-cart-overlay]').forEach((n) => (n.dataset.open = 'true'));
    el.querySelector<HTMLElement>('[data-cart-panel] [data-cart-close]')?.focus();
  });
}

export function closeCart() {
  const el = drawer();
  if (!el || el.classList.contains('hidden')) return;
  el.querySelectorAll<HTMLElement>('[data-cart-panel], [data-cart-overlay]').forEach((n) => (n.dataset.open = 'false'));
  document.documentElement.style.overflow = '';
  setTimeout(() => el.classList.add('hidden'), 300);
  lastOpener?.focus();
}

function trapFocus(event: KeyboardEvent) {
  const el = drawer();
  if (!el || el.classList.contains('hidden')) return;
  if (event.key === 'Escape') {
    closeCart();
    return;
  }
  if (event.key !== 'Tab') return;
  const panel = el.querySelector<HTMLElement>('[data-cart-panel]');
  const focusable = [
    ...(panel?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])') ?? []),
  ].filter((n) => n.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    last.focus();
    event.preventDefault();
  } else if (!event.shiftKey && document.activeElement === last) {
    first.focus();
    event.preventDefault();
  }
}

// ── Header count ────────────────────────────────────────────────────────────
function updateCounts(lines: CartLine[]) {
  const count = cartCount(lines);
  document.querySelectorAll<HTMLElement>('[data-cart-count]').forEach((badge) => {
    badge.textContent = String(count);
    badge.style.display = count === 0 ? 'none' : '';
  });
  document.querySelectorAll<HTMLElement>('[data-cart-open]').forEach((link) => {
    link.setAttribute('aria-label', `Cart, ${count} ${count === 1 ? 'item' : 'items'}`);
  });
}

// ── Rendering ───────────────────────────────────────────────────────────────
function lineHtml(line: PricedLine): string {
  const name = esc(line.name);
  const label = esc(line.optionName ? `${line.name} (${line.optionName})` : line.name);
  const image = line.image
    ? `<img src="${esc(line.image)}" alt="${esc(line.imageAlt)}" width="64" height="80" loading="lazy" class="h-full w-full object-cover" />`
    : '';
  return `
    <li class="flex gap-4 py-4" data-line data-id="${esc(line.id)}" data-variant="${esc(line.variant ?? '')}">
      <a href="${esc(line.url)}" class="block h-20 w-16 shrink-0 overflow-hidden rounded-sm bg-linen" tabindex="-1" aria-hidden="true">${image}</a>
      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <a href="${esc(line.url)}" class="font-serif text-lg leading-snug text-ink hover:underline">${name}</a>
            ${line.optionName ? `<p class="text-sm text-ink-soft">${esc(line.optionName)}</p>` : ''}
            ${line.available ? '' : '<p class="text-sm font-medium text-error">Sold out. Please remove it to check out.</p>'}
          </div>
          <p class="shrink-0 text-ink">${formatPrice(line.price * line.quantity)}</p>
        </div>
        <div class="mt-2 flex items-center justify-between">
          <div class="flex items-center rounded-card border border-ink/20" role="group" aria-label="Quantity of ${label}">
            <button type="button" data-qty="-1" class="inline-flex h-11 w-11 items-center justify-center text-lg text-ink hover:bg-linen" aria-label="One fewer ${label}">−</button>
            <span class="w-8 text-center text-[15px] text-ink" aria-live="polite">${line.quantity}</span>
            <button type="button" data-qty="1" class="inline-flex h-11 w-11 items-center justify-center text-lg text-ink hover:bg-linen disabled:opacity-30" aria-label="One more ${label}" ${line.quantity >= MAX_QUANTITY ? 'disabled' : ''}>+</button>
          </div>
          <button type="button" data-remove class="inline-flex min-h-tap items-center text-sm text-ink-soft underline underline-offset-2 hover:text-ink" aria-label="Remove ${label}">Remove</button>
        </div>
      </div>
    </li>`;
}

function renderView(view: HTMLElement, lines: CartLine[], data: CartData | null, error?: string) {
  const q = <T extends HTMLElement = HTMLElement>(sel: string) => view.querySelector<T>(sel);
  q('[data-cart-loading]')?.classList.add('hidden');

  const noticeEl = q('[data-cart-notice]');
  if (noticeEl) {
    noticeEl.textContent = error ?? notice;
    noticeEl.classList.toggle('hidden', !(error ?? notice));
  }
  if (!data) return;

  const { priced } = priceCart(lines, data);
  const list = q('[data-cart-lines]')!;
  list.innerHTML = priced.map(lineHtml).join('');

  const empty = priced.length === 0;
  q('[data-cart-empty]')?.classList.toggle('hidden', !empty);
  q('[data-cart-footer]')?.classList.toggle('hidden', empty);

  // Subtotal and free-shipping note (display only; checkout recalculates).
  const subtotal = priced.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const subtotalEl = q('[data-cart-subtotal]');
  if (subtotalEl) subtotalEl.textContent = formatPrice(subtotal);
  const shippingEl = q('[data-cart-shipping]');
  if (shippingEl) {
    const freeOver = data.freeShippingOver;
    shippingEl.textContent =
      typeof freeOver === 'number'
        ? subtotal >= freeOver
          ? 'Your order ships free.'
          : `Add ${formatPrice(freeOver - subtotal)} more for free shipping.`
        : '';
  }

  // Checkout can't continue with sold-out items in the cart.
  const blocked = priced.some((l) => !l.available);
  const checkout = q<HTMLButtonElement>('[data-cart-checkout]');
  if (checkout && checkout.dataset.busy !== 'true') checkout.disabled = blocked;

  // Suggestion: hidden if it's already in the cart or sold out.
  const box = q('[data-cart-suggestion]');
  const suggestion = data.suggestion ? data.items[data.suggestion] : undefined;
  const showSuggestion =
    !!suggestion && suggestion.inStock && !lines.some((l) => l.id === suggestion.id);
  box?.classList.toggle('hidden', !showSuggestion);
  if (box && suggestion && showSuggestion) {
    box.querySelectorAll<HTMLAnchorElement>('[data-suggestion-link]').forEach((a) => (a.href = suggestion.url));
    const name = q('[data-suggestion-name]');
    if (name) name.textContent = suggestion.name;
    const img = q<HTMLImageElement>('[data-suggestion-image]');
    if (img) {
      img.classList.toggle('hidden', !suggestion.image);
      if (suggestion.image) img.src = suggestion.image;
      img.alt = suggestion.imageAlt;
    }
    const options = suggestion.variants.filter((v) => v.inStock);
    const from = options.length ? Math.min(...options.map((v) => v.price)) : suggestion.price;
    const price = q('[data-suggestion-price]');
    if (price) price.textContent = `${options.length > 1 ? 'From ' : ''}${formatPrice(from)}`;
    const add = q<HTMLButtonElement>('[data-suggestion-add]');
    if (add) {
      add.textContent = suggestion.variants.length ? 'Choose' : 'Add';
      add.setAttribute('aria-label', `${add.textContent} ${suggestion.name}`);
      add.dataset.id = suggestion.id;
      add.dataset.url = suggestion.variants.length ? suggestion.url : '';
    }
  }
}

async function renderAll() {
  const views = [...document.querySelectorAll<HTMLElement>('[data-cart-view]')];
  const lines = getCart();
  updateCounts(lines);
  if (!views.length) return;
  try {
    const data = await loadCartData();
    // Quietly drop items that are no longer for sale.
    const { removed } = priceCart(lines, data);
    if (removed > 0) {
      notice = 'Some items in your cart are no longer available and were removed.';
      const valid = lines.filter((l) => {
        const item = data.items[l.id];
        if (!item) return false;
        if (l.variant) return item.variants.some((v) => v.key === l.variant);
        return item.variants.length === 0;
      });
      localStorage.setItem('latitude-cart-v1', JSON.stringify(valid));
      updateCounts(valid);
      views.forEach((v) => renderView(v, valid, data));
      return;
    }
    views.forEach((v) => renderView(v, lines, data));
  } catch {
    views.forEach((v) => renderView(v, lines, null, 'Your cart could not be loaded. Please refresh the page.'));
  }
}

// ── Wiring ──────────────────────────────────────────────────────────────────
function bindView(view: HTMLElement) {
  view.addEventListener('click', async (event) => {
    const target = event.target as HTMLElement;
    const lineEl = target.closest<HTMLElement>('[data-line]');
    const id = lineEl?.dataset.id ?? '';
    const variant = lineEl?.dataset.variant || null;

    const qtyBtn = target.closest<HTMLElement>('[data-qty]');
    if (qtyBtn && lineEl) {
      const current = getCart().find((l) => l.id === id && (l.variant ?? null) === variant)?.quantity ?? 0;
      setQuantity(id, variant, current + Number(qtyBtn.dataset.qty));
      return;
    }
    if (target.closest('[data-remove]') && lineEl) {
      removeFromCart(id, variant);
      return;
    }
    const suggest = target.closest<HTMLButtonElement>('[data-suggestion-add]');
    if (suggest) {
      if (suggest.dataset.url) window.location.assign(suggest.dataset.url);
      else if (suggest.dataset.id) addToCart(suggest.dataset.id);
      return;
    }
    const checkout = target.closest<HTMLButtonElement>('[data-cart-checkout]');
    if (checkout) {
      const errorEl = view.querySelector<HTMLElement>('[data-cart-error]');
      const label = checkout.querySelector('[data-cart-checkout-label]');
      errorEl?.classList.add('hidden');
      checkout.disabled = true;
      checkout.dataset.busy = 'true';
      if (label) label.textContent = 'Going to checkout…';
      const error = await startCheckout(getCart());
      if (error) {
        checkout.disabled = false;
        checkout.dataset.busy = 'false';
        if (label) label.textContent = 'Checkout';
        if (errorEl) {
          errorEl.textContent = error;
          errorEl.classList.remove('hidden');
        }
      }
    }
  });
}

export function initCartUi() {
  if (started) return;
  started = true;

  if (new URLSearchParams(location.search).get('canceled') === '1') {
    notice = 'Checkout canceled. Your cart is saved, so you can pick up where you left off.';
  }

  document.querySelectorAll<HTMLElement>('[data-cart-view]').forEach(bindView);
  document.querySelectorAll<HTMLElement>('[data-cart-close]').forEach((btn) => btn.addEventListener('click', closeCart));
  document.querySelectorAll<HTMLAnchorElement>('[data-cart-open]').forEach((link) =>
    link.addEventListener('click', (event) => {
      // On the /cart page itself, the link just stays put.
      if (location.pathname.replace(/\/$/, '') === '/cart') return;
      event.preventDefault();
      openCart(link);
    }),
  );
  document.addEventListener('keydown', trapFocus);
  window.addEventListener('cart:open', () => openCart());

  onCartChange(() => {
    notice = '';
    void renderAll();
  });
  void renderAll();

  // Coming back with the browser's Back button (e.g. from Stripe) shows a fresh cart.
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    document.querySelectorAll<HTMLButtonElement>('[data-cart-checkout]').forEach((btn) => {
      btn.dataset.busy = 'false';
      btn.disabled = false;
      const label = btn.querySelector('[data-cart-checkout-label]');
      if (label) label.textContent = 'Checkout';
    });
    void renderAll();
  });
}
