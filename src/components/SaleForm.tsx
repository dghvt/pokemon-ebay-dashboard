"use client";
import { startTransition, useActionState, useState } from "react";
import { recordSale, type FormState } from "@/app/(app)/actions";
import { estimateEbayFee, EBAY_FEES } from "@/lib/fees";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export function SaleForm({ itemId, unitCost, unitsLeft, listingPrice, today }: { itemId: string; unitCost: number; unitsLeft: number; listingPrice: number | null; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(recordSale, {});
  const [qty, setQty] = useState(1);
  const [price, setPrice] = useState(listingPrice ?? 0);
  const [ship, setShip] = useState(0);
  const [tax, setTax] = useState(0);
  const [fee, setFee] = useState("");
  const [label, setLabel] = useState(0);
  const [pack, setPack] = useState(0);
  const estFee = estimateEbayFee(price, ship, tax);
  const usedFee = fee === "" ? estFee : Number(fee);
  const profit = price + ship - usedFee - label - pack - unitCost * qty;

  return (
    <form
      // Submit by hand so React does not clear what was typed when there is an error.
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const run = action; startTransition(() => run(fd)); }} className="space-y-4">
      <input type="hidden" name="inventory_item_id" value={itemId} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label" htmlFor="sale_date">Sale date</label>
          <input id="sale_date" name="sale_date" type="date" defaultValue={today} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="quantity">Quantity sold (max {unitsLeft})</label>
          <input id="quantity" name="quantity" type="number" min={1} max={unitsLeft} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="order_ref">eBay order number (optional)</label>
          <input id="order_ref" name="order_ref" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="sale_price">Sale price, all units ($)</label>
          <input id="sale_price" name="sale_price" type="number" min={0} step="0.01" inputMode="decimal" required value={price} onChange={(e) => setPrice(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="shipping_charged">Shipping the buyer paid ($)</label>
          <input id="shipping_charged" name="shipping_charged" type="number" min={0} step="0.01" inputMode="decimal" value={ship} onChange={(e) => setShip(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="sales_tax">Sales tax the buyer paid ($)</label>
          <input id="sales_tax" name="sales_tax" type="number" min={0} step="0.01" inputMode="decimal" value={tax} onChange={(e) => setTax(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="ebay_fees">eBay fees ($) — leave blank to estimate</label>
          <input id="ebay_fees" name="ebay_fees" type="number" min={0} step="0.01" inputMode="decimal" placeholder={`Estimate: ${estFee.toFixed(2)}`} value={fee} onChange={(e) => setFee(e.target.value)} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="shipping_label_cost">Shipping label you paid ($)</label>
          <input id="shipping_label_cost" name="shipping_label_cost" type="number" min={0} step="0.01" inputMode="decimal" value={label} onChange={(e) => setLabel(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="packaging_cost">Packaging ($)</label>
          <input id="packaging_cost" name="packaging_cost" type="number" min={0} step="0.01" inputMode="decimal" value={pack} onChange={(e) => setPack(Number(e.target.value))} className="field" />
        </div>
      </div>
      <p className={`rounded-lg px-3 py-2 text-sm ${profit >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
        Profit on this sale: <strong>{money(profit)}</strong>
        {fee === "" && (
          <span className="block text-xs opacity-80">
            Uses an estimated eBay fee of {money(estFee)} ({(EBAY_FEES.finalValueRate * 100).toFixed(2)}% of the total plus the per-order fee). Type the real fee from your eBay order to replace it.
          </span>
        )}
      </p>
      <div>
        <label className="label" htmlFor="sale_notes">Notes</label>
        <input id="sale_notes" name="notes" className="field" />
      </div>
      {state.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
      <button className="btn" disabled={pending || unitsLeft < 1}>{pending ? "Saving…" : "Record sale"}</button>
    </form>
  );
}
