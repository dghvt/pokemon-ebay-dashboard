import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { MobileNav, SideNav } from "@/components/Nav";
import { signOut } from "../login/actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { email } = await requireUser();
  return (
    <div className="min-h-screen lg:flex">
      <aside className="hidden w-60 shrink-0 border-r border-slate-200 bg-white px-3 py-5 lg:flex lg:flex-col">
        <Link href="/" className="mb-6 flex items-center gap-2 px-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-sm font-bold text-white">P</span>
          <span className="text-sm font-semibold leading-tight">Pokémon eBay<br />Dashboard</span>
        </Link>
        <SideNav />
        <div className="mt-auto px-3 pt-6 text-xs text-slate-500">
          <p className="truncate" title={email}>{email}</p>
          <form action={signOut}>
            <button className="mt-1 text-indigo-600 hover:underline">Sign out</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-[#f6f7f9]/95 pt-3 backdrop-blur lg:hidden">
          <div className="mb-2 flex items-center justify-between px-4">
            <Link href="/" className="text-sm font-semibold">Pokémon eBay Dashboard</Link>
            <form action={signOut}>
              <button className="text-xs text-indigo-600">Sign out</button>
            </form>
          </div>
          <MobileNav />
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
