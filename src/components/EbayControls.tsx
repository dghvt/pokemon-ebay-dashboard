"use client";
import { startTransition, useActionState } from "react";
import { matchLine, syncEbayNow, type EbayFormState } from "@/app/(app)/ebay/actions";

export function SyncButton() {
  const [state, run, pending] = useActionState<EbayFormState>(syncEbayNow, {});
  return (
    <div className="space-y-2">
      <button type="button" className="btn" disabled={pending} onClick={() => startTransition(() => run())}>
        {pending ? "Syncing with eBay…" : "Sync now"}
      </button>
      {state.message && <p className="text-sm text-emerald-700">{state.message}</p>}
      {state.error && <p className="text-sm text-rose-700">{state.error}</p>}
    </div>
  );
}

export function MatchForm({ lineId, options }: { lineId: string; options: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<EbayFormState, FormData>(matchLine, {});
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); startTransition(() => action(fd)); }}
      className="flex flex-col gap-2 sm:flex-row sm:items-center"
    >
      <input type="hidden" name="line_id" value={lineId} />
      <select name="inventory_item_id" className="field sm:max-w-xs" defaultValue="" aria-label="Which inventory item was this?">
        <option value="" disabled>Which item was this?</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
      <button className="btn-secondary" disabled={pending}>{pending ? "Matching…" : "Match"}</button>
      {state.error && <p className="text-sm text-rose-700">{state.error}</p>}
      {state.message && <p className="text-sm text-emerald-700">{state.message}</p>}
    </form>
  );
}
