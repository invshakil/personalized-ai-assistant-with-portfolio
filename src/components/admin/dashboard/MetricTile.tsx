import type { ReactNode } from "react";
import Link from "next/link";
import { Box, Card, CardActionArea, Typography } from "@mui/material";
import type { LucideIcon } from "lucide-react";
import { toneMain, toneText, toneTint, type Tone } from "./tone";

interface MetricTileProps {
  label: string;
  value: string;
  /** One short line under the value: the period, a ratio, a comparison. */
  hint?: ReactNode;
  tone?: Tone;
  icon?: LucideIcon;
  /** Colour the value itself in the tone, not only the icon. */
  colorValue?: boolean;
  href?: string;
}

/** One headline number. Calm by default: the tone shows in the icon well. */
export default function MetricTile({
  label,
  value,
  hint,
  tone = "neutral",
  icon: Icon,
  colorValue = false,
  href,
}: MetricTileProps) {
  const body = (
    <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 0.75, minWidth: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
        {Icon && (
          <Box
            sx={(t) => ({
              width: 28,
              height: 28,
              borderRadius: 1,
              flexShrink: 0,
              display: "grid",
              placeItems: "center",
              bgcolor: toneTint(t, tone),
              color: toneMain(t, tone),
            })}
          >
            <Icon size={15} aria-hidden />
          </Box>
        )}
        <Typography variant="caption" color="text.secondary" noWrap sx={{ fontWeight: 500 }}>
          {label}
        </Typography>
      </Box>
      <Typography
        variant="h5"
        component="p"
        noWrap
        title={value}
        sx={{
          fontSize: { xs: "1.1rem", sm: "1.35rem", md: "1.5rem" },
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          letterSpacing: "-0.01em",
          color: colorValue ? toneText(tone) : "text.primary",
        }}
      >
        {value}
      </Typography>
      {hint != null && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: "block", lineHeight: 1.4 }}
        >
          {hint}
        </Typography>
      )}
    </Box>
  );

  return (
    <Card sx={{ height: "100%", minWidth: 0 }}>
      {href ? (
        <CardActionArea component={Link} href={href} sx={{ height: "100%" }}>
          {body}
        </CardActionArea>
      ) : (
        body
      )}
    </Card>
  );
}
