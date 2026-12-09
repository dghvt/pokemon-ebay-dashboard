import Link from "next/link";
export default function NotFound() {
  return (
    <div className="card max-w-md p-6">
      <h1 className="font-semibold">Not found</h1>
      <p className="mt-1 text-sm text-slate-600">That page or item doesn't exist (or was deleted).</p>
      <Link href="/" className="btn mt-4">Back to dashboard</Link>
    </div>
  );
}
