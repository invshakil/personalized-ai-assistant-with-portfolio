import { Box, Typography } from "@mui/material";
import { Wallet } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import MetricLine from "@/components/admin/dashboard/MetricLine";
import ProgressMeter from "@/components/admin/dashboard/ProgressMeter";
import { signTone } from "@/components/admin/dashboard/tone";
import type { MonthlyBrief } from "@/types";
import type { CategoryChange } from "@/lib/monthlyBriefModel";
import { fmt } from "../../../finance/format";
import SpendingByCategory from "./SpendingByCategory";

interface MoneyBriefCardProps {
  data: MonthlyBrief;
  categories: CategoryChange[];
}

/** Personal money: what came in and went out, where it went, and month-end balances. */
export default function MoneyBriefCard({ data, categories }: MoneyBriefCardProps) {
  const m = data.money.current;
  const month = data.monthLabel.split(" ")[0];
  return (
    <SectionCard
      title="Your money"
      subtitle={`Money Manager · ${data.monthLabel}`}
      icon={Wallet}
      tone="positive"
      action={{ label: "Open", href: "/admin/money" }}
    >
      <ProgressMeter
        label="Savings rate"
        percent={m.savingsRate * 100}
        tone={m.savingsRate >= 0 ? "positive" : "negative"}
        detail={
          m.income <= 0
            ? "No income recorded this month"
            : m.savings >= 0
              ? `${fmt(m.savings)} kept of ${fmt(m.income)} earned`
              : `${fmt(-m.savings)} more spent than earned`
        }
      />
      <Box sx={{ mt: 1.5 }}>
        <MetricLine label="Income" value={fmt(m.income)} tone="positive" />
        <MetricLine label="Spending" value={fmt(m.expense)} />
        <MetricLine label="Savings" value={fmt(m.savings)} tone={signTone(m.savings)} total />
      </Box>
      <SpendingByCategory categories={categories} previousLabel={data.previousLabel} />
      <Typography variant="subtitle2" sx={{ mt: 2, mb: 0.5 }}>
        {data.isCurrentMonth ? "Balances today" : `At the end of ${month}`}
      </Typography>
      <MetricLine label="Cash and bank" value={fmt(data.balances.cash)} />
      <MetricLine
        label="Card debt"
        value={fmt(data.balances.cardDebt)}
        tone={data.balances.cardDebt > 0 ? "negative" : "neutral"}
      />
    </SectionCard>
  );
}
