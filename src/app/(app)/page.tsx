import Link from "next/link";
import { loadBusinessData } from "@/lib/data";
import { bucketLabel, lastMonths, periodRanges, PERIOD_LABELS, todayString } from "@/lib/dates";
import { inventorySnapshot, productPerformance, seriesBy, summarize } from "@/lib/finance";
import { money, num, pct } from "@/lib/format";
import { KpiCard } from "@/components/KpiCard";
import { PageHeader } from "@/components/PageHeader";
import { parsePeriod, PeriodPicker } from "@/components/PeriodPicker";
import { RevenueProfitChart } from "@/components/Charts";
import { DataLabel } from "@/components/DataLabel";

function change(cur: number, prev: number | undefined) {
  if (prev === undefined) return null;
  const diff = cur - prev;
  if (diff === 0) return null;
  const rel = prev !== 0 ? ` (${Math.abs((diff / Math.abs(prev)) * 100).toFixed(0)}%)` : "";
  return { value: diff, label: `${money(Math.abs(diff))}${rel} vs previous` };
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const period = parsePeriod((await searchParams).period);
  const data = await loadBusinessData();
  const today = todayString();
  const { current, previous } = periodRanges(period, today);
  const s = summarize(data, current);
  const p = previous ? summarize(data, previous) : undefined;
  const snap = inventorySnapshot(data.items, data.sales);
  const perf = productPerformance(data, current);
  const winners = perf.filter((r) => r.unitsSold > 0 && r.profit > 0).sort((a, b) => b.profit - a.profit).slice(0, 5);
  const losers = perf.filter((r) => r.unitsSold > 0 && r.profit < 0).sort((a, b) => a.profit - b.profit).slice(0, 5);
  const months = lastMonths(today, 12);
  const series = seriesBy(data, "month", months).map((pt) => ({ ...pt, label: bucketLabel(pt.bucket, "month").replace(" 20", " '") }));
  const empty = data.items.length === 0 && data.sales.length === 0 && data.expenses.length === 0;
  const verdict =
    s.orders === 0 && s.totalExpenses === 0
      ? null
      : s.netProfit > 0
        ? { cls: "bg-emerald-50 text-emerald-800 ring-emerald-200", text: `You made ${money(s.netProfit)} profit ${PERIOD_LABELS[period].toLowerCase()}.` }
        : { cls: "bg-rose-50 text-rose-800 ring-rose-200", text: `You're down ${money(Math.abs(s.netProfit))} ${PERIOD_LABELS[period].toLowerCase()}.` };

  return (
    <>
      <PageHeader
        title="Dashboard"
        intro="Your whole business at a glance. Revenue is what buyers paid; profit is what's left after every cost."
        actions={<PeriodPicker current={period} basePath="/" />}
      />

      {empty && (
        <div className="card mb-6 p-5">
          <h2 className="font-semibold">Welcome! Start by adding your first purchase.</h2>
          <p className="mt-1 text-sm text-slate-600">
            Every number here comes from what you enter (and, later, from your eBay account). Nothing is made up.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/inventory/new" className="btn">Add inventory</Link>
            <Link href="/learn" className="btn-secondary">Start the beginner lessons</Link>
          </div>
        </div>
      )}

      {verdict && (
        <p className={`mb-4 rounded-lg px-4 py-2 text-sm font-medium ring-1 ring-inset ${verdict.cls}`}>
          {verdict.text}
          {p && p.orders + p.totalExpenses > 0 && ` Previous period: ${money(p.netProfit)}.`}
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Revenue" value={money(s.grossRevenue)} sub={`${num(s.orders)} orders`} change={change(s.grossRevenue, p?.grossRevenue)} />
        <KpiCard title="Net profit" value={money(s.netProfit)} change={change(s.netProfit, p?.netProfit)}
          kind={s.estimatedFeeOrders > 0 ? "estimate" : "yours"}
          sub={s.estimatedFeeOrders > 0 ? `${s.estimatedFeeOrders} sale fees estimated` : undefined}
          hint="Net sales minus cost of the items sold, eBay fees, shipping labels, packaging and other expenses." />
        <KpiCard title="Profit margin" value={pct(s.margin)} sub="profit ÷ net sales" />
        <KpiCard title="Total expenses" value={money(s.totalExpenses)} sub="fees, shipping, supplies…" change={p ? { ...(change(s.totalExpenses, p.totalExpenses) ?? { value: 0, label: "" }), goodWhenUp: false } : null} />
        <KpiCard title="Items sold" value={num(s.unitsSold)} sub={`cost of items sold ${money(s.cogs)}`} />
        <KpiCard title="Active listings" value={num(snap.activeListings)} sub={`${num(snap.unitsListed)} units listed · ${num(snap.unitsReadyToList)} ready to list`} />
        <KpiCard title="Inventory cost" value={money(snap.costOnHand)} sub={`${num(snap.unitsOnHand)} units you still own`} hint="What you paid for the stock you still have." />
        <KpiCard title="Inventory value" value={snap.marketValueOnHand > 0 ? money(snap.marketValueOnHand) : "—"}
          kind={snap.marketValueOnHand > 0 ? "market" : "nodata"}
          sub={snap.unitsMissingMarketValue > 0 ? `${num(snap.unitsMissingMarketValue)} units have no market value yet` : "from market values you entered"} />
      </section>

      <section className="card mt-6 p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Last 12 months</h2>
          <DataLabel kind="yours" />
        </div>
        <RevenueProfitChart data={series} />
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <ProductList title="Making money" empty="No profitable sales in this period yet." rows={winners} good />
        <ProductList title="Losing money" empty="Nothing lost money in this period." rows={losers} />
      </section>
    </>
  );
}

function ProductList({ title, rows, empty, good }: { title: string; empty: string; good?: boolean; rows: { productId: string; name: string; unitsSold: number; profit: number; margin: number | null }[] }) {
  return (
    <div className="card min-w-0 p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">{empty}</p>
      ) : (
        <ol className="divide-y divide-slate-100">
          {rows.map((r, i) => (
            <li key={r.productId} className="flex items-center gap-3 py-2 text-sm">
              <span className="w-5 text-slate-400">{i + 1}.</span>
              <span className="min-w-0 flex-1 truncate">{r.name}</span>
              <span className="shrink-0 whitespace-nowrap text-xs text-slate-500">{r.unitsSold} sold · {pct(r.margin)}</span>
              <span className={`w-20 shrink-0 text-right font-medium tabular-nums ${good ? "text-emerald-600" : "text-rose-600"}`}>
                {r.profit > 0 ? "+" : ""}{money(r.profit)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
