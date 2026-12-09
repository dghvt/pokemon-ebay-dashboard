import { PageHeader } from "./PageHeader";

export function ComingSoon({ title, phase, points, note }: { title: string; phase: string; points: string[]; note?: string }) {
  return (
    <>
      <PageHeader title={title} intro={`Coming in ${phase}. Here's what this page will do:`} />
      <div className="card max-w-2xl p-5">
        <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">{points.map((p) => <li key={p}>{p}</li>)}</ul>
        {note && <p className="mt-4 text-xs text-slate-500">{note}</p>}
      </div>
    </>
  );
}
