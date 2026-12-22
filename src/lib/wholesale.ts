// Wholesale terms and prices, shared by /wholesale, the line sheet, the PDF
// and the inquiry form. The terms are edited in the Studio under
// Site settings → Wholesale; these defaults are only used until then.

export interface WholesaleSettings {
  wholesaleDiscount?: number | null;
  wholesaleOpeningMinimum?: number | null;
  wholesaleReorderMinimum?: number | null;
  wholesalePaymentTerms?: string | null;
  wholesaleLeadTime?: string | null;
}

export const WHOLESALE_DEFAULTS = {
  discount: 50,
  openingMinimum: 250 as number | null,
  reorderMinimum: 150 as number | null,
  paymentTerms: 'First order paid by card or bank transfer before it ships. Net 30 invoicing for repeat accounts.',
  leadTime: 'Made to order. Most orders ship in 2–3 weeks; large orders may take longer.',
};

export interface WholesaleTerms {
  discount: number;
  openingMinimum: number | null;
  reorderMinimum: number | null;
  paymentTerms: string;
  leadTime: string;
}

export function wholesaleTerms(settings?: WholesaleSettings | null): WholesaleTerms {
  // Once Site settings is published, an empty minimum means "no minimum".
  const published = settings != null && 'wholesaleDiscount' in settings && settings.wholesaleDiscount != null;
  return {
    discount: settings?.wholesaleDiscount ?? WHOLESALE_DEFAULTS.discount,
    openingMinimum: published ? (settings?.wholesaleOpeningMinimum ?? null) : (settings?.wholesaleOpeningMinimum ?? WHOLESALE_DEFAULTS.openingMinimum),
    reorderMinimum: published ? (settings?.wholesaleReorderMinimum ?? null) : (settings?.wholesaleReorderMinimum ?? WHOLESALE_DEFAULTS.reorderMinimum),
    paymentTerms: settings?.wholesalePaymentTerms?.trim() || WHOLESALE_DEFAULTS.paymentTerms,
    leadTime: settings?.wholesaleLeadTime?.trim() || WHOLESALE_DEFAULTS.leadTime,
  };
}

/** The wholesale price: the one typed in the Studio, or the price minus the discount. */
export function wholesalePrice(retail: number, own: number | null | undefined, discount: number): number {
  if (typeof own === 'number' && own >= 0) return own;
  return Math.round(retail * (1 - discount / 100) * 100) / 100;
}

// Choices on the inquiry form. The server only accepts these.
export const STORE_TYPES = [
  'Gift shop',
  'National park or visitor center',
  'Outdoor retailer',
  'Interior designer',
  'Museum or gallery',
  'Other',
] as const;

export const QUANTITY_OPTIONS = [
  'Under 10 pieces',
  '10–25 pieces',
  '25–50 pieces',
  '50+ pieces',
  'Not sure yet',
] as const;

/** Extra choice under "Products of interest", next to the categories. */
export const CUSTOM_INTEREST = 'Custom or local maps';
