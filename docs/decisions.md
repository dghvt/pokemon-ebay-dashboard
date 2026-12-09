# Decisions

| Date | Decision | Why |
|---|---|---|
| 2026-12-08 | Lean start on free tiers; ask before anything paid | Owner's choice |
| 2026-12-09 | Name: "Pokémon eBay Dashboard" | Owner's choice |
| 2026-12-09 | Email + password sign-in, limited by `ALLOWED_EMAILS` | Only one person uses it; simplest safe option. 12+ character passwords. |
| 2026-12-09 | `cacheComponents` turned off in Next.js | Every page is private and must show fresh numbers; caching adds complexity with no benefit here. |
| 2026-12-09 | Fee estimate for US trading cards: 13.25% up to $7,500, 2.35% above, plus $0.30 (≤$10) or $0.40 per order | eBay's published rates, checked 2026-12-08. Typed-in real fees always win. |
| 2026-12-09 | AI assistant deferred | No Anthropic account yet |
