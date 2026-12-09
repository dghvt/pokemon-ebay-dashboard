import { ComingSoon } from "@/components/ComingSoon";
export const metadata = { title: "AI assistant" };
export default function Page() {
  return <ComingSoon title="AI business assistant" phase="a later phase" points={[
    "Ask questions like \"Which products made me the most profit this month?\" and get answers from your real data.",
    "Every answer shows which records it used, and AI suggestions are always labeled as suggestions.",
    "It can read your data but can't change anything.",
  ]} note="Needs a pay-per-use Anthropic account. You chose to wait on this, so it's parked." />;
}
