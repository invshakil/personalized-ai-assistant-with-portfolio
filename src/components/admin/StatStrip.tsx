import type { ReactNode } from "react";
import { Box, Card, Typography } from "@mui/material";
import { toneText, type Tone } from "@/components/admin/dashboard/tone";

export interface StatItem {
  label: string;
  value: ReactNode;
  tone?: Tone;
  /** A short line under the value. */
  hint?: ReactNode;
}

interface StatStripProps {
  items: StatItem[];
  /** Narrowest a cell may get before the strip wraps. */
  minCellWidth?: number;
}

/**
 * A page's headline figures in one bordered strip, cells split by hairlines,
 * instead of a row of separate cards. Wraps onto more rows on small screens.
 */
export default function StatStrip({ items, minCellWidth = 150 }: StatStripProps) {
  return (
    <Card sx={{ mb: { xs: 2, md: 3 }, overflow: "hidden" }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: `repeat(auto-fit, minmax(${minCellWidth}px, 1fr))`,
          // Each cell draws its top and left hairline; the negative margin tucks
          // the outer ones under the card's own border.
          mt: "-1px",
          ml: "-1px",
        }}
      >
        {items.map((s) => (
          <Box
            key={s.label}
            sx={{ px: 2.25, py: 1.75, borderTop: 1, borderLeft: 1, borderColor: "divider" }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
              {s.label}
            </Typography>
            <Typography
              component="div"
              sx={{
                mt: 0.25,
                fontSize: { xs: "1.1rem", md: "1.3rem" },
                fontWeight: 650,
                letterSpacing: "-0.01em",
                lineHeight: 1.3,
                color: toneText(s.tone ?? "neutral"),
              }}
            >
              {s.value}
            </Typography>
            {s.hint != null && (
              <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                {s.hint}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Card>
  );
}
