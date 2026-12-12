import StatStrip from "@/components/admin/StatStrip";

interface StatsRowProps {
  totalUnits: number;
  occupiedCount: number;
  vacantCount: number;
  activeTenantsCount: number;
}

export default function StatsRow({
  totalUnits,
  occupiedCount,
  vacantCount,
  activeTenantsCount,
}: StatsRowProps) {
  const occupancy = totalUnits > 0 ? Math.round((occupiedCount / totalUnits) * 100) : null;
  return (
    <StatStrip
      items={[
        { label: "Total units", value: String(totalUnits) },
        {
          label: "Occupied",
          value: String(occupiedCount),
          tone: "positive",
          hint: occupancy != null ? `${occupancy}% let` : undefined,
        },
        {
          label: "Vacant",
          value: String(vacantCount),
          tone: vacantCount > 0 ? "warning" : "neutral",
        },
        { label: "Active tenants", value: String(activeTenantsCount) },
      ]}
    />
  );
}
