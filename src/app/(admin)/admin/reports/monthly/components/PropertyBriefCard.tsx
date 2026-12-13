import { Box } from "@mui/material";
import { Building2 } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import MetricLine from "@/components/admin/dashboard/MetricLine";
import ProgressMeter from "@/components/admin/dashboard/ProgressMeter";
import { signTone } from "@/components/admin/dashboard/tone";
import type { MonthlyBrief } from "@/types";
import { monthName } from "@/lib/monthlyBriefModel";
import { fmt } from "../../../finance/format";

interface PropertyBriefCardProps {
  data: MonthlyBrief;
  collectionRate: number | null;
}

/** The flats' month: how much of the rent came in, costs, and what was left unpaid. */
export default function PropertyBriefCard({ data, collectionRate }: PropertyBriefCardProps) {
  const p = data.property;
  return (
    <SectionCard
      title="Property"
      subtitle={`${p.occupiedUnits} of ${p.totalUnits} units let · ${data.monthLabel}`}
      icon={Building2}
      tone="info"
      action={{ label: "Report", href: "/admin/reports/property" }}
    >
      {collectionRate != null && (
        <ProgressMeter
          label="Rent settled"
          percent={collectionRate}
          tone={collectionRate >= 100 ? "positive" : "warning"}
          detail={`${fmt(p.current.collected + p.current.advance)} of ${fmt(p.expected)} billed`}
        />
      )}
      <Box sx={{ mt: collectionRate != null ? 1.5 : 0 }}>
        <MetricLine label="Rent collected" value={fmt(p.current.collected)} tone="positive" />
        {p.current.advance > 0 && (
          <MetricLine label="Covered by advances" value={fmt(p.current.advance)} />
        )}
        <MetricLine label="Expenses" value={fmt(p.current.expenses)} />
        <MetricLine label="Net" value={fmt(p.current.net)} tone={signTone(p.current.net)} total />
        <MetricLine
          label={`Unpaid on bills up to ${monthName(data.monthLabel)} (${p.tenantsOwing} ${p.tenantsOwing === 1 ? "tenant" : "tenants"})`}
          wrapLabel
          value={fmt(p.owed)}
          tone={p.owed > 0 ? "warning" : "neutral"}
        />
      </Box>
    </SectionCard>
  );
}
