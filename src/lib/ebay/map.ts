// Turns eBay's order data into rows for this site. No network calls here, so it's easy to test.

interface Amount { value?: string; currency?: string }

export interface EbayLineItem {
  lineItemId: string;
  legacyItemId?: string;
  sku?: string;
  title?: string;
  quantity?: number;
  lineItemCost?: Amount;
  deliveryCost?: { shippingCost?: Amount };
  refunds?: { amount?: Amount }[];
}

export interface EbayOrder {
  orderId: string;
  creationDate: string;
  orderPaymentStatus?: string;
  orderFulfillmentStatus?: string;
  cancelStatus?: { cancelState?: string };
  totalMarketplaceFee?: Amount;
  lineItems?: EbayLineItem[];
}

export interface EbayTransaction {
  transactionType?: string;
  orderId?: string;
  bookingEntry?: string;
  amount?: Amount;
}

export interface EbayListing {
  itemId: string;
  title: string;
  sku: string | null;
  price: number | null;
  quantityAvailable: number | null;
  quantitySold: number | null;
  watchCount: number | null;
  url: string | null;
  imageUrl: string | null;
  startTime: string | null;
}

export interface OrderLineRow {
  order_id: string;
  line_item_id: string;
  legacy_item_id: string | null;
  sku: string | null;
  title: string;
  quantity: number;
  order_date: string;
  item_total: number;
  shipping_charged: number;
  ebay_fees: number;
  shipping_label_cost: number;
  refund_amount: number;
  payment_status: string | null;
  fulfillment_status: string | null;
  cancelled: boolean;
}

const n = (a?: Amount) => (a?.value ? Number(a.value) || 0 : 0);
const cents = (x: number) => Math.round(x * 100);

/** Splits a whole-order amount across lines by their share of the price, so the parts add up exactly. */
export function splitByShare(total: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  const sum = weights.reduce((a, b) => a + b, 0);
  const totalCents = cents(total);
  const parts = weights.map((w) => (sum > 0 ? Math.floor((totalCents * w) / sum) : Math.floor(totalCents / weights.length)));
  let left = totalCents - parts.reduce((a, b) => a + b, 0);
  for (let i = 0; left > 0; i = (i + 1) % parts.length, left--) parts[i]++;
  return parts.map((c) => c / 100);
}

/** Shipping-label cost per order id (labels are charged to you, so they count as a cost). */
export function labelsByOrder(transactions: EbayTransaction[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const t of transactions) {
    if (t.transactionType !== "SHIPPING_LABEL" || !t.orderId) continue;
    const signed = t.bookingEntry === "CREDIT" ? -n(t.amount) : n(t.amount); // a refunded label is a credit
    out.set(t.orderId, (out.get(t.orderId) ?? 0) + signed);
  }
  return out;
}

/** Date in the business time zone, e.g. "2026-12-10". */
export function businessDate(iso: string, timeZone = process.env.BUSINESS_TIMEZONE || "America/New_York") {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
}

export function orderToRows(order: EbayOrder, labels: Map<string, number>): OrderLineRow[] {
  const lines = order.lineItems ?? [];
  const weights = lines.map((l) => n(l.lineItemCost) + n(l.deliveryCost?.shippingCost));
  const fees = splitByShare(n(order.totalMarketplaceFee), weights);
  const labelCost = splitByShare(Math.max(0, labels.get(order.orderId) ?? 0), weights);
  const state = order.cancelStatus?.cancelState;
  const cancelled = state === "CANCELED" || state === "CANCELLED";
  return lines.map((l, i) => ({
    order_id: order.orderId,
    line_item_id: l.lineItemId,
    legacy_item_id: l.legacyItemId ?? null,
    sku: l.sku ?? null,
    title: l.title ?? "(no title)",
    quantity: Math.max(1, l.quantity ?? 1),
    order_date: businessDate(order.creationDate),
    item_total: n(l.lineItemCost),
    shipping_charged: n(l.deliveryCost?.shippingCost),
    ebay_fees: fees[i] ?? 0,
    shipping_label_cost: labelCost[i] ?? 0,
    refund_amount: (l.refunds ?? []).reduce((a, r) => a + n(r.amount), 0),
    payment_status: order.orderPaymentStatus ?? null,
    fulfillment_status: order.orderFulfillmentStatus ?? null,
    cancelled,
  }));
}

/** Finds the inventory item whose saved eBay link mentions this listing number. */
export function findItemForListing<T extends { id: string; ebay_url: string | null }>(items: T[], legacyItemId: string | null): T | undefined {
  if (!legacyItemId) return undefined;
  return items.find((it) => it.ebay_url?.includes(legacyItemId));
}
