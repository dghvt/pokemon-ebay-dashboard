// Dates are stored as plain "YYYY-MM-DD" strings, so we compare them as text.

export type PeriodKey = "this_month" | "last_month" | "this_quarter" | "this_year" | "all";
export type Granularity = "day" | "week" | "month" | "quarter" | "year" | "all";

export const PERIOD_LABELS: Record<PeriodKey, string> = {
  this_month: "This month",
  last_month: "Last month",
  this_quarter: "This quarter",
  this_year: "This year",
  all: "All time",
};

export interface DateRange {
  start: string | null; // inclusive; null = no lower limit
  end: string | null; // inclusive; null = no upper limit
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Today's date in the business's time zone (default US Eastern). */
export function todayString(timeZone = process.env.BUSINESS_TIMEZONE || "America/New_York"): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function monthRange(y: number, m: number): DateRange {
  return { start: ymd(y, m, 1), end: ymd(y, m, lastDay(y, m)) };
}
function quarterRange(y: number, q: number): DateRange {
  const m1 = (q - 1) * 3 + 1;
  return { start: ymd(y, m1, 1), end: ymd(y, m1 + 2, lastDay(y, m1 + 2)) };
}

/** The date range for a period, plus the period just before it (for "up or down" arrows). */
export function periodRanges(key: PeriodKey, today: string): { current: DateRange; previous: DateRange | null } {
  const [y, m] = today.split("-").map(Number);
  const q = Math.floor((m - 1) / 3) + 1;
  switch (key) {
    case "this_month":
      return { current: monthRange(y, m), previous: m === 1 ? monthRange(y - 1, 12) : monthRange(y, m - 1) };
    case "last_month": {
      const [py, pm] = m === 1 ? [y - 1, 12] : [y, m - 1];
      return { current: monthRange(py, pm), previous: pm === 1 ? monthRange(py - 1, 12) : monthRange(py, pm - 1) };
    }
    case "this_quarter":
      return { current: quarterRange(y, q), previous: q === 1 ? quarterRange(y - 1, 4) : quarterRange(y, q - 1) };
    case "this_year":
      return { current: { start: ymd(y, 1, 1), end: ymd(y, 12, 31) }, previous: { start: ymd(y - 1, 1, 1), end: ymd(y - 1, 12, 31) } };
    case "all":
      return { current: { start: null, end: null }, previous: null };
  }
}

export function inRange(date: string | null | undefined, r: DateRange): boolean {
  if (!date) return r.start === null && r.end === null;
  const d = date.slice(0, 10);
  return (r.start === null || d >= r.start) && (r.end === null || d <= r.end);
}

/** Which reporting bucket a date falls in, e.g. "2026-12" for month. Sortable as text. */
export function bucketOf(date: string, g: Granularity): string {
  const d = date.slice(0, 10);
  const [y, m, day] = d.split("-").map(Number);
  switch (g) {
    case "day":
      return d;
    case "week": {
      // Week starts Monday; the bucket is that Monday's date.
      const dt = new Date(Date.UTC(y, m - 1, day));
      const dow = (dt.getUTCDay() + 6) % 7;
      dt.setUTCDate(dt.getUTCDate() - dow);
      return dt.toISOString().slice(0, 10);
    }
    case "month":
      return `${y}-${pad(m)}`;
    case "quarter":
      return `${y}-Q${Math.floor((m - 1) / 3) + 1}`;
    case "year":
      return String(y);
    case "all":
      return "All time";
  }
}

export function bucketLabel(bucket: string, g: Granularity): string {
  if (g === "month") {
    const [y, m] = bucket.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  }
  if (g === "week") return `Week of ${bucket}`;
  if (g === "quarter") return bucket.replace("-", " ");
  return bucket;
}

/** The last `count` month buckets ending with the month of `today`, oldest first. */
export function lastMonths(today: string, count: number): string[] {
  const [y, m] = today.split("-").map(Number);
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const total = y * 12 + (m - 1) - i;
    out.push(`${Math.floor(total / 12)}-${pad((total % 12) + 1)}`);
  }
  return out;
}
