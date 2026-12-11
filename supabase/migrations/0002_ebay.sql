-- Phase 2: eBay connection (official OAuth), imported order lines, active listings.

-- One eBay connection per owner. Tokens are encrypted by the app (AES-256-GCM)
-- before they are stored, so the database never holds a usable token.
create table public.ebay_connections (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  ebay_user_id text,
  ebay_username text,
  refresh_token_enc text not null,
  refresh_token_expires_at timestamptz,
  access_token_enc text,
  access_token_expires_at timestamptz,
  scopes text,
  last_synced_at timestamptz,
  last_sync_error text,
  connected_at timestamptz not null default now()
);

-- One row per line of an eBay order. Matching a line to inventory creates a real sale.
create type public.ebay_line_state as enum ('unmatched', 'matched', 'ignored', 'cancelled');

create table public.ebay_order_lines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  order_id text not null,
  line_item_id text not null,
  legacy_item_id text,
  sku text,
  title text not null,
  quantity integer not null default 1 check (quantity > 0),
  order_date date not null,
  item_total numeric(12,2) not null default 0,
  shipping_charged numeric(12,2) not null default 0,
  ebay_fees numeric(12,2) not null default 0,
  shipping_label_cost numeric(12,2) not null default 0,
  refund_amount numeric(12,2) not null default 0,
  payment_status text,
  fulfillment_status text,
  cancelled boolean not null default false,
  state public.ebay_line_state not null default 'unmatched',
  sale_id uuid references public.sales(id) on delete set null,
  synced_at timestamptz not null default now(),
  unique (user_id, line_item_id)
);
create index ebay_order_lines_user_state_idx on public.ebay_order_lines (user_id, state, order_date);

create table public.ebay_listings (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_id text not null,
  title text not null,
  sku text,
  price numeric(12,2),
  quantity_available integer,
  quantity_sold integer,
  watch_count integer,
  listing_url text,
  image_url text,
  start_time timestamptz,
  synced_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- A sale imported from eBay remembers which order line it came from.
alter table public.sales add column ebay_line_item_id text;
create unique index sales_ebay_line_uidx on public.sales (user_id, ebay_line_item_id) where ebay_line_item_id is not null;

alter table public.ebay_connections enable row level security;
alter table public.ebay_order_lines enable row level security;
alter table public.ebay_listings enable row level security;
create policy "owner all" on public.ebay_connections for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner all" on public.ebay_order_lines for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "owner all" on public.ebay_listings for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- eBay's required "marketplace account deletion" notices are handled by
-- /api/ebay/account-deletion, which checks eBay's signature and then erases
-- the eBay rows for that user with the server-only Supabase secret key.
