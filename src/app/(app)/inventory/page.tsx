import type { Metadata } from "next";
import Link from "next/link";
import { loadBusinessData } from "@/lib/data";
import { unitCost, unitsSold } from "@/lib/finance";
import { money, shortDate } from "@/lib/format";
import { CATEGORY_GROUP, CATEGORY_LABELS, STATUS_LABELS } from "@/lib/labels";
import type { InventoryStatus } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { StatusChip } from "@/components/StatusChip";
import { DataLabel } from "@/components/DataLabel";

export const metadata: Metadata = { title: "Inventory" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function InventoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = one(sp.q).toLowerCase();
  const status = one(sp.status);
  const group = one(sp.group);
  const { products, items, sales } = await loadBusinessData();
  const productById = new Map(products.map((p) => [p.id, p]));

  const rows = items
    .map((item) => {
      const product = productById.get(item.product_id)!;
      const sold = unitsSold(item.id, sales);
      const left = Math.max(0, item.quantity - sold);
      const cost = unitCost(item);
      const target = item.listing_price ?? item.market_value;
      return { item, product, sold, left, cost, profitEach: target != null ? target - cost : null };
    })
    .filter((r) => r.product)
    .filter((r) => !q || r.product.name.toLowerCase().includes(q) || (r.product.set_name ?? "").toLowerCase().includes(q))
    .filter((r) => !status || r.item.status === status)
    .filter((r) => !group || CATEGORY_GROUP[r.product.category] === group);

  const counts = items.reduce<Record<string, number>>((a, i) => ({ ...a, [i.status]: (a[i.status] ?? 0) + 1 }), {});

  return (
    <>
      <PageHeader
        title="Inventory"
        intro="Everything you own, plan to buy, have listed, or have sold. Click a row to edit it or record a sale."
        actions={<Link href="/inventory/new" className="btn">+ Add inventory</Link>}
      />

      <div className="mb-4 flex flex-wrap gap-2 text-xs">
        <Link href="/inventory" className={`rounded-full px-3 py-1 ring-1 ring-slate-200 ${!status ? "bg-slate-900 text-white" : "bg-white"}`}>All ({items.length})</Link>
        {(Object.keys(STATUS_LABELS) as InventoryStatus[]).map((s) => (
          <Link key={s} href={`/inventory?status=${s}`} className={`rounded-full px-3 py-1 ring-1 ring-slate-200 ${status === s ? "bg-slate-900 text-white" : "bg-white"}`}>
            {STATUS_LABELS[s]} ({counts[s] ?? 0})
          </Link>
        ))}
      </div>

      <form className="card mb-4 flex flex-col gap-2 p-3 sm:flex-row">
        <input name="q" defaultValue={q} placeholder="Search by product or set" className="field" />
        <select name="group" defaultValue={group} className="field sm:w-48">
          <option value="">All types</option>
          <option value="Sealed">Sealed products</option>
          <option value="Singles">Single cards</option>
          <option value="Graded">Graded cards</option>
          <option value="Other">Other</option>
        </select>
        {status && <input type="hidden" name="status" value={status} />}
        <button className="btn-secondary">Filter</button>
      </form>

      <div className="card table-wrap">
        {rows.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">
            {items.length === 0 ? "No inventory yet. Add your first purchase to get started." : "Nothing matches those filters."}
          </p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Product</th><th>Status</th><th className="text-right">Owned</th><th className="text-right">Sold</th>
                <th className="text-right">Left</th><th className="text-right">Cost / unit</th><th className="text-right">Listed at</th>
                <th className="text-right">Market value</th><th className="text-right">Profit / unit</th><th>Bought</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ item, product, sold, left, cost, profitEach }) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="max-w-[18rem]">
                    <Link href={`/inventory/${item.id}`} className="block truncate font-medium text-indigo-700 hover:underline">{product.name}</Link>
                    <span className="text-xs text-slate-500">{CATEGORY_LABELS[product.category]}{product.set_name ? ` · ${product.set_name}` : ""}</span>
                  </td>
                  <td><StatusChip status={item.status} /></td>
                  <td className="text-right tabular-nums">{item.quantity}</td>
                  <td className="text-right tabular-nums">{sold}</td>
                  <td className="text-right tabular-nums font-medium">{left}</td>
                  <td className="text-right tabular-nums">{money(cost)}</td>
                  <td className="text-right tabular-nums">
                    {item.ebay_url ? <a href={item.ebay_url} target="_blank" rel="noreferrer" className="text-indigo-700 hover:underline">{money(item.listing_price)}</a> : money(item.listing_price)}
                  </td>
                  <td className="text-right tabular-nums">
                    {item.market_value != null ? (
                      <span title={`${item.market_value_source ?? ""}, ${shortDate(item.market_value_date)}`}>{money(item.market_value)}</span>
                    ) : <DataLabel kind="nodata" />}
                  </td>
                  <td className={`text-right tabular-nums ${profitEach == null ? "" : profitEach >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {profitEach == null ? "—" : money(profitEach)}
                  </td>
                  <td>{shortDate(item.purchase_date)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Profit per unit = your listing price (or market value if not listed) minus your real cost per unit, before eBay fees and shipping. <DataLabel kind="estimate" />
      </p>
    </>
  );
}
