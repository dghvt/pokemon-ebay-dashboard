"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const NAV = [
  { href: "/", label: "Dashboard", icon: "▦" },
  { href: "/inventory", label: "Inventory", icon: "▤" },
  { href: "/sales", label: "Sales", icon: "↗" },
  { href: "/expenses", label: "Expenses", icon: "↘" },
  { href: "/finance", label: "Finance", icon: "$" },
  { href: "/calculator", label: "Profit calculator", icon: "±" },
  { href: "/learn", label: "Learn", icon: "✎" },
  { href: "/research", label: "Research", icon: "⌕", soon: "Phase 3" },
  { href: "/ebay", label: "eBay connection", icon: "⇄", soon: "Phase 2" },
  { href: "/assistant", label: "AI assistant", icon: "✦", soon: "Later" },
];

function isActive(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href);
}

export function SideNav() {
  const path = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {NAV.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
            isActive(path, n.href) ? "bg-indigo-50 font-medium text-indigo-700" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <span className="w-4 text-center text-slate-400">{n.icon}</span>
          <span className="flex-1">{n.label}</span>
          {n.soon && <span className="rounded bg-slate-100 px-1.5 text-[10px] text-slate-500">{n.soon}</span>}
        </Link>
      ))}
    </nav>
  );
}

export function MobileNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-2">
      {NAV.filter((n) => !n.soon).map((n) => (
        <Link
          key={n.href}
          href={n.href}
          className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${
            isActive(path, n.href) ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"
          }`}
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
