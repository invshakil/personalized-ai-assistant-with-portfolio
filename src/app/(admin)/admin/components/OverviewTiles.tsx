import { Box } from "@mui/material";
import {
  Building2,
  CreditCard,
  HandCoins,
  Landmark,
  PiggyBank,
  RefreshCw,
  ShoppingBag,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import MetricTile from "@/components/admin/dashboard/MetricTile";
import type { OverviewTile, TileIcon } from "../overviewModel";

const ICONS: Record<TileIcon, LucideIcon> = {
  business: TrendingUp,
  subscriptions: RefreshCw,
  property: Building2,
  rent: HandCoins,
  cash: Landmark,
  card: CreditCard,
  savings: PiggyBank,
  spend: ShoppingBag,
};

interface OverviewTilesProps {
  tiles: OverviewTile[];
}

/** The eight headline numbers: business, property, then personal money. */
export default function OverviewTiles({ tiles }: OverviewTilesProps) {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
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
          colorValue={t.colorValue}
          icon={t.key === "business" && t.tone === "negative" ? TrendingDown : ICONS[t.key]}
          href={t.href}
        />
      ))}
    </Box>
  );
}
