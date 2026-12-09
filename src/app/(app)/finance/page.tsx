import type { Metadata } from "next";
import Link from "next/link";
import { loadBusinessData } from "@/lib/data";
import { bucketLabel, type Granularity } from "@/lib/dates";
import { productPerformance, reportBy, summarize, type Summary } from "@/lib/finance";
import { money, num, pct } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { DataLabel } from "@/components/DataLabel";

export const metadata: Metadata = { title: "Finance" };

const GRAINS: Record<Granularity, string> = { day: "Daily", week: "Weekly", month: "Monthly", quarter: "Quarterly", year: "Yearly", all: "All-time" };

const COLUMNS: { key: keyof Summary; label: string; kind?: "pct" | "count"; cost?: boolean }[] = [
  { key: "grossRevenue", label: "Gross revenue" },
  { key: "refunds", label: "Refunds", cost: true },
  { key: "netSales", label: "Net sales" },
  { key: "cogs", label: "Cost of items sold", cost: true },
  { key: "grossProfit", label: "Gross profit" },
  { key: "ebayFees", label: "eBay fees", cost: true },
  { key: "shippingLabels", label: "Shipping labels", cost: true },
  { key: "packaging", label: "Packaging", cost: true },
  { key: "otherExpenses", label: "Other expenses", cost: true },
  { key: "netProfit", label: "Net profit" },
  { key: "margin", label: "Margin", kind: "pct" },
  { key: "roi", label: "ROI", kind: "pct" },
  { key: "inventoryPurchased", label: "Stock bought", cost: true },
  { key: "cashFlow", label: "Cash flow" },
  { key: "orders", label: "Orders", kind: "count" },
];

const fmt = (s: Summary, c: (typeof COLUMNS)[number]) => {
  const v = s[c.key] as number | null;
  if (c.kind === "pct") return pct(v);
  if (c.kind === "count") return num(v ?? 0);
  return money(v);
};

