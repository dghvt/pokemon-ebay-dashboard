# How it's built

- **Website**: Next.js 16 (App Router, React 19, TypeScript), styled with Tailwind. Charts use Recharts.
- **Database and sign-in**: Supabase (Postgres). Free plan, project `pokemon-ebay-dashboard`.
- **Hosting**: planned on Vercel's free plan.

## Folders
- `src/app/(app)/`: the signed-in pages. `actions.ts` holds every save/delete; each one checks who's signed in first.
- `src/app/login/`: sign-in and first-time account creation.
- `src/lib/`: the math and helpers. `finance.ts` (profit, margin, ROI), `fees.ts` (eBay fee estimate), `dates.ts` (periods and time zone), `data.ts` (loads your data).
- `src/components/`: shared pieces (cards, forms, chart, labels).
- `supabase/migrations/`: the database design.
- `tests/`: math tests.

## Data
Four tables, each row owned by one user (row-level security):
`products` → `inventory_items` (what you bought) → `sales` (what you sold); plus `expenses`.

## Rules the code follows
1. **No made-up numbers.** Every figure is labeled Your data, Estimate or Market price. Market values require the date they were checked. Estimated fees are flagged per sale.
2. **No eBay password, ever.** Phase 2 will use eBay's official OAuth sign-in.
3. **No scraping eBay.** Only official APIs.

## Money definitions
- Cost per unit = (price + shipping + tax) ÷ quantity.
- Net sales = what buyers paid − refunds.
- Gross profit = net sales − cost of the items sold.
- Net profit = gross profit − eBay fees − shipping labels − packaging − other expenses.
- A returned item's cost goes back into inventory; a refund without a return keeps the cost.
