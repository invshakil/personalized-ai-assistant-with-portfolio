import { Box, LinearProgress, Typography, alpha } from "@mui/material";
import { fmt } from "../format";

interface ClientShareRowProps {
  name: string;
  total: number;
  /** Share of all income, 0–100. */
  share: number;
  /** Bar length against the biggest client, 0–100. */
  barPercent: number;
  color: string;
  last: boolean;
}

/** One client: name, income, share, and a bar against the biggest client. */
export default function ClientShareRow({
  name,
  total,
  share,
  barPercent,
  color,
  last,
}: ClientShareRowProps) {
  return (
    <Box sx={{ mb: last ? 0 : 1.75 }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.5, gap: 1 }}>
        <Typography
          variant="body2"
          noWrap
          sx={{ fontWeight: 600, minWidth: 0, display: "flex", alignItems: "center", gap: 1 }}
        >
          <Box
            component="span"
            sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: color, flexShrink: 0 }}
          />
          {name}
        </Typography>
        <Typography variant="body2" sx={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
          {fmt(total)}{" "}
          <Box component="span" sx={{ color: "text.secondary", fontSize: "0.75rem" }}>
            {share.toFixed(0)}%
          </Box>
        </Typography>
      </Box>
      <LinearProgress
        variant="determinate"
        value={barPercent}
        aria-label={`${name}: ${share.toFixed(0)}% of income`}
        sx={(t) => ({
          height: 6,
          borderRadius: 3,
          bgcolor: alpha(t.palette.text.secondary, 0.12),
          "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 3 },
        })}
      />
    </Box>
  );
}
