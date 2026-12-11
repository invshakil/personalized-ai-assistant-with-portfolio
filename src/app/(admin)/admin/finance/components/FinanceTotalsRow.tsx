import { Box } from "@mui/material";
import { ArrowDownRight, ArrowUpRight, Coins, PiggyBank, Receipt } from "lucide-react";
import MetricTile from "@/components/admin/dashboard/MetricTile";
import { signTone } from "@/components/admin/dashboard/tone";
import type { FinanceDashboardData } from "../types";
import type { useFinanceInsights } from "../hooks/useFinanceInsights";
import { fmt, fmtPct, fmtPeriod } from "../format";

interface FinanceTotalsRowProps {
  totals: FinanceDashboardData["totals"];
  insights: NonNullable<ReturnType<typeof useFinanceInsights>>;
}

/** The four headline numbers for the range: income, costs, profit, and the trend. */
export default function FinanceTotalsRow({ totals, insights }: FinanceTotalsRowProps) {
  const { avgMonthly, monthsTracked, mom, latest, prev } = insights;
  const costs = totals.empCosts + totals.toolSubs;
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
        gap: { xs: 1.5, md: 2 },
        mb: { xs: 2, md: 3 },
      }}
    >
      <MetricTile
        label="Income"
        value={fmt(totals.income)}
        icon={Coins}
        tone="positive"
        hint={`avg ${fmt(avgMonthly)}/mo over ${monthsTracked} month${monthsTracked === 1 ? "" : "s"}`}
      />
      <MetricTile
        label="Costs"
        value={fmt(costs)}
        icon={Receipt}
        tone="warning"
        hint={`${fmt(totals.empCosts)} salaries · ${fmt(totals.toolSubs)} tools`}
      />
      <MetricTile
        label="Net profit"
        value={fmt(totals.netProfit)}
        icon={PiggyBank}
        tone={signTone(totals.netProfit)}
        colorValue
        hint={`${fmtPct(totals.margin)} margin`}
      />
      <MetricTile
        label="Month on month"
        value={mom == null ? "—" : `${mom >= 0 ? "+" : ""}${fmtPct(mom)}`}
        icon={mom != null && mom < 0 ? ArrowDownRight : ArrowUpRight}
        tone={mom == null ? "neutral" : signTone(mom)}
        colorValue
        hint={
          latest && prev
            ? `income, ${fmtPeriod(prev.period)} → ${fmtPeriod(latest.period)}`
            : "needs two months of income"
        }
      />
    </Box>
  );
}
