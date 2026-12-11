import { describe, expect, it } from "vitest";
import { businessDate, findItemForListing, labelsByOrder, orderToRows, splitByShare, type EbayOrder } from "../src/lib/ebay/map";
import { parseActiveListings } from "../src/lib/ebay/api";
import { decrypt, encrypt } from "../src/lib/ebay/crypto";

const order: EbayOrder = {
  orderId: "12-34567-89012",
  creationDate: "2026-12-10T03:30:00.000Z", // still Dec 9 in New York
  orderPaymentStatus: "PAID",
  orderFulfillmentStatus: "FULFILLED",
  cancelStatus: { cancelState: "NONE_REQUESTED" },
  totalMarketplaceFee: { value: "10.01", currency: "USD" },
  lineItems: [
    { lineItemId: "L1", legacyItemId: "111", title: "Prismatic ETB", quantity: 1, lineItemCost: { value: "60.00" }, deliveryCost: { shippingCost: { value: "5.00" } } },
    { lineItemId: "L2", legacyItemId: "222", title: "Umbreon ex", quantity: 2, lineItemCost: { value: "30.00" }, deliveryCost: { shippingCost: { value: "0" } }, refunds: [{ amount: { value: "4.50" } }] },
  ],
};

describe("eBay order import", () => {
  it("splits an order fee so the parts add up to the cent", () => {
    const parts = splitByShare(10.01, [65, 30]);
    expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(10.01, 10);
    expect(parts[0]).toBeGreaterThan(parts[1]);
    expect(splitByShare(1, [0, 0, 0]).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10);
  });

  it("turns each order line into a row with real fees, labels and refunds", () => {
    const labels = labelsByOrder([
      { transactionType: "SHIPPING_LABEL", orderId: order.orderId, bookingEntry: "DEBIT", amount: { value: "4.75" } },
      { transactionType: "SALE", orderId: order.orderId, amount: { value: "90" } },
    ]);
    const rows = orderToRows(order, labels);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ line_item_id: "L1", item_total: 60, shipping_charged: 5, order_date: "2026-12-09", cancelled: false });
    expect(rows[1]).toMatchObject({ line_item_id: "L2", quantity: 2, refund_amount: 4.5 });
    expect(rows[0].ebay_fees + rows[1].ebay_fees).toBeCloseTo(10.01, 10);
    expect(rows[0].shipping_label_cost + rows[1].shipping_label_cost).toBeCloseTo(4.75, 10);
  });

  it("marks cancelled orders and nets out refunded labels", () => {
    const rows = orderToRows({ ...order, cancelStatus: { cancelState: "CANCELED" } }, labelsByOrder([
      { transactionType: "SHIPPING_LABEL", orderId: order.orderId, bookingEntry: "DEBIT", amount: { value: "4.75" } },
      { transactionType: "SHIPPING_LABEL", orderId: order.orderId, bookingEntry: "CREDIT", amount: { value: "4.75" } },
    ]));
    expect(rows.every((r) => r.cancelled)).toBe(true);
    expect(rows.reduce((a, r) => a + r.shipping_label_cost, 0)).toBe(0);
  });

  it("uses the business time zone for dates", () => {
    expect(businessDate("2026-12-10T03:30:00.000Z", "America/New_York")).toBe("2026-12-09");
    expect(businessDate("2026-12-10T03:30:00.000Z", "UTC")).toBe("2026-12-10");
  });

  it("finds the inventory item whose eBay link names the listing", () => {
    const items = [{ id: "a", ebay_url: "https://www.ebay.com/itm/111" }, { id: "b", ebay_url: null }];
    expect(findItemForListing(items, "111")?.id).toBe("a");
    expect(findItemForListing(items, "999")).toBeUndefined();
    expect(findItemForListing(items, null)).toBeUndefined();
  });
});

describe("eBay listings", () => {
  it("reads active listings from eBay's XML reply", () => {
    const xml = `<?xml version="1.0"?><GetMyeBaySellingResponse><Ack>Success</Ack><ActiveList><ItemArray>
      <Item><ItemID>111</ItemID><Title>Prismatic &amp; Co ETB</Title><SKU>ETB-1</SKU><Quantity>3</Quantity><QuantityAvailable>2</QuantityAvailable>
        <SellingStatus><CurrentPrice currencyID="USD">64.99</CurrentPrice><QuantitySold>1</QuantitySold></SellingStatus>
        <WatchCount>4</WatchCount><ListingDetails><StartTime>2026-12-01T10:00:00.000Z</StartTime><ViewItemURL>https://www.ebay.com/itm/111</ViewItemURL></ListingDetails>
        <PictureDetails><GalleryURL>https://i.ebayimg.com/x.jpg</GalleryURL></PictureDetails></Item>
    </ItemArray><PaginationResult><TotalNumberOfPages>2</TotalNumberOfPages></PaginationResult></ActiveList></GetMyeBaySellingResponse>`;
    const { listings, pages } = parseActiveListings(xml);
    expect(pages).toBe(2);
    expect(listings).toEqual([{
      itemId: "111", title: "Prismatic & Co ETB", sku: "ETB-1", price: 64.99, quantityAvailable: 2, quantitySold: 1, watchCount: 4,
      url: "https://www.ebay.com/itm/111", imageUrl: "https://i.ebayimg.com/x.jpg", startTime: "2026-12-01T10:00:00.000Z",
    }]);
  });

  it("reports eBay errors instead of showing an empty list", () => {
    expect(() => parseActiveListings("<R><Ack>Failure</Ack><Errors><LongMessage>Token expired</LongMessage></Errors></R>")).toThrow(/Token expired/);
  });
});

describe("token encryption", () => {
  const key = Buffer.alloc(32, 7).toString("base64");
  it("locks and unlocks a token", () => {
    const sealed = encrypt("v^1.1#secret-token", key);
    expect(sealed).not.toContain("secret");
    expect(decrypt(sealed, key)).toBe("v^1.1#secret-token");
  });
  it("refuses a tampered token or the wrong key", () => {
    const sealed = encrypt("abc", key);
    const parts = sealed.split(".");
    parts[3] = Buffer.from("xyz").toString("base64");
    expect(() => decrypt(parts.join("."), key)).toThrow();
    expect(() => decrypt(sealed, Buffer.alloc(32, 8).toString("base64"))).toThrow();
  });
});
