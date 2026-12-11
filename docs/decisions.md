# Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-08 | Lean start on free tiers; ask before anything paid | Owner's choice |
| 2026-12-09 | Name: "Pokémon eBay Dashboard" | Owner's choice |
| 2026-12-09 | Email + password sign-in, limited by `ALLOWED_EMAILS` | Only one person uses it; simplest safe option. 12+ character passwords. |
| 2026-12-09 | `cacheComponents` turned off in Next.js | Every page is private and must show fresh numbers; caching adds complexity with no benefit here. |
| 2026-12-09 | Fee estimate for US trading cards: 13.25% up to $7,500, 2.35% above, plus $0.30 (≤$10) or $0.40 per order | eBay's published rates, checked 2026-12-08. Typed-in real fees always win. |
| 2026-12-09 | AI assistant deferred | No Anthropic account yet |
| 2026-12-11 | eBay orders land in a "to match" list instead of becoming sales directly | Profit needs the item's cost, and manual sales must not be double counted. |
| 2026-12-11 | Listings come from the Trading API (GetMyeBaySelling) | The newer Inventory API only shows listings created through the API, not ones made on ebay.com. |
| 2026-12-11 | Sync on demand (Sync now) for now | A daily automatic sync needs a background job; added later if wanted. |
