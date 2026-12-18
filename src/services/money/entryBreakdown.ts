// The Ledger's "By category" view: the filtered entries summed per category,
// a report rather than a history. Same filters as the list, so switching views
// never changes what is counted. Transfers have no category and are left out.
//
// With category groups picked, categories sit under each picked group with a
// subtotal, and categories picked on their own sit under "Other categories". A
// category in two picked groups shows under both, so the overall totals are
// summed from the entries once, never from the sections.
import { db } from "@/lib/db";
import { MoneyEntryDirection } from "@prisma/client";
import { toNum, toIso } from "./_serializers";
import { entryWhere, foldCurrencyTotals, type GetEntriesOpts, type EntrySumRow } from "./entries";
import type { CategoryBreakdown, CategoryBreakdownRow, CategoryBreakdownSection } from "@/types";

interface Cell {
  categoryId: string;
  currency: string;
  direction: MoneyEntryDirection;
  amount: number;
  count: number;
  first: Date | null;
  last: Date | null;
}

/** BDT first, then the rest by code: the order the totals strip uses. */
const currencyOrder = (a: string, b: string) =>
  a === b ? 0 : a === "BDT" ? -1 : b === "BDT" ? 1 : a.localeCompare(b);

/**
 * Rows for one set of category ids, each with its share of its kind's total in
 * its currency. A row's kind comes from its entries' direction, not from the
 * category: a category whose kind was changed after it had entries still
 * shows its money, and one with both kinds of entry shows a row for each.
 */
export function breakdownRows(
  cells: Cell[],
  names: Map<string, { name: string }>,
  only?: Set<string>
): CategoryBreakdownRow[] {
  const byKey = new Map<string, CategoryBreakdownRow>();
  for (const c of cells) {
    if (only && !only.has(c.categoryId)) continue;
    const meta = names.get(c.categoryId);
    if (!meta) continue;
    const key = `${c.categoryId}|${c.currency}|${c.direction}`;
    const row = byKey.get(key) ?? {
      categoryId: c.categoryId,
      name: meta.name,
      kind: c.direction === MoneyEntryDirection.CREDIT ? ("INCOME" as const) : ("EXPENSE" as const),
      currency: c.currency,
      income: 0,
      expense: 0,
      count: 0,
      firstDate: null,
      lastDate: null,
      share: 0,
    };
    if (c.direction === MoneyEntryDirection.CREDIT) row.income += c.amount;
    else row.expense += c.amount;
    row.count += c.count;
    const first = toIso(c.first);
    const last = toIso(c.last);
    if (first && (!row.firstDate || first < row.firstDate)) row.firstDate = first;
    if (last && (!row.lastDate || last > row.lastDate)) row.lastDate = last;
    byKey.set(key, row);
  }
  const rows = [...byKey.values()];
  // Share of the section's same-kind total in the same currency.
  const totals = new Map<string, number>();
  const amountOf = (r: CategoryBreakdownRow) => (r.kind === "INCOME" ? r.income : r.expense);
  for (const r of rows) {
    const k = `${r.kind}|${r.currency}`;
    totals.set(k, (totals.get(k) ?? 0) + amountOf(r));
  }
  for (const r of rows) {
    const t = totals.get(`${r.kind}|${r.currency}`) ?? 0;
    r.share = t > 0 ? amountOf(r) / t : 0;
  }
  // Expense first (the usual question), biggest first; then income.
  return rows.sort(
    (a, b) =>
      (a.kind === b.kind ? 0 : a.kind === "EXPENSE" ? -1 : 1) ||
      currencyOrder(a.currency, b.currency) ||
      amountOf(b) - amountOf(a) ||
      a.name.localeCompare(b.name)
  );
}

const sectionTotals = (rows: CategoryBreakdownRow[]) =>
  foldCurrencyTotals(
    rows.flatMap((r): EntrySumRow[] => [
      { currency: r.currency, direction: MoneyEntryDirection.CREDIT, amount: r.income },
      { currency: r.currency, direction: MoneyEntryDirection.DEBIT, amount: r.expense },
    ])
  );

export async function getCategoryBreakdown(opts: GetEntriesOpts = {}): Promise<CategoryBreakdown> {
  const where = { AND: [entryWhere(opts), { direction: { not: MoneyEntryDirection.TRANSFER } }] };
  const groups = await db.moneyEntry.groupBy({
    by: ["categoryId", "currency", "direction"],
    where,
    _sum: { amount: true },
    _count: { _all: true },
    _min: { date: true },
    _max: { date: true },
  });
  const cells: Cell[] = groups
    .filter((g) => g.categoryId)
    .map((g) => ({
      categoryId: g.categoryId!,
      currency: g.currency,
      direction: g.direction,
      amount: toNum(g._sum.amount),
      count: g._count._all,
      first: g._min.date,
      last: g._max.date,
    }));

  const categoryIds = [...new Set(cells.map((c) => c.categoryId))];
  const pickedGroups = opts.groupIds ?? [];
  const cats = await db.moneyCategory.findMany({
    where: { id: { in: categoryIds } },
    select: {
      id: true,
      name: true,
      groups: { where: { id: { in: pickedGroups } }, select: { id: true } },
    },
  });
  const names = new Map(cats.map((c) => [c.id, { name: c.name }]));

  let sections: CategoryBreakdownSection[];
  if (pickedGroups.length === 0) {
    const rows = breakdownRows(cells, names);
    sections = [
      { groupId: null, name: "All categories", rows, totalsByCurrency: sectionTotals(rows) },
    ];
  } else {
    const groupMeta = await db.moneyCategoryGroup.findMany({
      where: { id: { in: pickedGroups } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    });
    sections = groupMeta.map((g) => {
      const members = new Set(
        cats.filter((c) => c.groups.some((x) => x.id === g.id)).map((c) => c.id)
      );
      const rows = breakdownRows(cells, names, members);
      return { groupId: g.id, name: g.name, rows, totalsByCurrency: sectionTotals(rows) };
    });
    const loose = new Set(cats.filter((c) => c.groups.length === 0).map((c) => c.id));
    if (loose.size > 0) {
      const rows = breakdownRows(cells, names, loose);
      sections.push({
        groupId: null,
        name: "Other categories",
        rows,
        totalsByCurrency: sectionTotals(rows),
      });
    }
  }

  return {
    sections,
    totalsByCurrency: foldCurrencyTotals(
      cells.map((c) => ({ currency: c.currency, direction: c.direction, amount: c.amount }))
    ),
    entryCount: cells.reduce((n, c) => n + c.count, 0),
  };
}
