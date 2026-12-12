import { Chip, type ChipProps } from "@mui/material";
import type { Tone } from "@/components/admin/dashboard/tone";

const COLOR: Record<Tone, ChipProps["color"]> = {
  neutral: "default",
  positive: "success",
  negative: "error",
  warning: "warning",
  info: "info",
  primary: "primary",
};

interface StatusPillProps {
  label: string;
  tone: Tone;
  onClick?: ChipProps["onClick"];
  title?: string;
}

/**
 * A status as a soft tinted pill (the theme's filled chip style), so Paid,
 * Overdue, Active and the rest look the same on every page.
 */
export default function StatusPill({ label, tone, onClick, title }: StatusPillProps) {
  return (
    <Chip
      size="small"
      label={label}
      color={COLOR[tone]}
      onClick={onClick}
      title={title}
      sx={{ cursor: onClick ? "pointer" : "default" }}
    />
  );
}
