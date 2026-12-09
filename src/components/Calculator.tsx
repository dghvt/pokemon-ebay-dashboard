"use client";
import { useState } from "react";
import { estimateEbayFee, EBAY_FEES } from "@/lib/fees";

const money = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

function Field({ id, label, value, set, help }: { id: string; label: string; value: number; set: (n: number) => void; help?: string }) {
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <input id={id} type="number" min={0} step="0.01" inputMode="decimal" value={Number.isFinite(value) ? value : 0}
        onChange={(e) => set(Number(e.target.value))} className="field" />
      {help && <p className="mt-1 text-xs text-slate-500">{help}</p>}
    </div>
  );
}

/** "Should I buy this?" — profit per unit if it sells at the price you expect. */
export function Calculator() {
  const [buy, setBuy] = useState(49.99);
  const [buyExtras, setBuyExtras] = useState(5);
  const [sell, setSell] = useState(75);
  const [shipCharged, setShipCharged] = useState(0);
  const [label, setLabel] = useState(8);
  const [pack, setPack] = useState(1);

  const cost = buy + buyExtras;
  const fee = estimateEbayFee(sell, shipCharged);
  const profit = sell + shipCharged - fee - label - pack - cost;
  const margin = sell + shipCharged > 0 ? profit / (sell + shipCharged) : 0;
  const roi = cost > 0 ? profit / cost : 0;
  // Break-even: lowest sale price where profit is zero (search in cents).
  let breakeven = 0;
  for (let p = 0; p <= 100000; p += 1) {
    const price = p / 100;
    if (price + shipCharged - estimateEbayFee(price, shipCharged) - label - pack - cost >= 0) { breakeven = price; break; }
  }
  const verdict = profit <= 0 ? ["Loses money at this price", "bg-rose-50 text-rose-800"] : roi < 0.15 ? ["Thin profit: risky if prices drop", "bg-amber-50 text-amber-800"] : ["Looks profitable at this price", "bg-emerald-50 text-emerald-800"];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card grid gap-4 p-5 sm:grid-cols-2">
        <Field id="buy" label="Price you'd pay, per unit ($)" value={buy} set={setBuy} />
        <Field id="buyExtras" label="Your shipping + tax, per unit ($)" value={buyExtras} set={setBuyExtras} />
        <Field id="sell" label="Price you expect to sell at ($)" value={sell} set={setSell} help="Check recent SOLD listings, not asking prices." />
        <Field id="shipCharged" label="Shipping you'll charge the buyer ($)" value={shipCharged} set={setShipCharged} help="0 if you offer free shipping." />
        <Field id="label" label="Your shipping label cost ($)" value={label} set={setLabel} />
        <Field id="pack" label="Packaging cost ($)" value={pack} set={setPack} />
      </div>
      <div className="card p-5">
        <p className={`mb-4 rounded-lg px-3 py-2 text-sm font-medium ${verdict[1]}`}>{verdict[0]}</p>
        <dl className="grid grid-cols-2 gap-y-3 text-sm">
          <dt className="text-slate-500">Your real cost</dt><dd className="text-right tabular-nums">{money(cost)}</dd>
          <dt className="text-slate-500">Buyer pays</dt><dd className="text-right tabular-nums">{money(sell + shipCharged)}</dd>
          <dt className="text-slate-500">eBay fees (estimate)</dt><dd className="text-right tabular-nums">− {money(fee)}</dd>
          <dt className="text-slate-500">Shipping + packaging</dt><dd className="text-right tabular-nums">− {money(label + pack)}</dd>
          <dt className="border-t border-slate-100 pt-3 font-semibold">Profit per unit</dt>
          <dd className={`border-t border-slate-100 pt-3 text-right text-lg font-semibold tabular-nums ${profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{money(profit)}</dd>
          <dt className="text-slate-500">Margin</dt><dd className="text-right tabular-nums">{(margin * 100).toFixed(1)}%</dd>
          <dt className="text-slate-500">Return on your money</dt><dd className="text-right tabular-nums">{(roi * 100).toFixed(1)}%</dd>
          <dt className="text-slate-500">Break-even sale price</dt><dd className="text-right tabular-nums">{money(breakeven)}</dd>
        </dl>
        <p className="mt-4 text-xs text-slate-500">
          eBay fee estimate: {(EBAY_FEES.finalValueRate * 100).toFixed(2)}% of the total the buyer pays plus ${EBAY_FEES.perOrderFeeLarge.toFixed(2)} per order
          (${EBAY_FEES.perOrderFeeSmall.toFixed(2)} for orders of $10 or less). US trading card rates checked {EBAY_FEES.checkedOn}.{" "}
          <a href={EBAY_FEES.sourceUrl} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">Source</a>.
          eBay also charges the percentage on sales tax, so real fees are slightly higher in most states.
        </p>
      </div>
    </div>
  );
}
