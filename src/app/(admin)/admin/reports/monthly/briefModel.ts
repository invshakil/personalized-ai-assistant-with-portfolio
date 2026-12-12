// What the Monthly brief says, worked out from the brief data. Pure, so the
// sentences and comparisons are unit-tested; the components only lay it out.
import type { MonthlyBrief } from "@/types";
import type { Tone } from "@/components/admin/dashboard/tone";
import { parseMonthKey, shortMonthLabel } from "@/lib/briefMonth";
import { fmt } from "../../finance/format";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const signTone = (n: number): Tone => (n >= 0 ? "positive" : "negative");

/** "October 2026" → "October"; the year only matters a year back. */
const monthName = (label: string) => label.split(" ")[0];

/** "৳1,200 more than October": in words, so a sign is never misread. */
export function versus(current: number, before: number, label: string): string {
  const d = Math.round(current) - Math.round(before);
  if (d === 0) return `same as ${label}`;
  return `${fmt(Math.abs(d))} ${d > 0 ? "more" : "less"} than ${label}`;
}

/** "made ৳5,000" or "lost ৳5,000". */
const madeOrLost = (n: number) => (n >= 0 ? `made ${fmt(n)}` : `lost ${fmt(-n)}`);

interface Trio {
  current: number;
  previous: number;
  lastYear: number;
}

export interface BriefTile {
  key: "business" | "property" | "savings";
  label: string;
  value: string;
  tone: Tone;
  hint: string;
  href: string;
}

/** The three results of the month, each against last month and last year. */
export function briefTiles(b: MonthlyBrief): BriefTile[] {
  const prev = monthName(b.previousLabel);
  const make = (key: BriefTile["key"], label: string, t: Trio, href: string): BriefTile => ({
    key,
    label,
    value: fmt(t.current),
    tone: signTone(t.current),
    hint: `${versus(t.current, t.previous, prev)} · ${versus(t.current, t.lastYear, b.lastYearLabel)}`,
    href,
  });
  const trio = <T>(c: { current: T; previous: T; lastYear: T }, pick: (x: T) => number): Trio => ({
    current: pick(c.current),
    previous: pick(c.previous),
    lastYear: pick(c.lastYear),
  });
  return [
    make(
      "business",
      "Business net",
      trio(b.business, (x) => x.net),
      "/admin/reports/financial"
    ),
    make(
      "property",
      "Property net",
      trio(b.property, (x) => x.net),
      "/admin/reports/property"
    ),
    make(
      "savings",
      "Personal savings",
      trio(b.money, (x) => x.savings),
      "/admin/money"
    ),
  ];
}

/** The month in three or four plain sentences, most personal first. */
export function briefHeadlines(b: MonthlyBrief): string[] {
  const prev = monthName(b.previousLabel);
  const out: string[] = [];

  const m = b.money.current;
  if (m.income > 0 && m.savings >= 0) {
    out.push(
      `You kept ${fmt(m.savings)} of the ${fmt(m.income)} you earned (${Math.round(m.savingsRate * 100)}%), ${versus(m.savings, b.money.previous.savings, prev)}.`
    );
  } else if (m.income > 0) {
    out.push(`You spent ${fmt(-m.savings)} more than the ${fmt(m.income)} you earned.`);
  } else if (m.expense > 0) {
    out.push(`You spent ${fmt(m.expense)}, with no personal income recorded.`);
  } else {
    out.push("No personal income or spending was recorded.");
  }

  const biz = b.business.current;
  const bizText = biz.income || biz.costs ? `the business ${madeOrLost(biz.net)}` : null;
  const prop = b.property.current;
  const propText = prop.collected || prop.expenses ? `the flats ${madeOrLost(prop.net)}` : null;
  const ventures = [bizText, propText].filter(Boolean).join(" and ");
  if (ventures) out.push(`${ventures[0].toUpperCase()}${ventures.slice(1)}.`);

  const [rise] = categoryChanges(b, Infinity)
    .filter((c) => c.diff !== 0)
    .sort((a, c) => Math.abs(c.diff) - Math.abs(a.diff));
  if (rise) {
    out.push(
      `The biggest change in spending was ${rise.name}: ${fmt(rise.total)}, ${versus(rise.total, rise.previous, prev)}.`
    );
  }

  if (b.property.owedAtEnd > 0) {
    out.push(
      `${plural(b.property.tenantsOwing, "tenant")} still owe ${fmt(b.property.owedAtEnd)} on ${monthName(b.monthLabel)}'s rent.`
    );
  }
  return out;
}

export interface CategoryChange {
  categoryId: string;
  name: string;
  total: number;
  previous: number;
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
      return {
        ...c,
        diff,
        tone: diff > 0 ? "negative" : diff < 0 ? "positive" : "neutral",
      };
    });
}

/** Share of the month's rent bill that was settled, or null with nothing billed. */
export function collectionRate(b: MonthlyBrief): number | null {
  return b.property.expected > 0
    ? (b.property.current.collected / b.property.expected) * 100
    : null;
}

/** The six-month trend with short month names for the chart axis. */
export function trendRows(b: MonthlyBrief): (MonthlyBrief["trend"][number] & { label: string })[] {
  return b.trend.map((t) => {
    const ref = parseMonthKey(t.period);
    return { ...t, label: ref ? shortMonthLabel(ref) : t.period };
  });
}
