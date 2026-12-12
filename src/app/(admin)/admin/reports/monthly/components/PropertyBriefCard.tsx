import { Box } from "@mui/material";
import { Building2 } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import MetricLine from "@/components/admin/dashboard/MetricLine";
import ProgressMeter from "@/components/admin/dashboard/ProgressMeter";
import { signTone } from "@/components/admin/dashboard/tone";
import type { MonthlyBrief } from "@/types";
import { fmt } from "../../../finance/format";

interface PropertyBriefCardProps {
  data: MonthlyBrief;
  collectionRate: number | null;
}

/** The flats' month: how much of the rent came in, costs, and who still owes. */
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
          label="Rent collected"
          percent={collectionRate}
          tone={collectionRate >= 100 ? "positive" : "warning"}
          detail={`${fmt(p.current.collected)} of ${fmt(p.expected)} billed`}
        />
      )}
      <Box sx={{ mt: collectionRate != null ? 1.5 : 0 }}>
        <MetricLine label="Rent collected" value={fmt(p.current.collected)} tone="positive" />
        <MetricLine label="Expenses" value={fmt(p.current.expenses)} />
        <MetricLine label="Net" value={fmt(p.current.net)} tone={signTone(p.current.net)} total />
        <MetricLine
          label={`Still owed (${p.tenantsOwing} ${p.tenantsOwing === 1 ? "tenant" : "tenants"})`}
          value={fmt(p.owedAtEnd)}
          tone={p.owedAtEnd > 0 ? "warning" : "neutral"}
        />
      </Box>
    </SectionCard>
  );
}
