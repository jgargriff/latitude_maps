// Connection to Stripe, used only on the server.
import Stripe from 'stripe';
import { requireEnv } from './env';

let stripe: Stripe | undefined;

export function getStripe(): Stripe {
  stripe ??= new Stripe(requireEnv('STRIPE_SECRET_KEY'), {
    appInfo: { name: 'Latitude Maps website' },
  });
  return stripe;
}

/** Stripe tax codes, so Stripe Tax always treats these correctly. */
export const TAX_CODES = {
  /** General - Tangible Goods */
  goods: 'txcd_99999999',
  /** Shipping */
  shipping: 'txcd_92010001',
} as const;

export const toCents = (dollars: number) => Math.round(dollars * 100);
export const toDollars = (cents?: number | null) => Math.round(cents ?? 0) / 100;
