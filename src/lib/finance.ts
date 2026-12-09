/**
 * All money maths in one place, so every page agrees.
 * Plain-English definitions (also shown on the Finance page):
 * - Gross revenue: what buyers paid you for items + shipping.
 * - Net sales: gross revenue minus refunds.
 * - Cost of goods sold (COGS): what you paid for the units you sold, including
 *   your purchase shipping and tax.
 * - Gross profit: net sales minus COGS.
 * - Net profit: gross profit minus eBay fees, shipping labels, packaging and other expenses.
 * - Cash flow: money in minus money out in the period, including new stock you bought.
 */
import { inRange, bucketOf, type DateRange, type Granularity } from "./dates";
import { CATEGORY_GROUP, OWNED_STATUSES } from "./labels";
import type { Expense, InventoryItem, Product, Sale } from "./types";

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Cost of one unit, including its share of purchase shipping and tax. */
export function unitCost(item: Pick<InventoryItem, "unit_price" | "shipping_cost" | "tax" | "quantity">): number {
  const extras = Number(item.shipping_cost) + Number(item.tax);
  return Number(item.unit_price) + (item.quantity > 0 ? extras / item.quantity : 0);
}

/** Total paid for a purchase (all units, shipping and tax). */
export function purchaseTotal(item: Pick<InventoryItem, "unit_price" | "shipping_cost" | "tax" | "quantity">): number {
  return Number(item.unit_price) * item.quantity + Number(item.shipping_cost) + Number(item.tax);
}

export interface SaleNumbers {
  gross: number;
  refunds: number;
  netSales: number;
  cogs: number;
  fees: number;
  shipping: number;
  packaging: number;
  profit: number;
}

export function saleNumbers(sale: Sale, item: InventoryItem | undefined): SaleNumbers {
  const gross = Number(sale.sale_price) + Number(sale.shipping_charged);
  const refunds = Number(sale.refund_amount);
  const netSales = gross - refunds;
  // A returned item goes back on the shelf, so its cost is not "used up".
  const cogs = sale.status === "returned" || !item ? 0 : unitCost(item) * sale.quantity;
  const fees = Number(sale.ebay_fees);
  const shipping = Number(sale.shipping_label_cost);
  const packaging = Number(sale.packaging_cost);
  return { gross, refunds, netSales, cogs, fees, shipping, packaging, profit: netSales - cogs - fees - shipping - packaging };
}

/** Units of an inventory item that are sold and not returned. */
export function unitsSold(itemId: string, sales: Sale[]): number {
  return sales.filter((s) => s.inventory_item_id === itemId && s.status !== "returned").reduce((a, s) => a + s.quantity, 0);
}

export interface Summary {
  grossRevenue: number;
  refunds: number;
  netSales: number;
  cogs: number;
  grossProfit: number;
  ebayFees: number;
  shippingLabels: number;
  packaging: number;
  otherExpenses: number;
  totalExpenses: number; // fees + labels + packaging + other expenses
  netProfit: number;
  margin: number | null; // net profit / net sales
  roi: number | null; // net profit / (COGS + all expenses)
  inventoryPurchased: number; // money spent buying stock in the period
  cashFlow: number;
  orders: number;
  unitsSold: number;
  estimatedFeeOrders: number; // orders whose eBay fee is an estimate, not the real fee
}

