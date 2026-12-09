import Link from "next/link";
import { PERIOD_LABELS, type PeriodKey } from "@/lib/dates";

export function PeriodPicker({ current, basePath }: { current: PeriodKey; basePath: string }) {
  return (
    <div className="inline-flex flex-wrap rounded-lg border border-slate-200 bg-white p-0.5 text-sm shadow-sm">
      {(Object.keys(PERIOD_LABELS) as PeriodKey[]).map((k) => (
        <Link
          key={k}
          href={`${basePath}?period=${k}`}
          className={`rounded-md px-3 py-1.5 ${k === current ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
        >
          {PERIOD_LABELS[k]}
        </Link>
      ))}
    </div>
  );
}

export function parsePeriod(v: string | string[] | undefined): PeriodKey {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s in PERIOD_LABELS ? (s as PeriodKey) : "this_month";
}
