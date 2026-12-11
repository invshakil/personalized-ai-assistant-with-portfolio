// What the Overview shows, worked out from the overview and AI usage data. Pure,
// so the rules are unit-tested; the components only lay it out.
import type { AdminOverview } from "@/types";
import type { UsageSummary } from "@/services/ai/types";
import type { Tone } from "@/components/admin/dashboard/tone";
import { fmt } from "./finance/format";

export type TileIcon =
  | "business"
  | "subscriptions"
  | "property"
  | "rent"
  | "cash"
  | "card"
  | "savings"
  | "spend";

export interface OverviewTile {
  key: TileIcon;
  label: string;
  value: string;
  hint: string;
  tone: Tone;
  colorValue: boolean;
  href: string;
}

export interface AttentionItem {
  key: string;
  tone: Tone;
  text: string;
  href: string;
  linkLabel: string;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const net = (n: number): Tone => (n >= 0 ? "positive" : "negative");

/** The eight headline numbers, grouped by area, each linking to its detail. */
export function overviewTiles(d: AdminOverview): OverviewTile[] {
  const { finance: f, property: p, money: m } = d;
  return [
    {
      key: "business",
      label: "Business net",
      value: fmt(f.month.net),
      hint: d.monthLabel,
      tone: net(f.month.net),
      colorValue: true,
      href: "/admin/reports/financial",
    },
    {
      key: "subscriptions",
      label: "Subscriptions",
      value: `${fmt(f.subscriptionRunRate)}/mo`,
      hint: `${plural(f.subscriptionCount, "active subscription")}`,
      tone: "warning",
      colorValue: false,
      href: "/admin/finance/subscriptions",
    },
    {
      key: "property",
      label: "Property net",
      value: fmt(p.net),
      hint: d.monthLabel,
      tone: net(p.net),
      colorValue: true,
      href: "/admin/property/dashboard",
    },
    {
      key: "rent",
      label: "Rent due",
      value: fmt(p.totalDue),
      hint:
        p.overdueCount > 0 ? `${plural(p.overdueCount, "tenant")} overdue` : `for ${d.monthLabel}`,
      tone: p.overdueCount > 0 ? "negative" : p.totalDue > 0 ? "warning" : "positive",
      colorValue: p.overdueCount > 0,
      href: "/admin/property/dashboard",
    },
    {
      key: "cash",
      label: "Cash position",
      value: fmt(m.cashPosition),
      hint: "across your accounts",
      tone: "info",
      colorValue: false,
      href: "/admin/money/accounts",
    },
    {
      key: "card",
      label: "Credit-card debt",
      value: fmt(m.cardDebt),
      hint: m.cardDebt > 0 ? "to pay off" : "nothing owed",
      tone: m.cardDebt > 0 ? "negative" : "positive",
      colorValue: m.cardDebt > 0,
      href: "/admin/money/accounts",
    },
    {
      key: "savings",
      label: "Personal savings",
      value: fmt(m.savings),
      hint: m.income > 0 ? `${Math.round(m.savingsRate * 100)}% of income` : d.monthLabel,
      tone: net(m.savings),
      colorValue: true,
      href: "/admin/money",
    },
    {
      key: "spend",
      label: m.topCategory ? `Top spend · ${m.topCategory.name}` : "Top spend",
      value: m.topCategory ? fmt(m.topCategory.total) : "—",
      hint:
        m.topCategory && m.expense > 0
          ? `${Math.round((m.topCategory.total / m.expense) * 100)}% of spending`
          : "no spending yet",
      tone: "warning",
      colorValue: false,
      href: m.topCategory
        ? `/admin/money/entries?type=DEBIT&period=this_month&category=${m.topCategory.id}`
        : "/admin/money/entries?type=DEBIT&period=this_month",
    },
  ];
}

/**
 * The few things worth acting on now, most urgent first. Empty when all is well.
 * `usage` is null until AI usage loads, or when it can't.
 */
export function attentionItems(d: AdminOverview, usage: UsageSummary | null): AttentionItem[] {
  const items: AttentionItem[] = [];
  const { finance: f, property: p, money: m } = d;

  if (p.overdueCount > 0) {
    items.push({
      key: "rent-overdue",
      tone: "negative",
      text: `${plural(p.overdueCount, "tenant")} overdue, ${fmt(p.totalDue)} rent due`,
      href: "/admin/property/payments",
      linkLabel: "Collect",
    });
  } else if (p.totalDue > 0) {
    items.push({
      key: "rent-due",
      tone: "warning",
      text: `${fmt(p.totalDue)} rent still to collect for ${d.monthLabel}`,
      href: "/admin/property/payments",
      linkLabel: "Payments",
    });
  }
  if (usage?.overBudget) {
    items.push({
      key: "ai-budget",
      tone: "negative",
      text: "AI spend is over this month's budget",
      href: "/admin/settings/ai",
      linkLabel: "Budget",
    });
  }
  if (m.savings < 0) {
    items.push({
      key: "overspend",
      tone: "negative",
      text: `Spending is ${fmt(-m.savings)} over income this month`,
      href: "/admin/money",
      linkLabel: "Review",
    });
  }
  if (m.cardDebt > 0) {
    items.push({
      key: "card-debt",
      tone: "warning",
      text: `${fmt(m.cardDebt)} on credit cards`,
      href: "/admin/money/accounts",
      linkLabel: "Accounts",
    });
  }
  if (f.month.net < 0) {
    items.push({
      key: "business-loss",
      tone: "warning",
      text: `Business is ${fmt(-f.month.net)} down for ${d.monthLabel}`,
      href: "/admin/reports/financial",
      linkLabel: "Report",
    });
  }
  return items;
}

/** Collected as a share of expected, 0–100; 0 when nothing is expected. */
export function percentOf(part: number, whole: number): number {
  return whole > 0 ? Math.max(0, Math.min(100, Math.round((part / whole) * 100))) : 0;
}
