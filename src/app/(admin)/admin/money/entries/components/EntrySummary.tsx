import StatStrip, { type StatItem } from "@/components/admin/StatStrip";
import type { EntryCurrencyTotal } from "@/types";
import { fmtCurrency } from "../../format";

interface EntrySummaryProps {
  /** Every entry matching the filters, across all pages. */
  entriesCount: number;
  totalsByCurrency: EntryCurrencyTotal[];
}

/** The filtered ledger's totals: how many entries, and in, out and net per currency. */
export default function EntrySummary({ entriesCount, totalsByCurrency }: EntrySummaryProps) {
  if (entriesCount === 0 || totalsByCurrency.length === 0) return null;
  const several = totalsByCurrency.length > 1;
  const items: StatItem[] = [
    { label: "Entries", value: entriesCount.toLocaleString("en-IN") },
    ...totalsByCurrency.flatMap((t): StatItem[] => {
      const tag = several ? ` · ${t.currency}` : "";
      // As before the restyle: a figure shows only when it has something in
      // it, and Net only when there is both income and expense to net.
      const cells: StatItem[] = [];
      if (t.income > 0)
        cells.push({
          label: `Income${tag}`,
          value: `+${fmtCurrency(t.income, t.currency)}`,
          tone: "positive",
        });
      if (t.expense > 0)
        cells.push({
          label: `Expense${tag}`,
          value: `−${fmtCurrency(t.expense, t.currency)}`,
          tone: "negative",
        });
      if (t.income > 0 && t.expense > 0)
        cells.push({
          label: `Net${tag}`,
          value: `${t.net >= 0 ? "+" : "−"}${fmtCurrency(Math.abs(t.net), t.currency)}`,
          tone: t.net >= 0 ? "positive" : "negative",
        });
      return cells;
    }),
  ];
  return <StatStrip items={items} />;
}
