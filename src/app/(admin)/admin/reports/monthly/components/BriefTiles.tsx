import StatStrip from "@/components/admin/StatStrip";
import type { BriefTile } from "@/lib/monthlyBriefModel";

interface BriefTilesProps {
  tiles: BriefTile[];
}

/**
 * The three results of the month in one strip, each against last month and
 * last year. The cards below link on to each area's report.
 */
export default function BriefTiles({ tiles }: BriefTilesProps) {
  return (
    <StatStrip
      minCellWidth={240}
      items={tiles.map((t) => ({ label: t.label, value: t.value, tone: t.tone, hint: t.hint }))}
    />
  );
}
