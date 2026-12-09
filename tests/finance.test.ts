import { describe, expect, it } from "vitest";
import { estimateEbayFee } from "@/lib/fees";
import { inventorySnapshot, productPerformance, saleNumbers, summarize, unitCost, reportBy } from "@/lib/finance";
import { bucketOf, periodRanges, lastMonths } from "@/lib/dates";
import type { Expense, InventoryItem, Product, Sale } from "@/lib/types";

const item = (o: Partial<InventoryItem>): InventoryItem => ({
  id: "i1", product_id: "p1", status: "listed", quantity: 4, unit_price: 50, shipping_cost: 8, tax: 4,
  purchase_date: "2026-11-02", source: null, listing_price: 70, ebay_url: null, market_value: 65,
  market_value_source: "manual", market_value_date: "2026-11-05", notes: null, created_at: "2026-11-02T00:00:00Z", ...o,
});
const sale = (o: Partial<Sale>): Sale => ({
  id: "s1", inventory_item_id: "i1", sale_date: "2026-12-03", quantity: 1, sale_price: 70, shipping_charged: 5,
  ebay_fees: 10.34, fees_are_estimated: true, shipping_label_cost: 6, packaging_cost: 1, refund_amount: 0,
  status: "completed", order_ref: null, notes: null, ...o,
});
const products: Product[] = [
  { id: "p1", name: "Test ETB", category: "elite_trainer_box", set_name: null, release_date: null, image_url: null, notes: null },
];

describe("eBay fee estimate", () => {
  it("uses 13.25% plus $0.40 for orders over $10", () => {
    expect(estimateEbayFee(60, 5)).toBe(9.01); // 65 * 0.1325 = 8.6125 + 0.40
  });
  it("uses $0.30 per-order fee for $10 or less", () => {
    expect(estimateEbayFee(8, 2)).toBe(1.63); // 10 * 0.1325 = 1.325 + 0.30
  });
  it("charges 2.35% above $7,500", () => {
    expect(estimateEbayFee(8500)).toBe(r(7500 * 0.1325 + 1000 * 0.0235 + 0.4));
  });
  it("is zero for a zero sale", () => expect(estimateEbayFee(0)).toBe(0));
});
const r = (n: number) => Math.round(n * 100) / 100;

describe("profit maths", () => {
  it("spreads purchase shipping and tax across units", () => {
    expect(unitCost(item({}))).toBe(53); // 50 + (8 + 4) / 4
  });
  it("computes profit for one sale", () => {
    const n = saleNumbers(sale({}), item({}));
    expect(n.gross).toBe(75);
    expect(n.cogs).toBe(53);
    expect(r(n.profit)).toBe(r(75 - 53 - 10.34 - 6 - 1));
  });
  it("does not count cost for a returned item, and counts the refund", () => {
    const n = saleNumbers(sale({ status: "returned", refund_amount: 75 }), item({}));
    expect(n.cogs).toBe(0);
    expect(n.netSales).toBe(0);
    expect(r(n.profit)).toBe(-17.34); // fees, label, packaging are lost
  });
  it("keeps cost for a refund where the item never came back", () => {
    const n = saleNumbers(sale({ status: "refunded", refund_amount: 75 }), item({}));
    expect(n.cogs).toBe(53);
  });
});

describe("period summary", () => {
  const data = {
    items: [item({})],
    sales: [sale({}), sale({ id: "s2", sale_date: "2026-11-20" })],
    expenses: [{ id: "e1", expense_date: "2026-12-01", category: "supplies", amount: 20, description: null } as Expense],
  };
  it("only counts sales and expenses in the range", () => {
    const { current } = periodRanges("this_month", "2026-12-09");
    const s = summarize(data, current);
    expect(s.orders).toBe(1);
    expect(s.grossRevenue).toBe(75);
    expect(s.otherExpenses).toBe(20);
    expect(s.netProfit).toBe(r(75 - 53 - 10.34 - 6 - 1 - 20));
    expect(s.inventoryPurchased).toBe(0); // bought in November
  });
  it("counts stock bought as cash going out", () => {
    const s = summarize(data, { start: "2026-11-01", end: "2026-11-30" });
    expect(s.inventoryPurchased).toBe(212);
    expect(s.cashFlow).toBe(r(75 - (10.34 + 6 + 1) - 212));
  });
  it("snapshot counts units left and their cost", () => {
    const snap = inventorySnapshot(data.items, data.sales);
    expect(snap.unitsOnHand).toBe(2);
    expect(snap.costOnHand).toBe(106);
    expect(snap.marketValueOnHand).toBe(130);
    expect(snap.activeListings).toBe(1);
  });
  it("product performance groups by product", () => {
    const [p] = productPerformance({ products, ...data }, { start: null, end: null });
    expect(p.unitsSold).toBe(2);
    expect(p.unitsOnHand).toBe(2);
    expect(p.group).toBe("Sealed");
  });
  it("report by month has one row per month, newest first", () => {
    const rows = reportBy(data, "month");
    expect(rows.map((x) => x.bucket)).toEqual(["2026-12", "2026-11"]);
    expect(rows[1].summary.inventoryPurchased).toBe(212);
    expect(rows[0].summary.cogs).toBe(53);
  });
});

describe("dates", () => {
  it("buckets by week starting Monday", () => expect(bucketOf("2026-12-09", "week")).toBe("2026-12-07"));
  it("buckets by quarter", () => expect(bucketOf("2026-11-30", "quarter")).toBe("2026-Q4"));
  it("last month wraps the year", () => {
    expect(periodRanges("last_month", "2026-01-15").current).toEqual({ start: "2025-12-01", end: "2025-12-31" });
  });
  it("lists the last 3 months", () => expect(lastMonths("2026-02-10", 3)).toEqual(["2025-12", "2026-01", "2026-02"]));
});
