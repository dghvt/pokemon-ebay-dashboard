# Pokémon eBay Dashboard

A private website for running a Pokémon card eBay business: track what you buy, what you sell, every cost, and whether you're actually making money.

Only the owner can sign in. Nothing here is public.

## What works today (Phase 1)

| Page | What it does |
|---|---|
| Dashboard | Revenue, profit, margin, expenses, inventory cost and value, a 12-month chart, and your best and worst products. Pick this month, last month, quarter, year or all time. |
| Inventory | Every product you've bought: what it cost (including shipping and tax), its status (researching → purchased → listed → sold), and what it might be worth. |
| Sales | Every sale, with eBay fees, shipping label, packaging and refunds. If you don't type the eBay fee, it's estimated and labeled "Estimate". |
| Expenses | Supplies, subscriptions, grading and other costs that aren't tied to one product. |
| Finance | Reports by day, week, month, quarter or year; profit by product; sealed vs singles; a plain-English glossary. |
| Profit calculator | "If I buy at X and sell at Y, what do I keep?" with break-even price. |
| Learn | 8 beginner lessons on Pokémon cards and selling on eBay. |

Coming later: eBay connection (Phase 2), product research (Phase 3), AI assistant (Phase 4). See [ROADMAP.md](ROADMAP.md).

## The number rule

Every number shows where it came from:

- **Your data**: something you typed in (a purchase, a sale).
- **Estimate**: worked out by a formula, like eBay fees.
- **Market price**: a value you looked up and entered, with the date you checked.

The site never makes up prices or sales data.

## Running it on a computer

You need Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # open http://localhost:3000
```

Checks:

```bash
npm test          # math tests (profit, fees, dates)
npm run typecheck
npm run lint
npm run build
```

## Settings (`.env.local`)

| Name | What it is |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project address |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase's public key (safe in the browser; the database rules protect your data) |
| `ALLOWED_EMAILS` | The only email(s) allowed to create an account, comma separated |
| `BUSINESS_TIMEZONE` | Optional. Defaults to `America/New_York`. Decides what "today" means. |

More detail: [docs/architecture.md](docs/architecture.md) and [docs/decisions.md](docs/decisions.md).
