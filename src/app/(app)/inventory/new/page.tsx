import type { Metadata } from "next";
import Link from "next/link";
import { loadBusinessData } from "@/lib/data";
import { todayString } from "@/lib/dates";
import { InventoryForm } from "@/components/InventoryForm";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Add inventory" };

export default async function NewInventoryPage() {
  const { products } = await loadBusinessData();
  return (
    <>
      <Link href="/inventory" className="text-sm text-indigo-600 hover:underline">← Inventory</Link>
      <PageHeader title="Add inventory" intro="Record something you bought, or something you're thinking of buying (set the status to Researching or Planned purchase)." />
      <div className="card max-w-3xl p-5">
        <InventoryForm products={products} today={todayString()} />
      </div>
    </>
  );
}
