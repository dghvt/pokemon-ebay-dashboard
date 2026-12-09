import { ComingSoon } from "@/components/ComingSoon";
export const metadata = { title: "eBay connection" };
export default function Page() {
  return <ComingSoon title="eBay connection" phase="phase 2" points={[
    "A Connect eBay button. You'll log in on eBay's own page; this site never sees your password.",
    "Your active listings and completed orders imported automatically.",
    "Real eBay fees, shipping labels, refunds and payouts instead of estimates.",
    "Profit per order worked out automatically, and listing views and clicks.",
  ]} note="Needs a free eBay Developers Program account. We'll set it up together." />;
}
