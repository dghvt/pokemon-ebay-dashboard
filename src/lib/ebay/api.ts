import { EBAY_HOSTS, EBAY_MARKETPLACE } from "./config";
import type { EbayListing, EbayOrder, EbayTransaction } from "./map";

async function getJson<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}`, "X-EBAY-C-MARKETPLACE-ID": EBAY_MARKETPLACE, Accept: "application/json" },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const msg = body.match(/"message"\s*:\s*"([^"]+)"/)?.[1];
    throw new Error(`eBay returned ${res.status} for ${new URL(url).pathname}${msg ? `: ${msg}` : ""}`);
  }
  return (await res.json()) as T;
}

/** Who the connected eBay account is. */
export async function fetchIdentity(token: string) {
  return getJson<{ userId?: string; username?: string }>(`${EBAY_HOSTS.apiz}/commerce/identity/v1/user/`, token);
}

/** Orders changed since `since` (Fulfillment API, read-only). */
export async function fetchOrders(token: string, since: Date): Promise<EbayOrder[]> {
  const out: EbayOrder[] = [];
  const filter = `lastmodifieddate:[${since.toISOString()}..]`;
  let url: string | undefined = `${EBAY_HOSTS.api}/sell/fulfillment/v1/order?limit=200&offset=0&filter=${encodeURIComponent(filter)}`;
  for (let page = 0; url && page < 50; page++) {
    const json: { orders?: EbayOrder[]; next?: string } = await getJson(url, token);
    out.push(...(json.orders ?? []));
    url = json.next;
  }
  return out;
}

/** Shipping labels bought on eBay since `since` (Finances API). */
export async function fetchShippingLabels(token: string, since: Date): Promise<EbayTransaction[]> {
  const out: EbayTransaction[] = [];
  const params = new URLSearchParams();
  params.append("filter", `transactionDate:[${since.toISOString()}..]`);
  params.append("filter", "transactionType:{SHIPPING_LABEL}");
  params.set("limit", "1000");
  let url: string | undefined = `${EBAY_HOSTS.apiz}/sell/finances/v1/transaction?${params}`;
  for (let page = 0; url && page < 20; page++) {
    const json: { transactions?: EbayTransaction[]; next?: string } = await getJson(url, token);
    out.push(...(json.transactions ?? []));
    url = json.next;
  }
  return out;
}

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))?.[1];
const unescape = (s: string | undefined) =>
  s?.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");

/** Parses the active listings out of a GetMyeBaySelling reply. Exported for tests. */
export function parseActiveListings(xml: string): { listings: EbayListing[]; pages: number } {
  const ack = tag(xml, "Ack");
  if (ack && ack !== "Success" && ack !== "Warning") {
    throw new Error(`eBay listings request failed: ${unescape(tag(xml, "LongMessage")) ?? ack}`);
  }
  const active = tag(xml, "ActiveList") ?? "";
  const listings: EbayListing[] = [];
  for (const m of active.matchAll(/<Item>([\s\S]*?)<\/Item>/g)) {
    const it = m[1];
    const selling = tag(it, "SellingStatus") ?? "";
    const num = (v: string | undefined) => (v == null || v === "" ? null : Number(v));
    listings.push({
      itemId: tag(it, "ItemID") ?? "",
      title: unescape(tag(it, "Title")) ?? "(no title)",
      sku: unescape(tag(it, "SKU")) ?? null,
      price: num(tag(selling, "CurrentPrice") ?? tag(it, "BuyItNowPrice")),
      quantityAvailable: num(tag(it, "QuantityAvailable")),
      quantitySold: num(tag(selling, "QuantitySold")),
      watchCount: num(tag(it, "WatchCount")),
      url: unescape(tag(tag(it, "ListingDetails") ?? "", "ViewItemURL")) ?? null,
      imageUrl: unescape(tag(tag(it, "PictureDetails") ?? "", "GalleryURL")) ?? null,
      startTime: tag(tag(it, "ListingDetails") ?? "", "StartTime") ?? null,
    });
  }
  const pages = Number(tag(tag(active, "PaginationResult") ?? "", "TotalNumberOfPages") ?? "1") || 1;
  return { listings: listings.filter((l) => l.itemId), pages };
}

/** Active listings (Trading API, which covers listings made on the eBay website too). */
export async function fetchActiveListings(token: string): Promise<EbayListing[]> {
  const out: EbayListing[] = [];
  for (let page = 1, pages = 1; page <= pages && page <= 25; page++) {
    const body = `<?xml version="1.0" encoding="utf-8"?>
<GetMyeBaySellingRequest xmlns="urn:ebay:apis:eBLBaseComponents">
  <ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${page}</PageNumber></Pagination></ActiveList>
  <DetailLevel>ReturnAll</DetailLevel>
</GetMyeBaySellingRequest>`;
    const res = await fetch(EBAY_HOSTS.trading, {
      method: "POST",
      headers: {
        "X-EBAY-API-IAF-TOKEN": token,
        "X-EBAY-API-CALL-NAME": "GetMyeBaySelling",
        "X-EBAY-API-SITEID": "0",
        "X-EBAY-API-COMPATIBILITY-LEVEL": "1349",
        "Content-Type": "text/xml",
      },
      body,
      cache: "no-store",
    });
    const parsed = parseActiveListings(await res.text());
    out.push(...parsed.listings);
    pages = parsed.pages;
  }
  return out;
}
