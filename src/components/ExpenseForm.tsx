"use client";
import { useActionState } from "react";
import { addExpense, type FormState } from "@/app/(app)/actions";
import { EXPENSE_LABELS } from "@/lib/labels";

export function ExpenseForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addExpense, {});
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-5 sm:items-end">
      <div>
        <label className="label" htmlFor="expense_date">Date</label>
        <input id="expense_date" name="expense_date" type="date" defaultValue={today} className="field" />
      </div>
      <div>
        <label className="label" htmlFor="category">Type</label>
        <select id="category" name="category" className="field">
          {Object.entries(EXPENSE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="amount">Amount ($)</label>
        <input id="amount" name="amount" type="number" min={0} step="0.01" inputMode="decimal" required className="field" />
      </div>
      <div>
        <label className="label" htmlFor="description">What for</label>
        <input id="description" name="description" placeholder="e.g. 100 top loaders" className="field" />
      </div>
      <button className="btn" disabled={pending}>{pending ? "Adding…" : "Add expense"}</button>
      {state.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-5">{state.error}</p>}
    </form>
  );
}
