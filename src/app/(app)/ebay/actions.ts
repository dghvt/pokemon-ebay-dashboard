"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { matchLineToItem, runEbaySync } from "@/lib/ebay/sync";

export interface EbayFormState {
  error?: string;
  message?: string;
}

function refresh() {
  for (const p of ["/", "/ebay", "/sales", "/inventory", "/finance"]) revalidatePath(p);
}

export async function syncEbayNow(): Promise<EbayFormState> {
  const { supabase, userId } = await requireUser();
  try {
    const r = await runEbaySync(supabase, userId);
    refresh();
    const parts = [`${r.orders} order${r.orders === 1 ? "" : "s"} checked`];
    if (r.autoMatched) parts.push(`${r.autoMatched} matched to inventory automatically`);
    if (r.listings != null) parts.push(`${r.listings} active listing${r.listings === 1 ? "" : "s"}`);
    return r.warning ? { error: r.warning, message: parts.join(" · ") } : { message: parts.join(" · ") };
  } catch (e) {
    const msg = (e as Error).message;
    await supabase.from("ebay_connections").update({ last_sync_error: msg }).eq("user_id", userId);
    return { error: msg };
  }
}

export async function matchLine(_prev: EbayFormState, fd: FormData): Promise<EbayFormState> {
  const { supabase } = await requireUser();
  const lineId = String(fd.get("line_id") ?? "");
  const itemId = String(fd.get("inventory_item_id") ?? "");
  try {
    if (!itemId) throw new Error("Pick which inventory item this was.");
    const { data: line, error } = await supabase.from("ebay_order_lines").select("*").eq("id", lineId).single();
    if (error || !line) throw new Error("Couldn't find that eBay order.");
    await matchLineToItem(supabase, line, itemId);
  } catch (e) {
    return { error: (e as Error).message };
  }
  refresh();
  return { message: "Matched. It's now a sale with eBay's real fees." };
}

export async function setLineIgnored(fd: FormData) {
  const { supabase } = await requireUser();
  const lineId = String(fd.get("line_id") ?? "");
  const ignore = fd.get("ignore") === "1";
  await supabase
    .from("ebay_order_lines")
    .update({ state: ignore ? "ignored" : "unmatched" })
    .eq("id", lineId)
    .is("sale_id", null);
  refresh();
}

export async function disconnectEbay() {
  const { supabase, userId } = await requireUser();
  await supabase.from("ebay_listings").delete().eq("user_id", userId);
  await supabase.from("ebay_connections").delete().eq("user_id", userId);
  refresh();
  redirect("/ebay?disconnected=1");
}
