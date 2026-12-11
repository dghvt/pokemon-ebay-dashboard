# Changelog

## 2026-12-11: Phase 2 (eBay connection)
- Connect eBay through eBay's official OAuth sign-in. Read-only access; tokens are encrypted (AES-256-GCM) before they're stored.
- Sync imports orders (Fulfillment API) with eBay's real marketplace fees, shipping labels bought on eBay (Finances API) and refunds.
- Each order line is matched to an inventory item and becomes a sale labeled "From eBay". Items whose eBay link names the listing are matched automatically.
- Active listings (Trading API GetMyeBaySelling) with price, quantity available, sold and watchers.
- eBay marketplace account-deletion endpoint (challenge check and signed notices).
- Hosting fix: the site shows which settings are missing instead of a blank error.

## 2026-12-09: Phase 1
- Sign-in limited to the owner's email; every database row is locked to its owner.
- Inventory: products, purchases, status, cost per unit including shipping and tax, market value with source and date.
- Sales: record sales, auto-estimate eBay fees (13.25% + $0.30/$0.40 per order, checked 2026-12-08), block selling more than you own, mark items Sold automatically, handle returns and refunds.
- Expenses page.
- Dashboard: 8 key numbers with change vs the previous period, 12-month chart, best and worst products.
- Finance: reports by day/week/month/quarter/year, profit by product, sealed vs singles, glossary.
- Profit calculator and learning center.
- Phone layout; tested at phone width with no sideways scrolling.
- Tests: 17 math tests and a 25-step browser test.
