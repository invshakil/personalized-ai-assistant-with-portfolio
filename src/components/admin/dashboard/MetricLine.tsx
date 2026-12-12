import type { ReactNode } from "react";
import { Box, Typography } from "@mui/material";
import { toneText, type Tone } from "./tone";

interface MetricLineProps {
  label: ReactNode;
  value: string;
  tone?: Tone;
  /** A total line: a rule above it and a heavier value. */
  total?: boolean;
  /** Let a long label wrap instead of cutting it off with an ellipsis. */
  wrapLabel?: boolean;
}

/** Label on the left, value on the right, numbers aligned. */
export default function MetricLine({
  label,
  value,
  tone = "neutral",
  total,
  wrapLabel,
}: MetricLineProps) {
  return (
    <Box
      sx={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 2,
        py: 0.5,
        ...(total && { borderTop: 1, borderColor: "divider", mt: 0.5, pt: 1 }),
      }}
    >
      <Typography variant="body2" color="text.secondary" component="div" noWrap={!wrapLabel}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontWeight: total ? 700 : 600,
          fontVariantNumeric: "tabular-nums",
          color: toneText(tone),
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}