export function summarize(
  data: { items: InventoryItem[]; sales: Sale[]; expenses: Expense[] },
  range: DateRange,
): Summary {
  const byId = new Map(data.items.map((i) => [i.id, i]));
  const s = { grossRevenue: 0, refunds: 0, netSales: 0, cogs: 0, ebayFees: 0, shippingLabels: 0, packaging: 0 };
  let orders = 0, units = 0, estimated = 0;
  for (const sale of data.sales) {
    if (!inRange(sale.sale_date, range)) continue;
    const n = saleNumbers(sale, byId.get(sale.inventory_item_id));
    s.grossRevenue += n.gross;
    s.refunds += n.refunds;
    s.netSales += n.netSales;
    s.cogs += n.cogs;
    s.ebayFees += n.fees;
    s.shippingLabels += n.shipping;
    s.packaging += n.packaging;
    orders += 1;
    if (sale.status !== "returned") units += sale.quantity;
    if (sale.fees_are_estimated) estimated += 1;
  }
  const otherExpenses = data.expenses.filter((e) => inRange(e.expense_date, range)).reduce((a, e) => a + Number(e.amount), 0);
  const inventoryPurchased = data.items
    .filter((i) => OWNED_STATUSES.includes(i.status) && inRange(i.purchase_date ?? i.created_at, range))
    .reduce((a, i) => a + purchaseTotal(i), 0);

  const grossProfit = s.netSales - s.cogs;
  const totalExpenses = s.ebayFees + s.shippingLabels + s.packaging + otherExpenses;
  const netProfit = grossProfit - totalExpenses;
  const allCosts = s.cogs + totalExpenses;
  return {
    grossRevenue: r2(s.grossRevenue),
    refunds: r2(s.refunds),
    netSales: r2(s.netSales),
    cogs: r2(s.cogs),
    grossProfit: r2(grossProfit),
    ebayFees: r2(s.ebayFees),
    shippingLabels: r2(s.shippingLabels),
    packaging: r2(s.packaging),
    otherExpenses: r2(otherExpenses),
    totalExpenses: r2(totalExpenses),
    netProfit: r2(netProfit),
    margin: s.netSales > 0 ? netProfit / s.netSales : null,
    roi: allCosts > 0 ? netProfit / allCosts : null,
    inventoryPurchased: r2(inventoryPurchased),
    cashFlow: r2(s.netSales - (s.ebayFees + s.shippingLabels + s.packaging + otherExpenses) - inventoryPurchased),
    orders,
    unitsSold: units,
    estimatedFeeOrders: estimated,
  };
}

export interface InventorySnapshot {
  unitsOnHand: number;
  costOnHand: number; // what you paid for the units you still own
  marketValueOnHand: number; // only for items that have a market value
  unitsMissingMarketValue: number;
  activeListings: number; // inventory rows with status "listed" and units left
  unitsListed: number;
  unitsReadyToList: number;
}

export function inventorySnapshot(items: InventoryItem[], sales: Sale[]): InventorySnapshot {
  const snap: InventorySnapshot = {
    unitsOnHand: 0, costOnHand: 0, marketValueOnHand: 0, unitsMissingMarketValue: 0,
    activeListings: 0, unitsListed: 0, unitsReadyToList: 0,
  };
  for (const item of items) {
    if (!OWNED_STATUSES.includes(item.status)) continue;
    const left = Math.max(0, item.quantity - unitsSold(item.id, sales));
    if (left === 0) continue;
    snap.unitsOnHand += left;
    snap.costOnHand += unitCost(item) * left;
    if (item.market_value != null) snap.marketValueOnHand += Number(item.market_value) * left;
    else snap.unitsMissingMarketValue += left;
    if (item.status === "listed") {
      snap.activeListings += 1;
      snap.unitsListed += left;
    }
    if (item.status === "ready_to_list") snap.unitsReadyToList += left;
  }
  snap.costOnHand = r2(snap.costOnHand);
  snap.marketValueOnHand = r2(snap.marketValueOnHand);
  return snap;
}

export interface ProductPerformance {
  productId: string;
  name: string;
  group: string;
  unitsSold: number;
  netSales: number;
  profit: number;
  margin: number | null;
  unitsOnHand: number;
  costOnHand: number;
}

