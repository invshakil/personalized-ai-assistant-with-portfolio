// What the Monthly brief says, worked out from the brief data. Pure, so the
// sentences and comparisons are unit-tested; the components only lay it out.
import type { BriefCategory, MonthlyBrief } from "@/types";
import type { Tone } from "@/components/admin/dashboard/tone";
import { parseMonthKey, shortMonthLabel } from "@/lib/briefMonth";

/** ৳12,34,567, as the Financial Tracker writes amounts. */
const fmt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** Zero is neither good nor bad: an empty month shouldn't show green. */
const valueTone = (n: number): Tone => (n > 0 ? "positive" : n < 0 ? "negative" : "neutral");

/** "October 2026" → "October"; the year only matters a year back. */
export const monthName = (label: string) => label.split(" ")[0];

/**
 * "৳1,200 more than October": in words, so a sign is never misread. A month
 * with nothing recorded says so, instead of reading as growth from zero.
 */
export function versus(current: number, before: number | null, label: string): string {
  if (before == null) return `no records for ${label}`;
  const d = Math.round(current) - Math.round(before);
  if (d === 0) return `same as ${label}`;
  return `${fmt(Math.abs(d))} ${d > 0 ? "more" : "less"} than ${label}`;
}

/** "made ৳5,000" or "lost ৳5,000". */
const madeOrLost = (n: number) => (n >= 0 ? `made ${fmt(n)}` : `lost ${fmt(-n)}`);

export interface BriefTile {
  key: "business" | "property" | "savings";
  label: string;
  value: string;
  tone: Tone;
  hint: string;
}

/** The three results of the month, each against last month and last year. */
export function briefTiles(b: MonthlyBrief): BriefTile[] {
  const prev = monthName(b.previousLabel);
  const make = <T>(
    key: BriefTile["key"],
    label: string,
    c: { current: T; previous: T | null; lastYear: T | null },
    pick: (x: T) => number
  ): BriefTile => {
    const now = pick(c.current);
    const before = c.previous && pick(c.previous);
    const yearAgo = c.lastYear && pick(c.lastYear);
    return {
      key,
      label,
      value: fmt(now),
      tone: valueTone(now),
      hint: `${versus(now, before, prev)} · ${versus(now, yearAgo, b.lastYearLabel)}`,
    };
  };
  return [
    make("business", "Business net", b.business, (x) => x.net),
    make("property", "Property net", b.property, (x) => x.net),
    make("savings", "Personal savings", b.money, (x) => x.savings),
  ];
}

/** The month in three or four plain sentences, most personal first. */
export function briefHeadlines(b: MonthlyBrief): string[] {
  const prev = monthName(b.previousLabel);
  const out: string[] = [];

  const m = b.money.current;
  const before = b.money.previous?.savings ?? null;
  if (m.income > 0 && m.savings >= 0) {
    const pct = Math.round(m.savingsRate * 100);
    const vs = before == null ? "" : `, ${versus(m.savings, before, prev)}`;
    out.push(`You kept ${fmt(m.savings)} of the ${fmt(m.income)} you earned (${pct}%)${vs}.`);
  } else if (m.income > 0) {
    out.push(`You spent ${fmt(-m.savings)} more than the ${fmt(m.income)} you earned.`);
  } else if (m.expense > 0) {
    out.push(`You spent ${fmt(m.expense)}, with no personal income recorded.`);
  } else {
    out.push("No personal income or spending was recorded.");
  }

  const biz = b.business.current;
  const bizText = biz.income || biz.costs ? `the business ${madeOrLost(biz.net)}` : null;
  const p = b.property.current;
  const propText = p.collected || p.advance || p.expenses ? `the flats ${madeOrLost(p.net)}` : null;
  const ventures = [bizText, propText].filter(Boolean).join(" and ");
  if (ventures) out.push(`${ventures[0].toUpperCase()}${ventures.slice(1)}.`);

  const c = b.money.biggestChange;
  if (c) {
    out.push(
      `The biggest change in spending was ${c.name}: ${fmt(c.total)}, ${versus(c.total, c.previous, prev)}.`
    );
  }

  // What was left on bills up to the month. For a past month a later payment
  // may have cleared it since, so only the current month says "owe".
  if (b.property.owed > 0) {
    const n = b.property.tenantsOwing;
    const verb = !b.isCurrentMonth ? "had" : n === 1 ? "owes" : "owe";
    const what = b.isCurrentMonth ? "" : " unpaid";
    out.push(
      `${plural(n, "tenant")} ${verb} ${fmt(b.property.owed)}${what} on rent billed up to ${monthName(b.monthLabel)}.`
    );
  }
  return out;
}

export interface CategoryChange extends BriefCategory {
  diff: number;
  /** Spending more reads as bad, less as good. */
  tone: Tone;
}

/** The biggest spending categories of the month, each against the month before. */
export function categoryChanges(b: MonthlyBrief, limit = 5): CategoryChange[] {
  return b.money.categories
    .filter((c) => c.total > 0 || c.previous > 0)
    .slice(0, limit)
    .map((c) => {
      const diff = Math.round(c.total) - Math.round(c.previous);
      return { ...c, diff, tone: diff > 0 ? "negative" : diff < 0 ? "positive" : "neutral" };
    });
}

/** Share of the month's rent bill settled (cash plus advances), or null with nothing billed. */
export function collectionRate(b: MonthlyBrief): number | null {
  const p = b.property;
  return p.expected > 0 ? ((p.current.collected + p.current.advance) / p.expected) * 100 : null;
}

/** The six-month trend with short month names for the chart axis. */
export function trendRows(b: MonthlyBrief): (MonthlyBrief["trend"][number] & { label: string })[] {
  return b.trend.map((t) => {
    const ref = parseMonthKey(t.period);
    return { ...t, label: ref ? shortMonthLabel(ref) : t.period };
  });
}

/** A one-line text version of the trend chart, for screen readers. */
export function trendSummary(b: MonthlyBrief): string {
  return b.trend
    .map((t) => {
      const ref = parseMonthKey(t.period);
      const name = ref ? shortMonthLabel(ref) : t.period;
      return `${name}: business ${fmt(t.business)}, property ${fmt(t.property)}, savings ${fmt(t.savings)}`;
    })
    .join("; ");
}
