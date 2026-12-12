import StatStrip, { type StatItem } from "@/components/admin/StatStrip";
import { fmtCurrencyExact } from "../../format";

interface Props {
  cashRows: [string, number][];
  cardDebtRows: [string, number][];
  activeCount: number;
}

/** Cash held and card debt per currency, and how many accounts are in use. */
export default function AccountsSummary({ cashRows, cardDebtRows, activeCount }: Props) {
  const several = cashRows.length > 1;
  const cash: StatItem[] =
    cashRows.length === 0
      ? [{ label: "Cash position", value: fmtCurrencyExact(0, "BDT") }]
      : cashRows.map(([cur, total]) => ({
          label: several ? `Cash position · ${cur}` : "Cash position",
          value: fmtCurrencyExact(total, cur),
          tone: total < 0 ? "negative" : "neutral",
        }));
  const debt: StatItem[] = cardDebtRows.map(([cur, total]) => ({
    label: cardDebtRows.length > 1 ? `Card debt · ${cur}` : "Card debt",
    value: fmtCurrencyExact(total, cur),
    tone: "negative",
  }));
  return (
    <StatStrip
      items={[...cash, ...debt, { label: "Accounts in use", value: String(activeCount) }]}
    />
  );
}
