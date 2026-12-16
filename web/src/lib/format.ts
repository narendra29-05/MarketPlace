/** Formatting helpers. All money is INR with Indian digit grouping (₹1,00,000). */

const inrWhole = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const inrPaise = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const count = new Intl.NumberFormat("en-IN");

/** `₹1,499`, `₹1,00,000`; paise shown only when the value has them (`₹299.50`). */
export function formatInr(value: number): string {
  const amount = Number(value);
  const formatter = Number.isInteger(Math.round(amount * 100) / 100) ? inrWhole : inrPaise;
  return `₹${formatter.format(amount)}`;
}

/** Billing period values mirror PricingPlans.BillingPeriod: 1 = month, 2 = year, 3 = one-time. */
export const BILLING_PERIOD = { Month: 1, Year: 2, OneTime: 3 } as const;

export interface PlanPrice {
  priceInr: number | null;
  billingPeriod: number;
  perUser: boolean;
}

/** `₹499 /user/mo`, `₹4,999 /yr`, `₹25,000 one-time`, `Free`, `Contact vendor`. */
export function planPriceLabel(plan: PlanPrice): string {
  if (plan.priceInr == null) return "Contact vendor";
  if (Number(plan.priceInr) === 0) return "Free";
  const price = formatInr(plan.priceInr);
  if (plan.billingPeriod === BILLING_PERIOD.OneTime) return `${price} one-time`;
  const period = plan.billingPeriod === BILLING_PERIOD.Year ? "yr" : "mo";
  return `${price} /${plan.perUser ? "user/" : ""}${period}`;
}

/**
 * Starting price for a listing summary. `startingPriceInr` is the lowest monthly-equivalent
 * plan price; 0 means a free plan exists. Null falls back to the pricing type.
 */
export function startingPriceLabel(listing: { startingPriceInr: number | null; pricingType: number }): string {
  if (listing.startingPriceInr != null) {
    return Number(listing.startingPriceInr) === 0 ? "Free" : `From ${formatInr(listing.startingPriceInr)} /mo`;
  }
  if (listing.pricingType === 1) return "Free";
  return "Contact vendor";
}

/** `1 review`, `530 reviews`; pass the plural when it is not word + "s". */
export function pluralize(n: number, word: string, plural = `${word}s`): string {
  return `${count.format(n)} ${n === 1 ? word : plural}`;
}

/** Counts with en-IN grouping: `1,00,000`. */
export function compactCount(n: number): string {
  return count.format(n);
}

/** One decimal rating: `4.3`. */
export function formatRating(value: number): string {
  return Number(value).toFixed(1);
}
