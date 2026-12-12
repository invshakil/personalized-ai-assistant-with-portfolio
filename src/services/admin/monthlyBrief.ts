// The Monthly brief: one month across the business, the flats and personal
// money, each against the month before and the same month a year before.
//
// The three are never added together. Money taken home from the business or
// the flats is also recorded as income in the personal ledger, so a sum would
// count it twice. Every figure comes from the service its own report uses.
import { db } from "@/lib/db";
import {
  monthBounds,
  monthKey,
  monthLabel,
  monthOf,
  sameMonth,
  shiftMonth,
  type MonthRef,
} from "@/lib/briefMonth";
import { getMonthlyPnl, getClientProfitability } from "@/services/finance/reports";
import { getDashboardStats } from "@/services/property";
import { getPersonalSavings } from "@/services/money/dashboard";
import { listAccountsWithBalances } from "@/services/money/accounts";
import { toNum } from "@/services/money/_serializers";
import { getLatestRatesToBdt } from "@/services/_shared/fx";
import type {
  BriefBusinessMonth,
  BriefCategory,
  BriefMoneyMonth,
  BriefPropertyMonth,
  MonthlyBrief,
} from "@/types";

/** At most this many categories go to the page; it shows the top few. */
const MAX_CATEGORIES = 12;

const range = (from: MonthRef, to: MonthRef) => ({
  from: monthBounds(from).start.toISOString(),
  to: monthBounds(to).end.toISOString(),
});

export async function getMonthlyBrief(ref: MonthRef, now = new Date()): Promise<MonthlyBrief> {
  const previous = shiftMonth(ref, -1);
  const lastYear = shiftMonth(ref, -12);
  const { end } = monthBounds(ref);

  const [pnl, savings, propertyNow, propertyLastYear, clients, expenseRows, accounts] =
    await Promise.all([
      getMonthlyPnl(range(lastYear, ref)),
      getPersonalSavings(range(lastYear, ref)),
      getDashboardStats(ref.month, ref.year),
      // Only for its month-by-month figures of the year before.
      getDashboardStats(lastYear.month, lastYear.year),
      getClientProfitability(range(ref, ref)),
      db.moneyEntry.findMany({
        where: {
          date: { gte: monthBounds(previous).start, lte: end },
          direction: "DEBIT",
          category: { kind: "EXPENSE" },
        },
        select: {
          date: true,
          amount: true,
          fxRate: true,
          category: { select: { id: true, name: true } },
        },
      }),
      listAccountsWithBalances(end),
    ]);

  const business = (r: MonthRef): BriefBusinessMonth => {
    const m = pnl.months.find((x) => x.period === monthKey(r));
    if (!m) return { income: 0, costs: 0, net: 0 };
    return { income: m.income, costs: m.empCosts + m.toolSubs, net: m.netProfit };
  };

  const yearly = new Map([
    [ref.year, propertyNow.yearlyData],
    [lastYear.year, propertyLastYear.yearlyData],
  ]);
  const property = (r: MonthRef): BriefPropertyMonth => {
    const m = yearly.get(r.year)?.find((x) => x.month === r.month);
    if (!m) return { collected: 0, expenses: 0, net: 0 };
    return { collected: m.settled, expenses: m.expenses, net: m.netProfit };
  };

  const money = (r: MonthRef): BriefMoneyMonth => {
    const m = savings.series.find((x) => x.period === monthKey(r));
    if (!m) return { income: 0, expense: 0, savings: 0, savingsRate: 0 };
    return { ...m, savingsRate: m.income ? m.savings / m.income : 0 };
  };

  // Spending per category, this month and the one before, in BDT.
  const cats = new Map<string, BriefCategory>();
  for (const e of expenseRows) {
    if (!e.category) continue;
    const slot =
      cats.get(e.category.id) ??
      cats
        .set(e.category.id, {
          categoryId: e.category.id,
          name: e.category.name,
          total: 0,
          previous: 0,
        })
        .get(e.category.id)!;
    const bdt = toNum(e.amount) * (e.fxRate == null ? 1 : toNum(e.fxRate));
    if (sameMonth(monthOf(e.date), ref)) slot.total += bdt;
    else slot.previous += bdt;
  }
  const categories = Array.from(cats.values())
    .sort((a, b) => b.total - a.total || b.previous - a.previous)
    .slice(0, MAX_CATEGORIES);

  // Balances at month end, foreign accounts at today's rate (as Money Manager does).
  const rates = await getLatestRatesToBdt(accounts.map((a) => a.currency));
  const toBdt = (amount: number, currency: string) =>
    currency === "BDT" ? amount : amount * (rates.get(currency)?.rate ?? 0);
  const cash = accounts
    .filter((a) => a.type !== "CREDIT_CARD")
    .reduce((s, a) => s + toBdt(a.balance, a.currency), 0);
  const cardDebt = accounts
    .filter((a) => a.type === "CREDIT_CARD")
    .reduce((s, a) => s + Math.max(0, -toBdt(a.balance, a.currency)), 0);

  const topClient =
    clients.clients
      .filter((c) => c.income > 0)
      .sort((a, b) => b.income - a.income)
      .map((c) => ({ name: c.client, income: c.income }))[0] ?? null;

  const dues = propertyNow.currentMonthTopDue;

  return {
    month: monthKey(ref),
    monthLabel: monthLabel(ref),
    previousLabel: monthLabel(previous),
    lastYearLabel: monthLabel(lastYear),
    isCurrentMonth: sameMonth(ref, monthOf(now)),
    business: {
      current: business(ref),
      previous: business(previous),
      lastYear: business(lastYear),
      topClient,
    },
    property: {
      current: property(ref),
      previous: property(previous),
      lastYear: property(lastYear),
      expected: propertyNow.totalExpected,
      owedAtEnd: dues.reduce((s, d) => s + d.totalDue, 0),
      tenantsOwing: dues.length,
      occupiedUnits: propertyNow.occupiedUnits,
      totalUnits: propertyNow.totalUnits,
    },
    money: {
      current: money(ref),
      previous: money(previous),
      lastYear: money(lastYear),
      categories,
    },
    balances: { cash, cardDebt, asOf: end.toISOString() },
    trend: Array.from({ length: 6 }, (_, i) => {
      const r = shiftMonth(ref, i - 5);
      return {
        period: monthKey(r),
        business: business(r).net,
        property: property(r).net,
        savings: money(r).savings,
      };
    }),
  };
}
