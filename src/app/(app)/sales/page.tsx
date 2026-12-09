import type { Metadata } from "next";
import Link from "next/link";
import { loadBusinessData } from "@/lib/data";
import { periodRanges, inRange, todayString } from "@/lib/dates";
import { saleNumbers, summarize } from "@/lib/finance";
import { money, shortDate } from "@/lib/format";
import { SALE_STATUS_LABELS } from "@/lib/labels";
import { PageHeader } from "@/components/PageHeader";
import { parsePeriod, PeriodPicker } from "@/components/PeriodPicker";
import { DataLabel } from "@/components/DataLabel";
import { deleteSale } from "../actions";

export const metadata: Metadata = { title: "Sales" };

export default async function SalesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const period = parsePeriod((await searchParams).period ?? "all");
  const data = await loadBusinessData();
  const { current } = periodRanges(period, todayString());
  const byItem = new Map(data.items.map((i) => [i.id, i]));
  const productById = new Map(data.products.map((p) => [p.id, p]));
  const sales = data.sales.filter((s) => inRange(s.sale_date, current));
  const s = summarize(data, current);

  return (
    <>
      <PageHeader
        title="Sales"
        intro={<>Every order you've recorded. To record a new sale, open the item in <Link href="/inventory" className="text-indigo-600 hover:underline">Inventory</Link>. Once eBay is connected (phase 2), orders will arrive here on their own.</>}
        actions={<PeriodPicker current={period} basePath="/sales" />}
      />
      <p className="mb-4 text-sm text-slate-600">
        {s.orders} orders · buyers paid {money(s.grossRevenue)} · refunds {money(s.refunds)} · eBay fees {money(s.ebayFees)} · profit on these orders {money(s.netSales - s.cogs - s.ebayFees - s.shippingLabels - s.packaging)}
      </p>
      <div className="card table-wrap">
        {sales.length === 0 ? <p className="p-6 text-sm text-slate-500">No sales in this period.</p> : (
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Product</th><th className="text-right">Qty</th><th className="text-right">Buyer paid</th><th className="text-right">eBay fees</th><th className="text-right">Shipping + packaging</th><th className="text-right">Item cost</th><th className="text-right">Profit</th><th>Status</th><th /></tr>
            </thead>
            <tbody>
              {sales.map((sale) => {
                const item = byItem.get(sale.inventory_item_id);
                const product = item && productById.get(item.product_id);
                const n = saleNumbers(sale, item);
                return (
                  <tr key={sale.id}>
                    <td>{shortDate(sale.sale_date)}</td>
                    <td className="max-w-[16rem] truncate">
                      {item ? <Link href={`/inventory/${item.id}`} className="text-indigo-700 hover:underline">{product?.name}</Link> : "—"}
                      {sale.order_ref && <span className="block text-xs text-slate-500">Order {sale.order_ref}</span>}
                    </td>
                    <td className="text-right">{sale.quantity}</td>
                    <td className="text-right tabular-nums">{money(n.gross)}</td>
                    <td className="text-right tabular-nums">{money(n.fees)} {sale.fees_are_estimated && <DataLabel kind="estimate" />}</td>
                    <td className="text-right tabular-nums">{money(n.shipping + n.packaging)}</td>
                    <td className="text-right tabular-nums">{money(n.cogs)}</td>
                    <td className={`text-right font-medium tabular-nums ${n.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{money(n.profit)}</td>
                    <td className="text-xs">{SALE_STATUS_LABELS[sale.status]}{sale.refund_amount > 0 && ` (${money(sale.refund_amount)})`}</td>
                    <td>
                      <form action={deleteSale}>
                        <input type="hidden" name="id" value={sale.id} />
                        <button className="btn-danger">Delete</button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
