/**
 * eBay US fee estimate for Collectible Card Games / Non-Sport Trading Cards.
 * Rates checked 2026-12-08 from https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822
 * eBay works out the fee on the TOTAL the buyer paid: item + shipping + sales tax.
 * This is an ESTIMATE. Phase 2 replaces it with the real fee from eBay.
 */
export const EBAY_FEES = {
  finalValueRate: 0.1325,
  finalValueCap: 7500,
  rateAboveCap: 0.0235,
  perOrderFeeSmall: 0.3, // orders of $10.00 or less
  perOrderFeeLarge: 0.4, // orders over $10.00
  smallOrderLimit: 10,
  checkedOn: "2026-12-08",
  sourceUrl: "https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822",
} as const;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function estimateEbayFee(itemPrice: number, shippingCharged = 0, salesTax = 0): number {
  const total = Math.max(0, itemPrice) + Math.max(0, shippingCharged) + Math.max(0, salesTax);
  if (total === 0) return 0;
  const base = Math.min(total, EBAY_FEES.finalValueCap) * EBAY_FEES.finalValueRate;
  const above = Math.max(0, total - EBAY_FEES.finalValueCap) * EBAY_FEES.rateAboveCap;
  const perOrder = total <= EBAY_FEES.smallOrderLimit ? EBAY_FEES.perOrderFeeSmall : EBAY_FEES.perOrderFeeLarge;
  return round2(base + above + perOrder);
}
