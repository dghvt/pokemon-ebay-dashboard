# Roadmap

## Phase 1: Inventory and money (done, 2026-12-09)
- [x] Private sign-in (owner only)
- [x] Inventory with real cost per unit
- [x] Sales with eBay fee estimate, refunds and returns
- [x] Expenses
- [x] Dashboard and finance reports
- [x] Profit calculator
- [x] Learning center (8 lessons)
- [x] Works on phones

## Next up: put it online
- [ ] Host on Vercel (free) so it opens on your phone anywhere
- [ ] Set `ALLOWED_EMAILS` to the owner's email, then turn off new sign-ups in Supabase
- [ ] Optional: two-step sign-in (2FA)

## Phase 2: eBay connection (built 2026-12-11, waiting on eBay keys)
- [x] Connect eBay with eBay's official sign-in (read-only; password never seen or stored)
- [x] Import orders with eBay's real fees, shipping labels and refunds
- [x] Match each order to an inventory item (automatic when the item has its eBay link)
- [x] Active listings with price, quantity and watchers
- [x] eBay's required account-deletion notice endpoint
- [ ] Daily automatic sync (today: tap Sync now)
- [ ] Listing views and clicks (eBay Analytics API)
- [ ] Payouts from eBay to your bank (Finances API)

## Phase 3: Product research
- [ ] Watchlist and compare products
- [ ] Card and set details from free sources (TCGdex, TCGCSV)
- [ ] Price history, always labeled with source and date
- Paid price data (~$10/month) only with your approval

## Phase 4: AI assistant
- [ ] Ask questions about your own business data
- Needs: an Anthropic API account (paused for now)

## Phase 5: Market research
- [ ] Trends across sets and product types

## Unfinished or known limits
- eBay, Research and AI pages are placeholders.
- Market value is typed in by hand for now.
- Tax reports are not built yet (planned after Phase 2).
- Not hosted yet; it runs only where it's installed.
