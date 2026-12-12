import StatusPill from "@/components/admin/StatusPill";

interface StatusChipProps {
  isOccupied: boolean;
}

export default function StatusChip({ isOccupied }: StatusChipProps) {
  return (
    <StatusPill
      label={isOccupied ? "Occupied" : "Vacant"}
      tone={isOccupied ? "positive" : "warning"}
    />
  );
}
