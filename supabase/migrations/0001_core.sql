-- Phase 1 core tables: products, inventory, sales, expenses.
-- Every row belongs to one user (user_id). Row-level security makes sure
-- a signed-in user can only ever read or change their own rows.

create type public.product_category as enum (
  'booster_box', 'elite_trainer_box', 'booster_pack', 'bundle',
  'tin_collection', 'single_card', 'graded_card', 'other'
);

create type public.inventory_status as enum (
  'researching', 'planned', 'purchased', 'ready_to_list', 'listed', 'sold', 'returned'
);

create type public.sale_status as enum ('completed', 'returned', 'refunded');

create type public.expense_category as enum (
  'supplies', 'shipping', 'subscriptions', 'grading', 'fees', 'other'
);

-- A product is a thing you can buy or sell, e.g. "Prismatic Evolutions Elite Trainer Box".
create table public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  category public.product_category not null default 'other',
  set_name text,
  release_date date,
  image_url text,
  notes text,
  created_at timestamptz not null default now()
);
create unique index products_user_name_idx on public.products (user_id, lower(name));

-- An inventory item is one purchase of a product: how many, what you paid, and where it is now.
create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  status public.inventory_status not null default 'purchased',
  quantity integer not null default 1 check (quantity >= 0),
  unit_price numeric(12,2) not null default 0 check (unit_price >= 0),
  shipping_cost numeric(12,2) not null default 0 check (shipping_cost >= 0),
  tax numeric(12,2) not null default 0 check (tax >= 0),
  purchase_date date,
  source text,
  listing_price numeric(12,2) check (listing_price >= 0),
  ebay_url text,
  market_value numeric(12,2) check (market_value >= 0),
  market_value_source text,
  market_value_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index inventory_items_user_idx on public.inventory_items (user_id);
create index inventory_items_product_idx on public.inventory_items (product_id);

-- A sale is one order (or part of one) of an inventory item.
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  inventory_item_id uuid not null references public.inventory_items(id) on delete restrict,
  sale_date date not null default current_date,
  quantity integer not null default 1 check (quantity > 0),
  sale_price numeric(12,2) not null check (sale_price >= 0),
  shipping_charged numeric(12,2) not null default 0 check (shipping_charged >= 0),
  ebay_fees numeric(12,2) not null default 0 check (ebay_fees >= 0),
  fees_are_estimated boolean not null default true,
  shipping_label_cost numeric(12,2) not null default 0 check (shipping_label_cost >= 0),
  packaging_cost numeric(12,2) not null default 0 check (packaging_cost >= 0),
  refund_amount numeric(12,2) not null default 0 check (refund_amount >= 0),
  status public.sale_status not null default 'completed',
  order_ref text,
  notes text,
  created_at timestamptz not null default now()
);
create index sales_user_date_idx on public.sales (user_id, sale_date);
create index sales_item_idx on public.sales (inventory_item_id);

-- Any other business cost: supplies, subscriptions, grading fees and so on.
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  expense_date date not null default current_date,
  category public.expense_category not null default 'other',
  amount numeric(12,2) not null check (amount >= 0),
  description text,
  created_at timestamptz not null default now()
);
create index expenses_user_date_idx on public.expenses (user_id, expense_date);

-- Keep updated_at fresh on inventory edits.
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger inventory_items_touch before update on public.inventory_items
  for each row execute function public.touch_updated_at();

-- Row-level security: owners only.
alter table public.products enable row level security;
alter table public.inventory_items enable row level security;
alter table public.sales enable row level security;
alter table public.expenses enable row level security;

create policy "owner all" on public.products for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner all" on public.inventory_items for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner all" on public.sales for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner all" on public.expenses for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
