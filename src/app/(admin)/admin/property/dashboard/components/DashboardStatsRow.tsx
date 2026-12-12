import { Box } from "@mui/material";
import { Banknote, HandCoins, Receipt, TrendingUp } from "lucide-react";
import MetricTile from "@/components/admin/dashboard/MetricTile";
import { signTone } from "@/components/admin/dashboard/tone";
import type { PropertyDashboardStats } from "@/types";
import { fmt } from "../format";

interface DashboardStatsRowProps {
  data: PropertyDashboardStats;
}

/** The month's money: rent expected and collected, expenses, and the result. */
export default function DashboardStatsRow({ data }: DashboardStatsRowProps) {
  // Headline is cash actually received. The hint reports coverage (which does
  // count advance draw-down) and names the advance, so a month settled from a
  // tenant's advance never reads as if that cash came in this month.
  const settledPct =
    data.totalExpected > 0 ? Math.round((data.totalSettled / data.totalExpected) * 100) : 0;
  const collectedHint =
    data.totalAdvanceApplied > 0
      ? `${settledPct}% settled · ${fmt(data.totalAdvanceApplied)} from advances`
      : `${settledPct}% collected`;

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
        gap: { xs: 1.5, md: 2 },
        mb: { xs: 1.5, md: 2 },
      }}
    >
      <MetricTile label="Rent expected" value={fmt(data.totalExpected)} icon={Banknote} />
      <MetricTile
        label="Rent collected"
        value={fmt(data.totalCollected)}
        icon={HandCoins}
        tone="positive"
        hint={collectedHint}
      />
      <MetricTile label="Expenses" value={fmt(data.totalExpenses)} icon={Receipt} tone="warning" />
      <MetricTile
        label="Net profit"
        value={fmt(data.netProfit)}
        icon={TrendingUp}
        tone={signTone(data.netProfit)}
        colorValue
      />
    </Box>
  );
}
