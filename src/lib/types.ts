// Shapes of the rows stored in the database (see supabase/migrations).

export type ProductCategory =
  | "booster_box" | "elite_trainer_box" | "booster_pack" | "bundle"
  | "tin_collection" | "single_card" | "graded_card" | "other";

export type InventoryStatus =
  | "researching" | "planned" | "purchased" | "ready_to_list" | "listed" | "sold" | "returned";

export type SaleStatus = "completed" | "returned" | "refunded";

export type ExpenseCategory = "supplies" | "shipping" | "subscriptions" | "grading" | "fees" | "other";

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  set_name: string | null;
  release_date: string | null;
  image_url: string | null;
  notes: string | null;
}

export interface InventoryItem {
  id: string;
  product_id: string;
  status: InventoryStatus;
  quantity: number;
  unit_price: number;
  shipping_cost: number;
  tax: number;
  purchase_date: string | null;
  source: string | null;
  listing_price: number | null;
  ebay_url: string | null;
  market_value: number | null;
  market_value_source: string | null;
  market_value_date: string | null;
  notes: string | null;
  created_at: string;
}

export interface Sale {
  id: string;
  inventory_item_id: string;
  sale_date: string;
  quantity: number;
  sale_price: number;
  shipping_charged: number;
  ebay_fees: number;
  fees_are_estimated: boolean;
  shipping_label_cost: number;
  packaging_cost: number;
  refund_amount: number;
  status: SaleStatus;
  order_ref: string | null;
  notes: string | null;
}

export interface Expense {
  id: string;
  expense_date: string;
  category: ExpenseCategory;
  amount: number;
  description: string | null;
}
