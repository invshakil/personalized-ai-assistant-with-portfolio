import { Box, Typography } from "@mui/material";
import { Briefcase } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import MetricLine from "@/components/admin/dashboard/MetricLine";
import { signTone } from "@/components/admin/dashboard/tone";
import type { AdminOverview } from "@/types";
import { fmt } from "../finance/format";

interface BusinessCardProps {
  finance: AdminOverview["finance"];
  monthLabel: string;
  fiscalYear: string;
}

const Period = ({ children }: { children: string }) => (
  <Typography variant="overline" color="text.secondary" sx={{ display: "block", lineHeight: 2 }}>
    {children}
  </Typography>
);

/** The Financial Tracker: this month's and this fiscal year's profit and loss. */
export default function BusinessCard({ finance: f, monthLabel, fiscalYear }: BusinessCardProps) {
  return (
    <SectionCard
      title="Business"
      subtitle="Financial Tracker"
      icon={Briefcase}
      action={{ label: "Report", href: "/admin/reports/financial" }}
    >
      <Period>{monthLabel}</Period>
      <MetricLine label="Income" value={fmt(f.month.income)} tone="positive" />
      <MetricLine label="Salaries" value={fmt(f.month.salaries)} />
      <MetricLine label="Tools & subscriptions" value={fmt(f.month.expenses)} />
      <MetricLine label="Net" value={fmt(f.month.net)} tone={signTone(f.month.net)} total />
      <Box sx={{ mt: 2 }}>
        <Period>{`Fiscal year ${fiscalYear}`}</Period>
        <MetricLine label="Income" value={fmt(f.fiscalYear.income)} tone="positive" />
        <MetricLine label="Costs" value={fmt(f.fiscalYear.costs)} />
        <MetricLine
          label="Net profit"
          value={fmt(f.fiscalYear.net)}
          tone={signTone(f.fiscalYear.net)}
          total
        />
      </Box>
    </SectionCard>
  );
}
