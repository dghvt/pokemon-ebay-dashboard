import { STATUS_COLORS, STATUS_LABELS } from "@/lib/labels";
import type { InventoryStatus } from "@/lib/types";

export function StatusChip({ status }: { status: InventoryStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
