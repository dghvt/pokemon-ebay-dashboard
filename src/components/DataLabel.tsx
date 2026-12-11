// Every number on the site says where it came from. See docs/architecture.md, "No made-up numbers".
const STYLES = {
  yours: { text: "Your data", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", tip: "Comes from your own purchases, sales and expenses." },
  ebay: { text: "From eBay", cls: "bg-indigo-50 text-indigo-700 ring-indigo-200", tip: "Imported from your eBay account through eBay's official API." },
  market: { text: "Market price", cls: "bg-sky-50 text-sky-700 ring-sky-200", tip: "A price from a named source on a given date. Not a guaranteed sale price." },
  estimate: { text: "Estimate", cls: "bg-amber-50 text-amber-800 ring-amber-200", tip: "Worked out by this site from a formula. Check it before relying on it." },
  ai: { text: "AI suggestion", cls: "bg-violet-50 text-violet-700 ring-violet-200", tip: "Written by AI. Not verified data." },
  nodata: { text: "No data", cls: "bg-slate-100 text-slate-500 ring-slate-200", tip: "Nothing recorded yet." },
} as const;

export type DataKind = keyof typeof STYLES;

export function DataLabel({ kind, detail }: { kind: DataKind; detail?: string }) {
  const s = STYLES[kind];
  return (
    <span
      title={detail ? `${s.tip} ${detail}` : s.tip}
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset ${s.cls}`}
    >
      {s.text}
    </span>
  );
}
