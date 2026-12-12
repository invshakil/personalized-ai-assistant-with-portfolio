import { isAfter, lastFullMonth, monthOf, parseMonthKey, type MonthRef } from "@/lib/briefMonth";

/**
 * The month a brief request asks for: `?month=YYYY-MM`, or the last full month
 * when it's missing. A malformed month, or one that hasn't started, is an error.
 */
export function requestedMonth(url: string, now = new Date()): MonthRef | { error: string } {
  const raw = new URL(url).searchParams.get("month");
  if (!raw) return lastFullMonth(now);
  const ref = parseMonthKey(raw);
  // Years before 2000 are typos; JavaScript would also read 0099 as 1999.
  if (!ref || ref.year < 2000) return { error: "month must look like 2026-11, from 2000 on" };
  if (isAfter(ref, monthOf(now))) return { error: "That month hasn't started yet" };
  return ref;
}
