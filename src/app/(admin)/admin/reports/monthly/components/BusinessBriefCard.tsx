import { Typography } from "@mui/material";
import { Briefcase } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import MetricLine from "@/components/admin/dashboard/MetricLine";
import { signTone } from "@/components/admin/dashboard/tone";
import type { MonthlyBrief } from "@/types";
import { fmt } from "../../../finance/format";

interface BusinessBriefCardProps {
  data: MonthlyBrief;
}

/** The business's month: income, costs, what was left, and the biggest client. */
export default function BusinessBriefCard({ data }: BusinessBriefCardProps) {
  const b = data.business.current;
  return (
    <SectionCard
      title="Business"
      subtitle={`Financial Tracker · ${data.monthLabel}`}
      icon={Briefcase}
      tone="primary"
      action={{ label: "Report", href: "/admin/reports/financial" }}
    >
      <MetricLine label="Income" value={fmt(b.income)} tone="positive" />
      <MetricLine label="Salaries and tools" value={fmt(b.costs)} />
      <MetricLine label="Net" value={fmt(b.net)} tone={signTone(b.net)} total />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        {data.business.topClient
          ? `Biggest client: ${data.business.topClient.name}, ${fmt(data.business.topClient.income)}.`
          : "No client income was realized this month."}
      </Typography>
    </SectionCard>
  );
}
