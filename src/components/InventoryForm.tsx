"use client";
import { startTransition, useActionState, useState } from "react";
import { saveInventoryItem, type FormState } from "@/app/(app)/actions";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/labels";
import type { InventoryItem, Product } from "@/lib/types";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export function InventoryForm({ item, product, products, today }: { item?: InventoryItem; product?: Product; products: Product[]; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveInventoryItem, {});
  const [qty, setQty] = useState(item?.quantity ?? 1);
  const [price, setPrice] = useState(item?.unit_price ?? 0);
  const [ship, setShip] = useState(item?.shipping_cost ?? 0);
  const [tax, setTax] = useState(item?.tax ?? 0);
  const total = qty * price + ship + tax;

  return (
    <form
      // Submit by hand so React does not clear what was typed when there is an error.
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); const run = action; startTransition(() => run(fd)); }} className="space-y-6">
      {item && <input type="hidden" name="id" value={item.id} />}
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-800">What is it?</legend>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="product_name">Product name</label>
          <input id="product_name" name="product_name" list="product-names" required defaultValue={product?.name}
            placeholder="e.g. Prismatic Evolutions Elite Trainer Box" className="field" />
          <datalist id="product-names">{products.map((p) => <option key={p.id} value={p.name} />)}</datalist>
        </div>
        <div>
          <label className="label" htmlFor="category">Type</label>
          <select id="category" name="category" defaultValue={product?.category ?? "elite_trainer_box"} className="field">
            {Object.entries(CATEGORY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="set_name">Pokémon set (optional)</label>
          <input id="set_name" name="set_name" defaultValue={product?.set_name ?? ""} placeholder="e.g. Scarlet & Violet: Prismatic Evolutions" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={item?.status ?? "purchased"} className="field">
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-2 text-sm font-semibold text-slate-800">What you paid</legend>
        <div>
          <label className="label" htmlFor="quantity">Quantity</label>
          <input id="quantity" name="quantity" type="number" min={0} step={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="unit_price">Price per unit ($)</label>
          <input id="unit_price" name="unit_price" type="number" min={0} step="0.01" inputMode="decimal" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="purchase_date">Purchase date</label>
          <input id="purchase_date" name="purchase_date" type="date" defaultValue={item?.purchase_date ?? today} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="shipping_cost">Shipping you paid ($, whole order)</label>
          <input id="shipping_cost" name="shipping_cost" type="number" min={0} step="0.01" inputMode="decimal" value={ship} onChange={(e) => setShip(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="tax">Sales tax you paid ($, whole order)</label>
          <input id="tax" name="tax" type="number" min={0} step="0.01" inputMode="decimal" value={tax} onChange={(e) => setTax(Number(e.target.value))} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="source">Bought from</label>
          <input id="source" name="source" defaultValue={item?.source ?? ""} placeholder="e.g. Pokémon Center, distributor name" className="field" />
        </div>
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 sm:col-span-3">
          Total paid: <strong>{money(total)}</strong> · Real cost per unit: <strong>{money(qty > 0 ? total / qty : 0)}</strong>
          <span className="text-slate-500"> (price plus your share of shipping and tax)</span>
        </p>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-slate-800">Selling (optional)</legend>
        <div>
          <label className="label" htmlFor="listing_price">Your listing price ($ per unit)</label>
          <input id="listing_price" name="listing_price" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={item?.listing_price ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="ebay_url">eBay listing link</label>
          <input id="ebay_url" name="ebay_url" type="url" defaultValue={item?.ebay_url ?? ""} placeholder="https://www.ebay.com/itm/..." className="field" />
        </div>
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-1 text-sm font-semibold text-slate-800">Current market value (optional)</legend>
        <p className="-mt-1 text-xs text-slate-500 sm:col-span-3">
          What it's selling for right now, per unit. Always note where you looked and when, so you never mistake an old guess for a fact.
        </p>
        <div>
          <label className="label" htmlFor="market_value">Market value ($ per unit)</label>
          <input id="market_value" name="market_value" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={item?.market_value ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor="market_value_source">Where you checked</label>
          <input id="market_value_source" name="market_value_source" defaultValue={item?.market_value_source ?? ""} placeholder="e.g. eBay sold listings, TCGplayer" className="field" />
        </div>
        <div>
          <label className="label" htmlFor="market_value_date">Date checked</label>
          <input id="market_value_date" name="market_value_date" type="date" defaultValue={item?.market_value_date ?? today} className="field" />
        </div>
      </fieldset>

      <div>
        <label className="label" htmlFor="notes">Notes</label>
        <textarea id="notes" name="notes" rows={3} defaultValue={item?.notes ?? ""} className="field" />
      </div>

      {state.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Saving…" : item ? "Save changes" : "Add to inventory"}</button>
    </form>
  );
}
