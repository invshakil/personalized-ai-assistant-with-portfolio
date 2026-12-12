import { Box } from "@mui/material";
import { Building2, PiggyBank, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import MetricTile from "@/components/admin/dashboard/MetricTile";
import type { BriefTile } from "../briefModel";

const ICONS: Record<BriefTile["key"], LucideIcon> = {
  business: TrendingUp,
  property: Building2,
  savings: PiggyBank,
};

interface BriefTilesProps {
  tiles: BriefTile[];
}

/** The three results of the month, each against last month and last year. */
export default function BriefTiles({ tiles }: BriefTilesProps) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" },
        gap: { xs: 1.5, md: 2 },
      }}
    >
      {tiles.map((t) => (
        <MetricTile
          key={t.key}
          label={t.label}
          value={t.value}
          hint={t.hint}
          tone={t.tone}
          colorValue
          icon={t.key === "business" && t.tone === "negative" ? TrendingDown : ICONS[t.key]}
          href={t.href}
        />
      ))}
    </Box>
  );
}
