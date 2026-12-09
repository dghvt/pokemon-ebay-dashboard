import { DataLabel, type DataKind } from "./DataLabel";

export function KpiCard({
  title, value, sub, change, kind = "yours", hint,
}: {
  title: string;
  value: string;
  sub?: string;
  change?: { value: number; label: string; goodWhenUp?: boolean } | null;
  kind?: DataKind;
  hint?: string;
}) {
  let changeEl = null;
  if (change && Number.isFinite(change.value) && change.value !== 0) {
    const up = change.value > 0;
    const good = change.goodWhenUp === false ? !up : up;
    changeEl = (
      <span className={`text-xs font-medium ${good ? "text-emerald-600" : "text-rose-600"}`}>
        {up ? "▲" : "▼"} {change.label}
      </span>
    );
  }
  return (
    <div className="card p-4" title={hint}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{title}</p>
        <DataLabel kind={kind} />
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {changeEl}
        {sub && <span>{sub}</span>}
      </div>
    </div>
  );
}