export default async function FinancePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = (await searchParams).view;
  const grain: Granularity = typeof raw === "string" && raw in GRAINS ? (raw as Granularity) : "month";
  const data = await loadBusinessData();
  const rows = reportBy(data, grain);
  const all = summarize(data, { start: null, end: null });
  const perf = productPerformance(data, { start: null, end: null }).sort((a, b) => b.profit - a.profit);
  const groups = ["Sealed", "Singles", "Graded", "Other"].map((g) => {
    const r = perf.filter((p) => p.group === g);
    return { g, sales: r.reduce((a, x) => a + x.netSales, 0), profit: r.reduce((a, x) => a + x.profit, 0), units: r.reduce((a, x) => a + x.unitsSold, 0) };
  }).filter((x) => x.units > 0);

  return (
    <>
      <PageHeader
        title="Finance"
        intro="Every dollar in and out. Revenue is what buyers paid; net profit is what you actually keep after every cost."
      />

      <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Big label="All-time net sales" value={money(all.netSales)} />
        <Big label="All-time net profit" value={money(all.netProfit)} tone={all.netProfit >= 0 ? "good" : "bad"} />
        <Big label="All-time margin" value={pct(all.margin)} />
        <Big label="All-time ROI" value={pct(all.roi)} />
      </section>
      {all.estimatedFeeOrders > 0 && (
        <p className="mb-4 text-xs text-slate-500"><DataLabel kind="estimate" /> {all.estimatedFeeOrders} sales use an estimated eBay fee. Type the real fee on the sale, or connect eBay in phase 2, to make these exact.</p>
      )}

      <div className="mb-3 flex flex-wrap gap-1">
        {(Object.keys(GRAINS) as Granularity[]).map((g) => (
          <Link key={g} href={`/finance?view=${g}`} className={`rounded-full px-3 py-1 text-sm ring-1 ring-slate-200 ${g === grain ? "bg-indigo-600 text-white" : "bg-white text-slate-600"}`}>{GRAINS[g]}</Link>
        ))}
      </div>
      <section className="card table-wrap mb-8">
        {rows.length === 0 ? <p className="p-6 text-sm text-slate-500">No money in or out yet.</p> : (
          <table className="table">
            <thead><tr><th className="sticky left-0 bg-slate-50">Period</th>{COLUMNS.map((c) => <th key={c.key} className="text-right">{c.label}</th>)}</tr></thead>
            <tbody>
              {rows.map(({ bucket, summary }) => (
                <tr key={bucket}>
                  <td className="sticky left-0 bg-white font-medium">{bucketLabel(bucket, grain)}</td>
                  {COLUMNS.map((c) => {
                    const v = summary[c.key] as number | null;
                    const tone = c.key === "netProfit" || c.key === "cashFlow" ? (v ?? 0) >= 0 ? "text-emerald-600" : "text-rose-600" : c.cost ? "text-slate-500" : "";
                    return <td key={c.key} className={`text-right tabular-nums ${tone}`}>{fmt(summary, c)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card table-wrap lg:col-span-2">
          <h2 className="px-4 pt-4 font-semibold">Profit by product (all time)</h2>
          <p className="px-4 pb-2 text-xs text-slate-500">Which products make you money and which cost you money.</p>
          {perf.length === 0 ? <p className="p-4 text-sm text-slate-500">Nothing yet.</p> : (
            <table className="table">
              <thead><tr><th>Product</th><th>Type</th><th className="text-right">Sold</th><th className="text-right">Net sales</th><th className="text-right">Profit</th><th className="text-right">Margin</th><th className="text-right">Still own</th><th className="text-right">Cost of what you own</th></tr></thead>
              <tbody>
                {perf.map((p) => (
                  <tr key={p.productId}>
                    <td className="max-w-[16rem] truncate">{p.name}</td>
                    <td>{p.group}</td>
                    <td className="text-right">{p.unitsSold}</td>
                    <td className="text-right tabular-nums">{money(p.netSales)}</td>
                    <td className={`text-right font-medium tabular-nums ${p.profit > 0 ? "text-emerald-600" : p.profit < 0 ? "text-rose-600" : ""}`}>{money(p.profit)}</td>
                    <td className="text-right">{pct(p.margin)}</td>
                    <td className="text-right">{p.unitsOnHand}</td>
                    <td className="text-right tabular-nums">{money(p.costOnHand)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">Sealed vs singles</h2>
          {groups.length === 0 ? <p className="text-sm text-slate-500">No sales yet.</p> : (
            <ul className="space-y-3 text-sm">
              {groups.map((g) => (
                <li key={g.g} className="flex justify-between gap-2">
                  <span>{g.g}<span className="block text-xs text-slate-500">{g.units} sold · {money(g.sales)}</span></span>
                  <span className={`font-medium ${g.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{money(g.profit)}</span>
                </li>
              ))}
            </ul>
          )}
          <h2 className="mb-2 mt-8 font-semibold">What the words mean</h2>
          <dl className="space-y-2 text-xs text-slate-600">
            <div><dt className="font-medium text-slate-800">Gross revenue</dt><dd>What buyers paid you for items and shipping.</dd></div>
            <div><dt className="font-medium text-slate-800">Net sales</dt><dd>Gross revenue minus refunds.</dd></div>
            <div><dt className="font-medium text-slate-800">Cost of items sold</dt><dd>What you paid for the units you sold, including your purchase shipping and tax.</dd></div>
            <div><dt className="font-medium text-slate-800">Gross profit</dt><dd>Net sales minus cost of items sold.</dd></div>
            <div><dt className="font-medium text-slate-800">Net profit</dt><dd>Gross profit minus eBay fees, shipping labels, packaging and other expenses. This is what you actually made.</dd></div>
            <div><dt className="font-medium text-slate-800">Margin</dt><dd>Net profit as a share of net sales.</dd></div>
            <div><dt className="font-medium text-slate-800">ROI</dt><dd>Return on investment: net profit divided by everything you spent to earn it.</dd></div>
            <div><dt className="font-medium text-slate-800">Cash flow</dt><dd>Money in minus money out in the period, including new stock you bought. It can be negative while profit is positive when you're building up stock.</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}

function Big({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="card p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${tone === "good" ? "text-emerald-600" : tone === "bad" ? "text-rose-600" : ""}`}>{value}</p>
    </div>
  );
}
