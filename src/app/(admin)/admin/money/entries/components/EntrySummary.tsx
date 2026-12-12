import StatStrip, { type StatItem } from "@/components/admin/StatStrip";
import { fmtCurrency } from "../../format";

interface CurrencyTotal {
  currency: string;
  income: number;
  expense: number;
  net: number;
}

interface EntrySummaryProps {
  entriesCount: number;
  totalsByCurrency: CurrencyTotal[];
}

/** The filtered ledger's totals: how many entries, and in, out and net per currency. */
export default function EntrySummary({ entriesCount, totalsByCurrency }: EntrySummaryProps) {
  if (entriesCount === 0 || totalsByCurrency.length === 0) return null;
  const several = totalsByCurrency.length > 1;
  const items: StatItem[] = [
    { label: "Entries", value: entriesCount.toLocaleString("en-IN") },
    ...totalsByCurrency.flatMap((t): StatItem[] => {
      const tag = several ? ` · ${t.currency}` : "";
      return [
        {
          label: `Money in${tag}`,
          value: `+${fmtCurrency(t.income, t.currency)}`,
          tone: "positive",
        },
        {
          label: `Money out${tag}`,
          value: `−${fmtCurrency(t.expense, t.currency)}`,
          tone: "negative",
        },
        {
          label: `Net${tag}`,
          value: `${t.net >= 0 ? "+" : "−"}${fmtCurrency(Math.abs(t.net), t.currency)}`,
          tone: t.net > 0 ? "positive" : t.net < 0 ? "negative" : "neutral",
        },
      ];
    }),
  ];
  return <StatStrip items={items} />;
}
