// Shipping rules, from Site settings in Sanity. The defaults below are only
// used until Site settings has been published.
export interface ShippingSettings {
  shippingName?: string | null;
  shippingRate?: number | null;
  freeShippingOver?: number | null;
  deliveryMinDays?: number | null;
  deliveryMaxDays?: number | null;
}

export const SHIPPING_DEFAULTS = {
  shippingName: 'Standard shipping',
  shippingRate: 15,
  freeShippingOver: 100 as number | null,
};

export interface ShippingQuote {
  name: string;
  /** In US dollars. 0 means free. */
  amount: number;
  minDays?: number;
  maxDays?: number;
}

/** The one shipping option offered for a cart whose items add up to `subtotal` dollars. */
export function shippingFor(subtotal: number, settings?: ShippingSettings | null): ShippingQuote {
  const name = settings?.shippingName || SHIPPING_DEFAULTS.shippingName;
  const rate = settings?.shippingRate ?? SHIPPING_DEFAULTS.shippingRate;
  const freeOver = settings ? (settings.freeShippingOver ?? null) : SHIPPING_DEFAULTS.freeShippingOver;
  const days = {
    ...(settings?.deliveryMinDays ? { minDays: settings.deliveryMinDays } : {}),
    ...(settings?.deliveryMaxDays ? { maxDays: settings.deliveryMaxDays } : {}),
  };
  if (typeof freeOver === 'number' && subtotal >= freeOver) {
    return { name: 'Free shipping', amount: 0, ...days };
  }
  return { name, amount: rate, ...days };
}

/** The free-shipping amount, or null if there isn't one. */
export function freeShippingThreshold(settings?: ShippingSettings | null): number | null {
  return settings ? (settings.freeShippingOver ?? null) : SHIPPING_DEFAULTS.freeShippingOver;
}
