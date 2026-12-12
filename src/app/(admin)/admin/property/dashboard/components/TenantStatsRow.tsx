import { Box } from "@mui/material";
import { AlertTriangle, Home, PiggyBank, Users } from "lucide-react";
import MetricTile from "@/components/admin/dashboard/MetricTile";
import type { PropertyDashboardStats } from "@/types";
import { fmt } from "../format";

interface TenantStatsRowProps {
  data: PropertyDashboardStats;
}

/** Who is renting: tenants, occupancy, advances held, and overdue tenants. */
export default function TenantStatsRow({ data }: TenantStatsRowProps) {
  const occupancy = Math.round((data.occupiedUnits / Math.max(data.totalUnits, 1)) * 100);
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
        gap: { xs: 1.5, md: 2 },
        mb: { xs: 2, md: 3 },
      }}
    >
      <MetricTile label="Active tenants" value={String(data.activeTenantsCount)} icon={Users} />
      <MetricTile
        label="Occupancy"
        value={`${data.occupiedUnits} of ${data.totalUnits}`}
        icon={Home}
        tone="info"
        hint={`${occupancy}% of units let`}
      />
      <MetricTile
        label="Advance held"
        value={fmt(data.totalAdvanceHeld)}
        icon={PiggyBank}
        tone="primary"
        hint={`${data.tenantsWithAdvance} tenant${data.tenantsWithAdvance === 1 ? "" : "s"}`}
      />
      <MetricTile
        label="Overdue"
        value={String(data.overdueCount)}
        icon={AlertTriangle}
        tone={data.overdueCount > 0 ? "negative" : "positive"}
        colorValue={data.overdueCount > 0}
        hint={data.overdueCount > 0 ? "tenants behind on rent" : "nobody behind on rent"}
        href={data.overdueCount > 0 ? "/admin/property/payments" : undefined}
      />
    </Box>
  );
}
