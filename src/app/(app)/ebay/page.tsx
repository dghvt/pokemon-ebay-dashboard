import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { DataLabel } from "@/components/DataLabel";
import { MatchForm, SyncButton } from "@/components/EbayControls";
import { requireUser } from "@/lib/auth";
import { headers } from "next/headers";
import { DELETION_PATH, deletionVerificationToken, missingEbaySettings } from "@/lib/ebay/config";
import { money, shortDate } from "@/lib/format";
import { disconnectEbay, setLineIgnored } from "./actions";

export const metadata = { title: "eBay" };

const ERRORS: Record<string, string> = {
  setup: "eBay isn't set up on the server yet. The eBay keys still need to be added in Vercel.",
  declined: "You didn't approve access on eBay, so nothing was connected.",
  state: "That sign-in link expired or didn't match. Please tap Connect eBay again.",
};

export default async function EbayPage(props: PageProps<"/ebay">) {
  const sp = await props.searchParams;
  const { supabase } = await requireUser();
  const missing = missingEbaySettings();
  const host = (await headers()).get("host") ?? "";
  const origin = `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
  const verifyToken = deletionVerificationToken();
  const [{ data: conn, error: connError }, { data: lines }, { data: listings }, { data: items }, { data: products }] = await Promise.all([
    supabase.from("ebay_connections").select("ebay_username, last_synced_at, last_sync_error, connected_at").maybeSingle(),
    supabase.from("ebay_order_lines").select("*").order("order_date", { ascending: false }).limit(300),
    supabase.from("ebay_listings").select("*").order("start_time", { ascending: false }),
    supabase.from("inventory_items").select("id, product_id, quantity, status, purchase_date, unit_price"),
    supabase.from("products").select("id, name"),
  ]);
  if (connError) {
    return (
      <>
        <PageHeader title="eBay" />
        <div className="card max-w-2xl p-5 text-sm text-slate-700">
          The database needs a one-time update before eBay can connect (the &quot;0002_ebay&quot; update). Once it&apos;s run, this page will be ready.
        </div>
      </>
    );
  }
  const error = typeof sp.error === "string" ? (ERRORS[sp.error] ?? sp.error) : null;

  const nameOf = new Map((products ?? []).map((p) => [p.id, p.name as string]));
  const itemOptions = (items ?? [])
    .filter((i) => i.status !== "sold" && i.status !== "researching" && i.status !== "planned")
    .map((i) => ({ id: i.id as string, label: `${nameOf.get(i.product_id) ?? "Item"} · ${money(Number(i.unit_price))} each${i.purchase_date ? ` · bought ${shortDate(i.purchase_date)}` : ""}` }));

  const toMatch = (lines ?? []).filter((l) => l.state === "unmatched");
  const done = (lines ?? []).filter((l) => l.state !== "unmatched").slice(0, 50);

  return (
    <>
      <PageHeader
        title="eBay"
        intro="Your eBay orders and listings, imported through eBay's official API. Read-only: this site can't change anything on eBay, and it never sees your eBay password."
        actions={conn ? <SyncButton /> : undefined}
      />

      {error && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
      {sp.connected && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">eBay connected. Tap <b>Sync now</b> to import your orders.</div>}

      {!conn && (
        <details className="card mb-6 max-w-2xl p-5 text-sm" open={missing.length > 0}>
          <summary className="cursor-pointer font-semibold">Setup details for the eBay developer site</summary>
          <p className="mt-3 text-slate-600">Copy these into developer.ebay.com when it asks. They're unique to your site.</p>
          <dl className="mt-3 space-y-3">
            <div><dt className="label">Your auth accepted URL</dt><dd><code className="break-all">{origin}/api/ebay/callback</code></dd></div>
            <div><dt className="label">Your auth declined URL</dt><dd><code className="break-all">{origin}/ebay?error=declined</code></dd></div>
            <div><dt className="label">Account deletion endpoint</dt><dd><code className="break-all">{origin}{DELETION_PATH}</code></dd></div>
            <div>
              <dt className="label">Verification token</dt>
              <dd>{verifyToken ? <code className="break-all">{verifyToken}</code> : <span className="text-slate-500">Appears here after EBAY_CLIENT_SECRET is added in Vercel.</span>}</dd>
            </div>
          </dl>
        </details>
      )}

      {!conn ? (
        <div className="card max-w-2xl space-y-4 p-5">
          <h2 className="font-semibold">Connect your eBay account</h2>
          <p className="text-sm text-slate-600">
            You'll sign in on eBay's own page and approve read-only access to your orders, fees and listings. You can disconnect any time,
            here or in your eBay account settings.
          </p>
          {missing.length ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              Almost ready: these settings still need to be added in Vercel: {missing.map((m) => <code key={m} className="mx-1">{m}</code>)}
            </p>
          ) : (
            <a href="/api/ebay/connect" className="btn inline-flex">Connect eBay</a>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="card flex flex-col gap-3 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p>
                Connected{conn.ebay_username ? <> as <b>{conn.ebay_username}</b></> : null}. Last sync:{" "}
                {conn.last_synced_at ? new Date(conn.last_synced_at).toLocaleString("en-US", { timeZone: process.env.BUSINESS_TIMEZONE || "America/New_York" }) : "never"}
              </p>
              {conn.last_sync_error && <p className="mt-1 text-rose-700">{conn.last_sync_error}</p>}
            </div>
            <form action={disconnectEbay}><button className="btn-danger">Disconnect</button></form>
          </div>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-semibold">Orders to match ({toMatch.length})</h2>
              <DataLabel kind="ebay" />
            </div>
            <p className="mb-3 text-sm text-slate-600">
              Tell the site which inventory item each order was, so it can work out your real profit. Tip: paste the eBay listing link into an
              inventory item and future orders for it are matched automatically.
            </p>
            {toMatch.length === 0 ? (
              <p className="text-sm text-slate-500">Nothing waiting. 🎉</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {toMatch.map((l) => (
                  <li key={l.id} className="space-y-2 py-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="min-w-0 font-medium">{l.title}</p>
                      <p className="text-sm tabular-nums">{money(Number(l.item_total) + Number(l.shipping_charged))}</p>
                    </div>
                    <p className="text-xs text-slate-500">
                      {shortDate(l.order_date)} · qty {l.quantity} · eBay fees {money(Number(l.ebay_fees))}
                      {Number(l.shipping_label_cost) > 0 && <> · label {money(Number(l.shipping_label_cost))}</>}
                      {Number(l.refund_amount) > 0 && <> · refunded {money(Number(l.refund_amount))}</>} · order {l.order_id}
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      {itemOptions.length ? <MatchForm lineId={l.id} options={itemOptions} /> : (
                        <p className="text-sm text-slate-500">No unsold inventory yet. <Link className="text-indigo-700 underline" href="/inventory/new">Add the item</Link> first.</p>
                      )}
                      <form action={setLineIgnored}>
                        <input type="hidden" name="line_id" value={l.id} />
                        <input type="hidden" name="ignore" value="1" />
                        <button className="text-xs text-slate-500 underline">Not a business sale, skip it</button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="font-semibold">Active listings ({listings?.length ?? 0})</h2>
              <DataLabel kind="ebay" />
            </div>
            {!listings?.length ? (
              <p className="text-sm text-slate-500">No active listings found at the last sync.</p>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Listing</th><th className="text-right">Price</th><th className="text-right">Available</th><th className="text-right">Sold</th><th className="text-right">Watchers</th></tr></thead>
                  <tbody>
                    {listings.map((l) => (
                      <tr key={l.item_id}>
                        <td className="max-w-[18rem] truncate">{l.listing_url ? <a href={l.listing_url} target="_blank" rel="noreferrer" className="text-indigo-700 hover:underline">{l.title}</a> : l.title}</td>
                        <td className="text-right tabular-nums">{money(l.price == null ? null : Number(l.price))}</td>
                        <td className="text-right tabular-nums">{l.quantity_available ?? "—"}</td>
                        <td className="text-right tabular-nums">{l.quantity_sold ?? "—"}</td>
                        <td className="text-right tabular-nums">{l.watch_count ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {done.length > 0 && (
            <section className="card p-4">
              <h2 className="mb-3 font-semibold">Recently handled orders</h2>
              <ul className="divide-y divide-slate-100 text-sm">
                {done.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="min-w-0 flex-1 truncate">{l.title}</span>
                    <span className="text-xs text-slate-500">{shortDate(l.order_date)}</span>
                    <span className="text-xs">{l.state === "matched" ? "✓ matched" : l.state === "cancelled" ? "cancelled" : "skipped"}</span>
                    {l.state === "ignored" && (
                      <form action={setLineIgnored}>
                        <input type="hidden" name="line_id" value={l.id} />
                        <input type="hidden" name="ignore" value="0" />
                        <button className="text-xs text-indigo-700 underline">undo</button>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </>
  );
}
