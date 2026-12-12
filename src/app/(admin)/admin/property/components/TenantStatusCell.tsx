import { Box, Typography } from "@mui/material";
import StatusPill from "@/components/admin/StatusPill";
import type { UnitWithTenant } from "@/types";
import { fmtDay } from "../types";

interface TenantStatusCellProps {
  tenant: NonNullable<UnitWithTenant["tenant"]>;
}

export default function TenantStatusCell({ tenant: t }: TenantStatusCellProps) {
  if (t.tenantStatus === "FUTURE") return <StatusPill label="Scheduled" tone="warning" />;
  if (t.isActive) return <StatusPill label="Active" tone="positive" />;
  return (
    <Box>
      <StatusPill label="Inactive" tone="neutral" />
      {t.moveOutDate && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25 }}>
          Out: {fmtDay(t.moveOutDate)}
        </Typography>
      )}
    </Box>
  );
}
