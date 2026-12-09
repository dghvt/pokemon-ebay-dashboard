import Link from "next/link";
import { notFound } from "next/navigation";
import { LESSONS } from "@/lib/lessons";

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = LESSONS.findIndex((l) => l.slug === slug);
  if (i < 0) notFound();
  const lesson = LESSONS[i];
  const next = LESSONS[i + 1];
  return (
    <article className="max-w-2xl">
      <Link href="/learn" className="text-sm text-indigo-600 hover:underline">← All lessons</Link>
      <p className="mt-4 text-xs text-slate-500">Lesson {i + 1} · {lesson.level} · {lesson.minutes} min</p>
      <h1 className="mt-1 text-2xl font-semibold">{lesson.title}</h1>
      <p className="mt-2 text-slate-600">{lesson.summary}</p>
      {lesson.sections.map((s) => (
        <section key={s.heading} className="mt-6">
          <h2 className="mb-2 text-lg font-semibold">{s.heading}</h2>
          {s.body.map((p, j) => <p key={j} className="mb-3 leading-relaxed text-slate-700">{p}</p>)}
        </section>
      ))}
      {next && (
        <Link href={`/learn/${next.slug}`} className="card mt-8 block p-4 hover:border-indigo-300">
          <p className="text-xs text-slate-500">Next lesson</p>
          <p className="font-medium text-indigo-700">{next.title} →</p>
        </Link>
      )}
    </article>
  );
}
