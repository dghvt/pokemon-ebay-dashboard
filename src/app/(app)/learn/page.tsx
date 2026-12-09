import type { Metadata } from "next";
import Link from "next/link";
import { LESSONS } from "@/lib/lessons";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Learn" };

export default function LearnPage() {
  return (
    <>
      <PageHeader title="Learning Center" intro="Short lessons that take you from complete beginner to confident seller. Start at the top." />
      <ol className="grid gap-3 md:grid-cols-2">
        {LESSONS.map((l, i) => (
          <li key={l.slug}>
            <Link href={`/learn/${l.slug}`} className="card block h-full p-4 hover:border-indigo-300">
              <p className="text-xs text-slate-500">Lesson {i + 1} · {l.level} · {l.minutes} min</p>
              <h2 className="mt-1 font-semibold text-slate-900">{l.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{l.summary}</p>
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
