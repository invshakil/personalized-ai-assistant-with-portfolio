import { Box, Chip, Typography } from "@mui/material";
import { Building2 } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import MetricLine from "@/components/admin/dashboard/MetricLine";
import ProgressMeter from "@/components/admin/dashboard/ProgressMeter";
import { signTone, toneText } from "@/components/admin/dashboard/tone";
import type { AdminOverview } from "@/types";
import { fmt } from "../finance/format";
import { percentOf } from "../overviewModel";

interface PropertyCardProps {
  property: AdminOverview["property"];
  monthLabel: string;
}

/** Rent collection, the month's property result, and who still owes rent. */
export default function PropertyCard({ property: p, monthLabel }: PropertyCardProps) {
  return (
    <SectionCard
      title="Property"
      subtitle={monthLabel}
      icon={Building2}
      tone="positive"
      action={{ label: "Report", href: "/admin/reports/property" }}
    >
      <ProgressMeter
        label="Rent collected"
        percent={percentOf(p.collected, p.expected)}
        detail={`${fmt(p.collected)} of ${fmt(p.expected)}`}
      />
      <Box sx={{ mt: 1.5 }}>
        <MetricLine label="Expenses" value={fmt(p.expenses)} />
        <MetricLine label="Occupancy" value={`${p.occupiedUnits} of ${p.totalUnits} units`} />
        <MetricLine label="Net" value={fmt(p.net)} tone={signTone(p.net)} total />
      </Box>

      <Typography variant="overline" color="text.secondary" sx={{ display: "block", mt: 2 }}>
        Still owed this month
      </Typography>
      {p.topDue.length === 0 ? (
        <Typography variant="body2" sx={{ color: toneText("positive") }}>
          All rent collected.
        </Typography>
      ) : (
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0 }}>
          {p.topDue.map((d) => (
            <Box
              component="li"
              key={`${d.tenantName}-${d.unitNumber}`}
              sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.5 }}
            >
              <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
                {d.tenantName}
                {d.unitNumber && (
                  <Typography component="span" variant="body2" color="text.secondary">
                    {` · ${d.unitNumber}`}
                  </Typography>
                )}
              </Typography>
              <Chip
                label={d.alert === "OVERDUE" ? "Overdue" : "Pending"}
                size="small"
                color={d.alert === "OVERDUE" ? "error" : "warning"}
                variant="outlined"
                sx={{ height: 20, fontSize: "0.68rem" }}
              />
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                  minWidth: 72,
                  textAlign: "right",
                }}
              >
                {fmt(d.totalDue)}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </SectionCard>
  );
}
