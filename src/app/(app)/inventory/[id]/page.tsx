import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadBusinessData } from "@/lib/data";
import { todayString } from "@/lib/dates";
import { purchaseTotal, saleNumbers, unitCost, unitsSold } from "@/lib/finance";
import { money, shortDate } from "@/lib/format";
import { CATEGORY_LABELS, SALE_STATUS_LABELS } from "@/lib/labels";
import { deleteInventoryItem, deleteSale, updateSaleStatus } from "../../actions";
import { InventoryForm } from "@/components/InventoryForm";
import { SaleForm } from "@/components/SaleForm";
import { StatusChip } from "@/components/StatusChip";
import { DataLabel } from "@/components/DataLabel";

export const metadata: Metadata = { title: "Inventory item" };

export default async function ItemPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const data = await loadBusinessData();
  const item = data.items.find((i) => i.id === id);
  if (!item) notFound();
  const product = data.products.find((p) => p.id === item.product_id)!;
  const sales = data.sales.filter((s) => s.inventory_item_id === id);
  const sold = unitsSold(id, data.sales);
  const left = Math.max(0, item.quantity - sold);
  const cost = unitCost(item);
  const profitSoFar = sales.reduce((a, s) => a + saleNumbers(s, item).profit, 0);
  const today = todayString();

  return (
    <>
      <Link href="/inventory" className="text-sm text-indigo-600 hover:underline">← Inventory</Link>
      <div className="mb-6 mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{product.name}</h1>
          <p className="text-sm text-slate-500">{CATEGORY_LABELS[product.category]}{product.set_name ? ` · ${product.set_name}` : ""}</p>
        </div>
        <StatusChip status={item.status} />
      </div>

      {sp.saved === "sale" && <p className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Sale recorded.</p>}
      {sp.error === "has-sales" && <p className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">This item has sales recorded, so it can't be deleted. Delete its sales first.</p>}

      <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Units left" value={`${left} of ${item.quantity}`} />
        <Stat label="Total paid" value={money(purchaseTotal(item))} />
        <Stat label="Real cost / unit" value={money(cost)} />
        <Stat label="Market value / unit" value={item.market_value != null ? money(item.market_value) : "—"}
          note={item.market_value != null ? `${item.market_value_source}, ${shortDate(item.market_value_date)}` : undefined}
          kind={item.market_value != null ? "market" : "nodata"} />
        <Stat label="Profit from sales" value={money(profitSoFar)} good={profitSoFar >= 0} />
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Record a sale</h2>
          {left > 0 ? (
            <SaleForm itemId={item.id} unitCost={cost} unitsLeft={left} listingPrice={item.listing_price} today={today} />
          ) : (
            <p className="text-sm text-slate-500">All units are sold. Increase the quantity below if you bought more of the same purchase.</p>
          )}

          <h2 className="mb-2 mt-8 font-semibold">Sales of this item</h2>
          {sales.length === 0 ? <p className="text-sm text-slate-500">No sales yet.</p> : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Date</th><th className="text-right">Qty</th><th className="text-right">Buyer paid</th><th className="text-right">Profit</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {sales.map((s) => {
                    const n = saleNumbers(s, item);
                    return (
                      <tr key={s.id}>
                        <td>{shortDate(s.sale_date)}</td>
                        <td className="text-right">{s.quantity}</td>
                        <td className="text-right tabular-nums">{money(n.gross)}</td>
                        <td className={`text-right tabular-nums ${n.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                          {money(n.profit)} {s.fees_are_estimated && <DataLabel kind="estimate" detail="eBay fee is estimated." />}
                        </td>
                        <td>
                          <form action={updateSaleStatus} className="flex items-center gap-1">
                            <input type="hidden" name="id" value={s.id} />
                            <select name="status" defaultValue={s.status} className="rounded border border-slate-300 px-1 py-0.5 text-xs">
                              {Object.entries(SALE_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                            </select>
                            <input name="refund_amount" type="number" step="0.01" min={0} placeholder="Refund $" defaultValue={s.refund_amount || ""} className="w-20 rounded border border-slate-300 px-1 py-0.5 text-xs" />
                            <button className="text-xs text-indigo-600">Save</button>
                          </form>
                        </td>
                        <td>
                          <form action={deleteSale}>
                            <input type="hidden" name="id" value={s.id} />
                            <input type="hidden" name="back" value={`/inventory/${item.id}`} />
                            <button className="btn-danger">Delete</button>
                          </form>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card p-5">
          <h2 className="mb-4 font-semibold">Edit details</h2>
          <InventoryForm item={item} product={product} products={data.products} today={today} />
          <form action={deleteInventoryItem} className="mt-6 border-t border-slate-100 pt-4">
            <input type="hidden" name="id" value={item.id} />
            <button className="btn-danger">Delete this inventory item</button>
          </form>
        </section>
      </div>
    </>
  );
}

function Stat({ label, value, note, kind, good }: { label: string; value: string; note?: string; kind?: "market" | "nodata"; good?: boolean }) {
  return (
    <div className="card p-3">
      <p className="flex items-center justify-between gap-1 text-xs text-slate-500">{label}{kind && <DataLabel kind={kind} />}</p>
      <p className={`mt-1 text-lg font-semibold tabular-nums ${good === undefined ? "" : good ? "text-emerald-600" : "text-rose-600"}`}>{value}</p>
      {note && <p className="truncate text-xs text-slate-500" title={note}>{note}</p>}
    </div>
  );
}
