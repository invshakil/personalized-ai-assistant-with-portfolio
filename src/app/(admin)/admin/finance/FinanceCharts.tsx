"use client";

import { Box } from "@mui/material";
import type { FinanceDashboardData } from "./types";
import IncomeTrendCard from "./components/IncomeTrendCard";
import IncomeByClientCard from "./components/IncomeByClientCard";

/** The income trend and the income by client, side by side. Loaded client-side. */
export default function FinanceCharts({ data }: { data: FinanceDashboardData }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" }, gap: 3, mb: 3 }}>
      <IncomeTrendCard monthlyIncome={data.monthlyIncome} />
      <IncomeByClientCard bySource={data.bySource} />
    </Box>
  );
}
