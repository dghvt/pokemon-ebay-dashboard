"use server";
// Every change to your data goes through these functions. Each one checks
// you're signed in first, and the database only lets you touch your own rows.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { estimateEbayFee } from "@/lib/fees";
import { CATEGORY_LABELS, EXPENSE_LABELS, SALE_STATUS_LABELS, STATUS_LABELS } from "@/lib/labels";
import type { ExpenseCategory, InventoryStatus, ProductCategory, SaleStatus } from "@/lib/types";

export type FormState = { error?: string };

const text = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? "").trim();
  return v === "" ? null : v;
};
function money(fd: FormData, k: string, label: string, required = false): number | null {
  const raw = text(fd, k);
  if (raw === null) {
    if (required) throw new Error(`${label} is required.`);
    return null;
  }
  const n = Number(raw.replace(/[$,]/g, ""));
  if (!Number.isFinite(n) || n < 0) throw new Error(`${label} must be a number of 0 or more.`);
  return Math.round(n * 100) / 100;
}
function whole(fd: FormData, k: string, label: string, min: number): number {
  const n = Number(text(fd, k) ?? "");
  if (!Number.isInteger(n) || n < min) throw new Error(`${label} must be a whole number of ${min} or more.`);
  return n;
}
function date(fd: FormData, k: string): string | null {
  const v = text(fd, k);
  if (v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error("Dates must look like 2026-12-09.");
  return v;
}
function oneOf<T extends string>(fd: FormData, k: string, allowed: Record<T, string>, fallback: T): T {
  const v = text(fd, k);
  return v && v in allowed ? (v as T) : fallback;
}
function url(fd: FormData, k: string): string | null {
  const v = text(fd, k);
  if (v && !/^https?:\/\//i.test(v)) throw new Error("Links must start with https://");
  return v;
}

function refreshAll() {
  for (const p of ["/", "/inventory", "/sales", "/expenses", "/finance"]) revalidatePath(p);
}

/** Create or update an inventory item (and its product). */
export async function saveInventoryItem(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const id = text(fd, "id");
  let savedId = id;
  try {
    const name = text(fd, "product_name");
    if (!name) throw new Error("Product name is required.");
    const category = oneOf<ProductCategory>(fd, "category", CATEGORY_LABELS, "other");
    const set_name = text(fd, "set_name");

    // Find the product by name (ignoring capital letters) or create it.
    const { data: existing, error: findErr } = await supabase
      .from("products").select("id").ilike("name", name.replace(/[%_\\]/g, "\\$&")).limit(1);
    if (findErr) throw new Error(findErr.message);
    let productId = existing?.[0]?.id as string | undefined;
    if (productId) {
      const { error } = await supabase.from("products").update({ category, set_name }).eq("id", productId);
      if (error) throw new Error(error.message);
    } else {
      const { data, error } = await supabase.from("products").insert({ name, category, set_name }).select("id").single();
      if (error) throw new Error(error.message);
      productId = data.id;
    }

    const marketValue = money(fd, "market_value", "Market value");
    const row = {
      product_id: productId,
      status: oneOf<InventoryStatus>(fd, "status", STATUS_LABELS, "purchased"),
      quantity: whole(fd, "quantity", "Quantity", 0),
      unit_price: money(fd, "unit_price", "Price per unit") ?? 0,
      shipping_cost: money(fd, "shipping_cost", "Shipping you paid") ?? 0,
      tax: money(fd, "tax", "Tax you paid") ?? 0,
      purchase_date: date(fd, "purchase_date"),
      source: text(fd, "source"),
      listing_price: money(fd, "listing_price", "Listing price"),
      ebay_url: url(fd, "ebay_url"),
      market_value: marketValue,
      market_value_source: marketValue == null ? null : text(fd, "market_value_source") ?? "Entered by you",
      market_value_date: marketValue == null ? null : date(fd, "market_value_date"),
      notes: text(fd, "notes"),
    };
    if (marketValue != null && !row.market_value_date) throw new Error("Add the date you checked the market value.");

    if (id) {
      const { error } = await supabase.from("inventory_items").update(row).eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const { data, error } = await supabase.from("inventory_items").insert(row).select("id").single();
      if (error) throw new Error(error.message);
      savedId = data.id;
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  refreshAll();
  redirect(`/inventory/${savedId}`);
}

export async function deleteInventoryItem(fd: FormData) {
  const { supabase } = await requireUser();
  const id = text(fd, "id");
  if (!id) return;
  const { count } = await supabase.from("sales").select("id", { count: "exact", head: true }).eq("inventory_item_id", id);
  if ((count ?? 0) > 0) redirect(`/inventory/${id}?error=has-sales`);
  await supabase.from("inventory_items").delete().eq("id", id);
  refreshAll();
  redirect("/inventory");
}

export async function recordSale(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  const itemId = text(fd, "inventory_item_id");
  try {
    if (!itemId) throw new Error("Pick what you sold.");
    const sale_price = money(fd, "sale_price", "Sale price", true)!;
    const shipping_charged = money(fd, "shipping_charged", "Shipping the buyer paid") ?? 0;
    const typedFee = money(fd, "ebay_fees", "eBay fees");
    const salesTax = money(fd, "sales_tax", "Sales tax") ?? 0;
    const quantity = whole(fd, "quantity", "Quantity sold", 1);

    const { data: item, error: itemErr } = await supabase.from("inventory_items").select("id, quantity").eq("id", itemId).single();
    if (itemErr || !item) throw new Error("Couldn't find that inventory item.");
    const { data: prior } = await supabase.from("sales").select("quantity, status").eq("inventory_item_id", itemId);
    const sold = (prior ?? []).filter((s) => s.status !== "returned").reduce((a, s) => a + s.quantity, 0);
    if (sold + quantity > item.quantity) throw new Error(`You only have ${item.quantity - sold} left of this item.`);

    const { error } = await supabase.from("sales").insert({
      inventory_item_id: itemId,
      sale_date: date(fd, "sale_date") ?? undefined,
      quantity,
      sale_price,
      shipping_charged,
      ebay_fees: typedFee ?? estimateEbayFee(sale_price, shipping_charged, salesTax),
      fees_are_estimated: typedFee == null,
      shipping_label_cost: money(fd, "shipping_label_cost", "Shipping label") ?? 0,
      packaging_cost: money(fd, "packaging_cost", "Packaging") ?? 0,
      refund_amount: 0,
      status: "completed",
      order_ref: text(fd, "order_ref"),
      notes: text(fd, "notes"),
    });
    if (error) throw new Error(error.message);

    // Mark the item Sold once every unit is gone.
    if (sold + quantity >= item.quantity) {
      await supabase.from("inventory_items").update({ status: "sold" }).eq("id", itemId);
    }
  } catch (e) {
    return { error: (e as Error).message };
  }
  refreshAll();
  redirect(`/inventory/${itemId}?saved=sale`);
}

/** Mark a sale returned or refunded. */
export async function updateSaleStatus(fd: FormData) {
  const { supabase } = await requireUser();
  const id = text(fd, "id");
  if (!id) return;
  const status = oneOf<SaleStatus>(fd, "status", SALE_STATUS_LABELS, "completed");
  let refund = 0;
  try {
    refund = money(fd, "refund_amount", "Refund") ?? 0;
  } catch {
    refund = 0;
  }
  const { data: sale } = await supabase.from("sales").select("inventory_item_id").eq("id", id).single();
  await supabase.from("sales").update({ status, refund_amount: status === "completed" ? 0 : refund }).eq("id", id);
  if (sale && status === "returned") {
    await supabase.from("inventory_items").update({ status: "returned" }).eq("id", sale.inventory_item_id);
  }
  refreshAll();
  if (sale) redirect(`/inventory/${sale.inventory_item_id}`);
}

export async function deleteSale(fd: FormData) {
  const { supabase } = await requireUser();
  const id = text(fd, "id");
  if (!id) return;
  const back = text(fd, "back") ?? "/sales";
  await supabase.from("sales").delete().eq("id", id);
  refreshAll();
  redirect(back.startsWith("/") ? back : "/sales");
}

export async function addExpense(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser();
  try {
    const { error } = await supabase.from("expenses").insert({
      expense_date: date(fd, "expense_date") ?? undefined,
      category: oneOf<ExpenseCategory>(fd, "category", EXPENSE_LABELS, "other"),
      amount: money(fd, "amount", "Amount", true),
      description: text(fd, "description"),
    });
    if (error) throw new Error(error.message);
  } catch (e) {
    return { error: (e as Error).message };
  }
  refreshAll();
  redirect("/expenses?saved=1");
}

export async function deleteExpense(fd: FormData) {
  const { supabase } = await requireUser();
  const id = text(fd, "id");
  if (id) await supabase.from("expenses").delete().eq("id", id);
  refreshAll();
  redirect("/expenses");
}
