import { ToggleButton, ToggleButtonGroup } from "@mui/material";

interface TenantViewToggleProps {
  view: "active" | "past";
  onChange: (v: "active" | "past") => void;
  pastLabel: string;
}

/** Current or past tenants, as one segmented control. */
export default function TenantViewToggle({ view, onChange, pastLabel }: TenantViewToggleProps) {
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      value={view}
      onChange={(_, v: "active" | "past" | null) => v && onChange(v)}
      aria-label="Which tenants to show"
      sx={{
        mb: 2,
        mt: 1,
        "& .MuiToggleButton-root": { textTransform: "none", px: 2, fontWeight: 550 },
      }}
    >
      <ToggleButton value="active">Active</ToggleButton>
      <ToggleButton value="past">{pastLabel}</ToggleButton>
    </ToggleButtonGroup>
  );
}
