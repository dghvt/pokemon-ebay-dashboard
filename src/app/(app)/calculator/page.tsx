import type { Metadata } from "next";
import { Calculator } from "@/components/Calculator";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Profit calculator" };

export default function CalculatorPage() {
  return (
    <>
      <PageHeader title="Profit calculator" intro="Check a product before you buy it. Type what you'd pay and what you think it will sell for, and see what you'd really keep after eBay fees and shipping." />
      <Calculator />
    </>
  );
}
