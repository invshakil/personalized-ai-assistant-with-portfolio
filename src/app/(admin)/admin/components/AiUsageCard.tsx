import dynamic from "next/dynamic";
import { Box, Typography } from "@mui/material";
import { Sparkles } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import type { UsageSummary } from "@/services/ai/types";
import { usd } from "./aiUsageFormat";
import AiCreditLine from "./AiCreditLine";

const AiUsageChart = dynamic(() => import("./AiUsageChart"), {
  ssr: false,
  loading: () => <Box sx={{ height: 180 }} />,
});

interface AiUsageCardProps {
  usage: UsageSummary;
}

/** AI spend: this month against the budget, prepaid credit, and the last 30 days. */
export default function AiUsageCard({ usage }: AiUsageCardProps) {
  const stats = [
    { label: "This month", value: usd(usage.monthToDate), color: "text.primary" },
    {
      label: "Budget",
      value: usage.monthlyLimitUsd === null ? "—" : usd(usage.monthlyLimitUsd),
      color: "text.primary",
    },
    {
      label: "Remaining",
      value: usage.remaining === null ? "—" : usd(usage.remaining),
      color: usage.overBudget ? "error.main" : "success.main",
    },
    { label: "Projected", value: usd(usage.projectedMonthEnd), color: "text.primary" },
  ];
  return (
    <SectionCard
      title="AI usage"
      subtitle="Last 30 days"
      icon={Sparkles}
      tone={usage.overBudget ? "negative" : "primary"}
      action={{ label: "Settings", href: "/admin/settings/ai" }}
    >
      <Box
        sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 1, mb: 1.5 }}
      >
        {stats.map((s) => (
          <Box key={s.label} sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block" }}>
              {s.label}
            </Typography>
            <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, color: s.color }}>
              {s.value}
            </Typography>
          </Box>
        ))}
      </Box>
      <AiCreditLine overBudget={usage.overBudget} credit={usage.credit} />
      {usage.daily.some((d) => d.costUsd > 0) ? (
        <AiUsageChart daily={usage.daily} />
      ) : (
        <Typography variant="body2" color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
          No AI usage in the last 30 days.
        </Typography>
      )}
    </SectionCard>
  );
}
