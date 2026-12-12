import { Box, Card, Typography } from "@mui/material";
import { toneText } from "@/components/admin/dashboard/tone";
import EntityLink from "@/components/admin/EntityLink";
import type { UnitWithTenant } from "@/types";
import { fmt } from "../types";
import StatusChip from "./StatusChip";

interface UnitCardProps {
  unit: UnitWithTenant;
  onClick: () => void;
}

/** One unit: its number and floor, whether it's let, who lives there and the rent. */
export default function UnitCard({ unit, onClick }: UnitCardProps) {
  return (
    <Card
      onClick={onClick}
      sx={{
        height: "100%",
        p: 2,
        cursor: "pointer",
        transition: "border-color 0.15s, background-color 0.15s",
        "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1 }}>
        <Box>
          <Typography variant="subtitle1" sx={{ lineHeight: 1.2 }}>
            {unit.unitNumber}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {unit.floor}
          </Typography>
        </Box>
        <StatusChip isOccupied={unit.isOccupied} />
      </Box>
      <Box sx={{ mt: 1.5, pt: 1.5, borderTop: 1, borderColor: "divider" }}>
        {unit.tenant ? (
          <EntityLink
            href={`/admin/property/tenants/${unit.tenant.id}`}
            stopPropagation
            sx={{ fontWeight: 600 }}
          >
            {unit.tenant.name}
          </EntityLink>
        ) : (
          <Typography variant="body2" color="text.secondary">
            No tenant
          </Typography>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
          {unit.tenant ? `${unit.tenant.tenantCode} · ` : ""}
          {fmt(unit.monthlyRent)}/mo
        </Typography>
        {unit.futureTenant && (
          <Typography
            variant="caption"
            sx={{ display: "block", mt: 0.75, color: toneText("warning"), fontWeight: 600 }}
          >
            Moving in: {unit.futureTenant.name}
            {unit.futureTenant.scheduledRent ? ` · ${fmt(unit.futureTenant.scheduledRent)}` : ""}
          </Typography>
        )}
      </Box>
    </Card>
  );
}
