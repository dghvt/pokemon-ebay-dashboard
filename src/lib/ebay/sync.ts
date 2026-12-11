import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchActiveListings, fetchOrders, fetchShippingLabels } from "./api";
import { findItemForListing, labelsByOrder, orderToRows } from "./map";
import { accessTokenFor } from "./oauth";

const DAY = 24 * 60 * 60 * 1000;

export interface SyncResult {
  orders: number;
  lines: number;
  autoMatched: number;
  listings: number | null;
  warning: string | null;
}

interface LineRow {
  id: string;
  quantity: number;
  order_id: string;
  line_item_id: string;
  order_date: string;
  item_total: number;
  shipping_charged: number;
  ebay_fees: number;
  shipping_label_cost: number;
  refund_amount: number;
  state: string;
  sale_id: string | null;
  cancelled: boolean;
  legacy_item_id: string | null;
}

/** Units of an inventory item not yet sold (returned sales put units back). */
async function unitsLeft(supabase: SupabaseClient, itemId: string) {
  const { data: item } = await supabase.from("inventory_items").select("quantity").eq("id", itemId).single();
  if (!item) throw new Error("Couldn't find that inventory item.");
  const { data: prior } = await supabase.from("sales").select("quantity, status").eq("inventory_item_id", itemId);
  const sold = (prior ?? []).filter((s) => s.status !== "returned").reduce((a, s) => a + s.quantity, 0);
  return { total: item.quantity as number, left: (item.quantity as number) - sold };
}

/** Turns an imported eBay order line into a real sale of one of your inventory items. */
export async function matchLineToItem(supabase: SupabaseClient, line: LineRow, itemId: string) {
  if (line.sale_id) throw new Error("That order is already matched.");
  if (line.cancelled) throw new Error("That order was cancelled, so there's no sale to record.");
  const { total, left } = await unitsLeft(supabase, itemId);
  if (line.quantity > left) throw new Error(`That item only has ${left} left, but this order sold ${line.quantity}.`);

  const { data: sale, error } = await supabase
    .from("sales")
    .insert({
      inventory_item_id: itemId,
      sale_date: line.order_date,
      quantity: line.quantity,
      sale_price: Number(line.item_total),
      shipping_charged: Number(line.shipping_charged),
      ebay_fees: Number(line.ebay_fees),
      fees_are_estimated: false,
      shipping_label_cost: Number(line.shipping_label_cost),
      packaging_cost: 0,
      refund_amount: Number(line.refund_amount),
      status: Number(line.refund_amount) > 0 ? "refunded" : "completed",
      order_ref: line.order_id,
      ebay_line_item_id: line.line_item_id,
      notes: "Imported from eBay",
    })
    .select("id")
    .single();
  if (error || !sale) throw new Error(error?.message ?? "Couldn't save the sale.");
  await supabase.from("ebay_order_lines").update({ state: "matched", sale_id: sale.id }).eq("id", line.id);
  if (line.quantity >= left) await supabase.from("inventory_items").update({ status: "sold" }).eq("id", itemId);
  return { saleId: sale.id as string, soldOut: line.quantity >= left, total };
}

export async function runEbaySync(supabase: SupabaseClient, userId: string): Promise<SyncResult> {
  const token = await accessTokenFor(supabase, userId);
  const { data: conn } = await supabase.from("ebay_connections").select("last_synced_at").eq("user_id", userId).single();
  const since = conn?.last_synced_at ? new Date(new Date(conn.last_synced_at).getTime() - 2 * DAY) : new Date(Date.now() - 365 * DAY);

  // 1. Orders and shipping labels.
  const [orders, labelTx] = await Promise.all([
    fetchOrders(token, since),
    fetchShippingLabels(token, new Date(since.getTime() - 30 * DAY)).catch(() => [] as never[]),
  ]);
  const labels = labelsByOrder(labelTx);
  const rows = orders.flatMap((o) => orderToRows(o, labels));
  if (rows.length) {
    const { error } = await supabase
      .from("ebay_order_lines")
      .upsert(rows.map((r) => ({ ...r, synced_at: new Date().toISOString() })), { onConflict: "user_id,line_item_id" });
    if (error) throw new Error(`Couldn't save eBay orders: ${error.message}`);
    await supabase.from("ebay_order_lines").update({ state: "cancelled" }).eq("cancelled", true).eq("state", "unmatched");
  }

  // 2. Keep already-matched sales up to date (real fees, labels, refunds can change after the sale).
  const ids = rows.map((r) => r.line_item_id);
  const { data: touched } = ids.length
    ? await supabase.from("ebay_order_lines").select("*").in("line_item_id", ids)
    : { data: [] as LineRow[] };
  for (const l of (touched ?? []) as LineRow[]) {
    if (!l.sale_id) continue;
    const refund = Number(l.refund_amount);
    const { data: sale } = await supabase.from("sales").select("status").eq("id", l.sale_id).single();
    await supabase
      .from("sales")
      .update({
        ebay_fees: Number(l.ebay_fees),
        fees_are_estimated: false,
        shipping_label_cost: Number(l.shipping_label_cost),
        refund_amount: refund,
        ...(refund > 0 && sale?.status === "completed" ? { status: "refunded" } : {}),
      })
      .eq("id", l.sale_id);
  }

  // 3. Match new orders automatically when an inventory item's eBay link names the listing.
  let autoMatched = 0;
  const { data: items } = await supabase.from("inventory_items").select("id, ebay_url").not("ebay_url", "is", null);
  const { data: unmatched } = await supabase.from("ebay_order_lines").select("*").eq("state", "unmatched");
  for (const l of (unmatched ?? []) as LineRow[]) {
    const item = findItemForListing(items ?? [], l.legacy_item_id);
    if (!item) continue;
    try {
      await matchLineToItem(supabase, l, item.id);
      autoMatched++;
    } catch {
      // Not enough units left, etc. It stays in the "to match" list for you to decide.
    }
  }

  // 4. Active listings. A problem here shouldn't stop the order import.
  let listingsCount: number | null = null;
  let warning: string | null = null;
  try {
    const listings = await fetchActiveListings(token);
    await supabase.from("ebay_listings").delete().eq("user_id", userId);
    if (listings.length) {
      const { error } = await supabase.from("ebay_listings").insert(
        listings.map((l) => ({
          item_id: l.itemId,
          title: l.title,
          sku: l.sku,
          price: l.price,
          quantity_available: l.quantityAvailable,
          quantity_sold: l.quantitySold,
          watch_count: l.watchCount,
          listing_url: l.url,
          image_url: l.imageUrl,
          start_time: l.startTime,
        })),
      );
      if (error) throw new Error(error.message);
    }
    listingsCount = listings.length;
  } catch (e) {
    warning = `Orders imported, but listings couldn't be loaded: ${(e as Error).message}`;
  }

  await supabase
    .from("ebay_connections")
    .update({ last_synced_at: new Date().toISOString(), last_sync_error: warning })
    .eq("user_id", userId);

  return { orders: orders.length, lines: rows.length, autoMatched, listings: listingsCount, warning };
}