/** Profit by product, for sales in the range. Stock on hand is as of now. */
export function productPerformance(
  data: { products: Product[]; items: InventoryItem[]; sales: Sale[] },
  range: DateRange,
): ProductPerformance[] {
  const byItem = new Map(data.items.map((i) => [i.id, i]));
  const rows = new Map<string, ProductPerformance>();
  const row = (p: Product) => {
    if (!rows.has(p.id)) {
      rows.set(p.id, { productId: p.id, name: p.name, group: CATEGORY_GROUP[p.category], unitsSold: 0, netSales: 0, profit: 0, margin: null, unitsOnHand: 0, costOnHand: 0 });
    }
    return rows.get(p.id)!;
  };
  const products = new Map(data.products.map((p) => [p.id, p]));
  for (const sale of data.sales) {
    if (!inRange(sale.sale_date, range)) continue;
    const item = byItem.get(sale.inventory_item_id);
    const product = item && products.get(item.product_id);
    if (!product) continue;
    const n = saleNumbers(sale, item);
    const r = row(product);
    if (sale.status !== "returned") r.unitsSold += sale.quantity;
    r.netSales += n.netSales;
    r.profit += n.profit;
  }
  for (const item of data.items) {
    if (!OWNED_STATUSES.includes(item.status)) continue;
    const product = products.get(item.product_id);
    if (!product) continue;
    const left = Math.max(0, item.quantity - unitsSold(item.id, data.sales));
    if (left === 0) continue;
    const r = row(product);
    r.unitsOnHand += left;
    r.costOnHand += unitCost(item) * left;
  }
  return [...rows.values()].map((r) => ({
    ...r,
    netSales: r2(r.netSales),
    profit: r2(r.profit),
    costOnHand: r2(r.costOnHand),
    margin: r.netSales > 0 ? r.profit / r.netSales : null,
  }));
}

export interface SeriesPoint {
  bucket: string;
  revenue: number;
  netProfit: number;
  expenses: number;
}

/** Revenue, expenses and net profit per bucket (e.g. per month). */
export function seriesBy(
  data: { items: InventoryItem[]; sales: Sale[]; expenses: Expense[] },
  g: Granularity,
  buckets?: string[],
): SeriesPoint[] {
  const keys = new Set<string>(buckets ?? []);
  if (!buckets) {
    data.sales.forEach((s) => keys.add(bucketOf(s.sale_date, g)));
    data.expenses.forEach((e) => keys.add(bucketOf(e.expense_date, g)));
  }
  return [...keys].sort().map((bucket) => {
    const sales = data.sales.filter((s) => bucketOf(s.sale_date, g) === bucket);
    const expenses = data.expenses.filter((e) => bucketOf(e.expense_date, g) === bucket);
    const sum = summarize({ items: data.items, sales, expenses }, { start: null, end: null });
    return {
      bucket,
      revenue: sum.netSales,
      netProfit: sum.grossProfit - (sum.ebayFees + sum.shippingLabels + sum.packaging + sum.otherExpenses),
      expenses: sum.totalExpenses,
    };
  });
}

/** Full report rows per bucket, for the Finance page table. */
export function reportBy(
  data: { items: InventoryItem[]; sales: Sale[]; expenses: Expense[] },
  g: Granularity,
): { bucket: string; summary: Summary }[] {
  const keys = new Set<string>();
  data.sales.forEach((s) => keys.add(bucketOf(s.sale_date, g)));
  data.expenses.forEach((e) => keys.add(bucketOf(e.expense_date, g)));
  data.items.forEach((i) => {
    if (OWNED_STATUSES.includes(i.status)) keys.add(bucketOf(i.purchase_date ?? i.created_at, g));
  });
  return [...keys].sort().reverse().map((bucket) => {
    const within = <T,>(rows: T[], date: (r: T) => string) => rows.filter((r) => bucketOf(date(r), g) === bucket);
    const summary = summarize(
      {
        items: data.items.filter((i) => !OWNED_STATUSES.includes(i.status) || bucketOf(i.purchase_date ?? i.created_at, g) === bucket || data.sales.some((s) => s.inventory_item_id === i.id)),
        sales: within(data.sales, (s) => s.sale_date),
        expenses: within(data.expenses, (e) => e.expense_date),
      },
      { start: null, end: null },
    );
    // Stock bought in this bucket only (the filter above keeps sold items for their cost).
    summary.inventoryPurchased = r2(
      data.items
        .filter((i) => OWNED_STATUSES.includes(i.status) && bucketOf(i.purchase_date ?? i.created_at, g) === bucket)
        .reduce((a, i) => a + purchaseTotal(i), 0),
    );
    summary.cashFlow = r2(summary.netSales - summary.totalExpenses - summary.inventoryPurchased);
    return { bucket, summary };
  });
}
