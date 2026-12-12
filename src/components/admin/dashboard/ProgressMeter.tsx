import { Box, LinearProgress, Typography } from "@mui/material";
import { toneMain, toneText, toneTint, type Tone } from "./tone";

interface ProgressMeterProps {
  label: string;
  /** What the bar measures, in words: "৳40,000 of ৳52,000". */
  detail: string;
  /** Usually 0–100. The bar is clamped to that; the printed figure isn't. */
  percent: number;
  tone?: Tone;
}

/** A labelled progress bar with its percentage, for collection and savings rates. */
export default function ProgressMeter({
  label,
  detail,
  percent,
  tone = "positive",
}: ProgressMeterProps) {
  // The bar can only show 0–100; the printed figure stays true, so a negative
  // savings rate still reads as negative.
  const shown = Math.round(percent);
  const value = Math.max(0, Math.min(100, shown));
  return (
    <Box>
      <Box
        sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 0.75 }}
      >
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography
          variant="h6"
          component="span"
          sx={{
            fontWeight: 700,
            lineHeight: 1,
            color: shown < 0 ? toneText("negative") : undefined,
          }}
        >
          {shown}%
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={value}
        aria-label={`${label}: ${shown}%`}
        sx={(t) => ({
          height: 8,
          borderRadius: 4,
          bgcolor: toneTint(t, tone, 0.16),
          "& .MuiLinearProgress-bar": { borderRadius: 4, bgcolor: toneMain(t, tone) },
        })}
      />
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
        {detail}
      </Typography>
    </Box>
  );
}
