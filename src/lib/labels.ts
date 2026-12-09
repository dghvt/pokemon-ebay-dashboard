import type { ExpenseCategory, InventoryStatus, ProductCategory, SaleStatus } from "./types";

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  booster_box: "Booster box",
  elite_trainer_box: "Elite Trainer Box",
  booster_pack: "Booster pack",
  bundle: "Bundle",
  tin_collection: "Tin / collection box",
  single_card: "Single card",
  graded_card: "Graded card",
  other: "Other",
};

/** Sealed products vs individual cards, used to split reports. */
export const CATEGORY_GROUP: Record<ProductCategory, "Sealed" | "Singles" | "Graded" | "Other"> = {
  booster_box: "Sealed",
  elite_trainer_box: "Sealed",
  booster_pack: "Sealed",
  bundle: "Sealed",
  tin_collection: "Sealed",
  single_card: "Singles",
  graded_card: "Graded",
  other: "Other",
};

export const STATUS_LABELS: Record<InventoryStatus, string> = {
  researching: "Researching",
  planned: "Planned purchase",
  purchased: "Purchased",
  ready_to_list: "Ready to list",
  listed: "Listed",
  sold: "Sold",
  returned: "Returned",
};

export const STATUS_COLORS: Record<InventoryStatus, string> = {
  researching: "bg-slate-100 text-slate-700",
  planned: "bg-violet-100 text-violet-700",
  purchased: "bg-blue-100 text-blue-700",
  ready_to_list: "bg-amber-100 text-amber-800",
  listed: "bg-sky-100 text-sky-800",
  sold: "bg-emerald-100 text-emerald-800",
  returned: "bg-rose-100 text-rose-700",
};

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  completed: "Completed",
  returned: "Returned (item came back)",
  refunded: "Refunded (item not returned)",
};

export const EXPENSE_LABELS: Record<ExpenseCategory, string> = {
  supplies: "Packaging & supplies",
  shipping: "Shipping (not tied to a sale)",
  subscriptions: "Subscriptions & software",
  grading: "Grading fees",
  fees: "Other fees",
  other: "Other",
};

/** Statuses where you have actually spent the money. */
export const OWNED_STATUSES: InventoryStatus[] = ["purchased", "ready_to_list", "listed", "sold", "returned"];
