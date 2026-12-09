import type { Metadata } from "next";
import { loadBusinessData } from "@/lib/data";
import { inRange, periodRanges, todayString } from "@/lib/dates";
import { money, shortDate } from "@/lib/format";
import { EXPENSE_LABELS } from "@/lib/labels";
import type { ExpenseCategory } from "@/lib/types";
import { PageHeader } from "@/components/PageHeader";
import { parsePeriod, PeriodPicker } from "@/components/PeriodPicker";
import { ExpenseForm } from "@/components/ExpenseForm";
import { deleteExpense } from "../actions";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const period = parsePeriod(sp.period ?? "all");
  const { expenses } = await loadBusinessData();
  const today = todayString();
  const { current } = periodRanges(period, today);
  const shown = expenses.filter((e) => inRange(e.expense_date, current));
  const byCat = shown.reduce<Partial<Record<ExpenseCategory, number>>>((a, e) => ({ ...a, [e.category]: (a[e.category] ?? 0) + e.amount }), {});
  const total = shown.reduce((a, e) => a + e.amount, 0);

  return (
    <>
      <PageHeader
        title="Expenses"
        intro="Business costs that aren't part of a single sale: supplies, subscriptions, grading and so on. Stock you buy goes in Inventory, and shipping labels for a sale go on that sale."
        actions={<PeriodPicker current={period} basePath="/expenses" />}
      />
      <div className="card mb-6 p-4">
        <ExpenseForm today={today} />
        {sp.saved && <p className="mt-3 text-sm text-emerald-700">Expense added.</p>}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-4">
          <h2 className="mb-3 font-semibold">By type</h2>
          <ul className="space-y-2 text-sm">
            {(Object.keys(EXPENSE_LABELS) as ExpenseCategory[]).filter((c) => byCat[c]).map((c) => (
              <li key={c}>
                <div className="flex justify-between"><span>{EXPENSE_LABELS[c]}</span><span className="tabular-nums">{money(byCat[c]!)}</span></div>
                <div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded bg-indigo-500" style={{ width: `${(byCat[c]! / total) * 100}%` }} /></div>
              </li>
            ))}
            <li className="flex justify-between border-t border-slate-100 pt-2 font-semibold"><span>Total</span><span className="tabular-nums">{money(total)}</span></li>
          </ul>
        </div>
        <div className="card table-wrap lg:col-span-2">
          {shown.length === 0 ? <p className="p-6 text-sm text-slate-500">No expenses in this period.</p> : (
            <table className="table">
              <thead><tr><th>Date</th><th>Type</th><th>What for</th><th className="text-right">Amount</th><th /></tr></thead>
              <tbody>
                {shown.map((e) => (
                  <tr key={e.id}>
                    <td>{shortDate(e.expense_date)}</td>
                    <td>{EXPENSE_LABELS[e.category]}</td>
                    <td className="max-w-[16rem] truncate">{e.description ?? "—"}</td>
                    <td className="text-right tabular-nums">{money(e.amount)}</td>
                    <td>
                      <form action={deleteExpense}><input type="hidden" name="id" value={e.id} /><button className="btn-danger">Delete</button></form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
