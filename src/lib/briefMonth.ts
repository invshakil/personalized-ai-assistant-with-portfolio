// Calendar-month helpers for the Monthly brief. Pure, so the page, the API
// route and the tests share one idea of "a month". Months are 1–12.

export interface MonthRef {
  year: number;
  month: number;
}

const KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** "2026-11" → { year: 2026, month: 11 }; anything else → null. */
export function parseMonthKey(key: string): MonthRef | null {
  const m = KEY.exec(key);
  return m ? { year: Number(m[1]), month: Number(m[2]) } : null;
}

export function monthKey(r: MonthRef): string {
  return `${r.year}-${String(r.month).padStart(2, "0")}`;
}

/** The month `n` months later (negative for earlier). */
export function shiftMonth(r: MonthRef, n: number): MonthRef {
  const d = new Date(r.year, r.month - 1 + n, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

export function monthOf(d: Date): MonthRef {
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

export function sameMonth(a: MonthRef, b: MonthRef): boolean {
  return a.year === b.year && a.month === b.month;
}

/** True when `a` is later than `b`. */
export function isAfter(a: MonthRef, b: MonthRef): boolean {
  return a.year * 12 + a.month > b.year * 12 + b.month;
}

/** "November 2026". */
export function monthLabel(r: MonthRef): string {
  return new Date(r.year, r.month - 1, 1).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
  });
}

/** "Nov". */
export function shortMonthLabel(r: MonthRef): string {
  return new Date(r.year, r.month - 1, 1).toLocaleDateString("en-GB", { month: "short" });
}

/** The brief opens on the last finished month: it's about a month that's over. */
export function lastFullMonth(now: Date): MonthRef {
  return shiftMonth(monthOf(now), -1);
}

/** Month picker options, newest first: this month ("so far"), then `count` - 1 before it. */
export function monthOptions(now: Date, count = 24): { value: string; label: string }[] {
  const current = monthOf(now);
  return Array.from({ length: count }, (_, i) => {
    const r = shiftMonth(current, -i);
    return { value: monthKey(r), label: i === 0 ? `${monthLabel(r)} (so far)` : monthLabel(r) };
  });
}

/** First and last moment of a month, in server-local time. */
export function monthBounds(r: MonthRef): { start: Date; end: Date } {
  return {
    start: new Date(r.year, r.month - 1, 1),
    end: new Date(r.year, r.month, 0, 23, 59, 59, 999),
  };
}
