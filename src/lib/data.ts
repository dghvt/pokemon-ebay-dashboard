import { requireUser } from "./auth";
import type { Expense, InventoryItem, Product, Sale } from "./types";

// The numeric columns come back from Postgres as strings; turn them into numbers once here.
const toNum = <T extends object>(row: T, keys: (keyof T)[]): T => {
  const out = { ...row };
  for (const k of keys) {
    const v = out[k] as unknown;
    if (v !== null && v !== undefined) (out[k] as unknown) = Number(v);
  }
  return out;
};

/** Loads everything the signed-in owner has. Fine for a one-person business (thousands of rows). */
export async function loadBusinessData() {
  const { supabase } = await requireUser();
  const [p, i, s, e] = await Promise.all([
    supabase.from("products").select("*").order("name"),
    supabase.from("inventory_items").select("*").order("created_at", { ascending: false }),
    supabase.from("sales").select("*").order("sale_date", { ascending: false }),
    supabase.from("expenses").select("*").order("expense_date", { ascending: false }),
  ]);
  const err = p.error ?? i.error ?? s.error ?? e.error;
  if (err) throw new Error(`Could not load your data: ${err.message}`);
  return {
    products: (p.data ?? []) as Product[],
    items: ((i.data ?? []) as InventoryItem[]).map((r) =>
      toNum(r, ["unit_price", "shipping_cost", "tax", "listing_price", "market_value"]),
    ),
    sales: ((s.data ?? []) as Sale[]).map((r) =>
      toNum(r, ["sale_price", "shipping_charged", "ebay_fees", "shipping_label_cost", "packaging_cost", "refund_amount"]),
    ),
    expenses: ((e.data ?? []) as Expense[]).map((r) => toNum(r, ["amount"])),
  };
}

export type BusinessData = Awaited<ReturnType<typeof loadBusinessData>>;
