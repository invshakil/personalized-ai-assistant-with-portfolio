import { Box, TextField } from "@mui/material";
import SearchableSelect from "@/components/admin/SearchableSelect";
import { SERVICE_PERIODS as PERIODS } from "../types";

interface ServicePeriodBarProps {
  /** The preset in use; undefined while a custom from/to range is set. */
  period?: string;
  from?: string;
  to?: string;
  setParams: (patch: Record<string, string | undefined>) => void;
}

/** Pick the revenue period: a preset, or a custom from/to range. */
export default function ServicePeriodBar({ period, from, to, setParams }: ServicePeriodBarProps) {
  const options = period
    ? PERIODS
    : [...PERIODS, { value: "", label: "Custom range", disabled: true }];
  const dateField = (label: string, key: "from" | "to", value?: string) => (
    <TextField
      label={label}
      type="date"
      size="small"
      value={value ?? ""}
      onChange={(e) => setParams({ [key]: e.target.value || undefined, period: undefined })}
      slotProps={{ inputLabel: { shrink: true } }}
      sx={{ minWidth: 150 }}
    />
  );

  return (
    <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", alignItems: "center" }}>
      <SearchableSelect
        label="Period"
        value={period ?? ""}
        options={options}
        onChange={(v) => v && setParams({ period: v, from: undefined, to: undefined })}
        sx={{ minWidth: 180 }}
      />
      {dateField("From", "from", from)}
      {dateField("To", "to", to)}
    </Box>
  );
}
