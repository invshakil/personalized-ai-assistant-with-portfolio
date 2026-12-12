import dynamic from "next/dynamic";
import { Box } from "@mui/material";
import { LineChart } from "lucide-react";
import SectionCard from "@/components/admin/dashboard/SectionCard";
import type { TrendRow } from "./BriefTrendChart";

const BriefTrendChart = dynamic(() => import("./BriefTrendChart"), {
  ssr: false,
  loading: () => <Box sx={{ height: 240 }} />,
});

interface BriefTrendCardProps {
  rows: TrendRow[];
  summary: string;
}

/** Six months of business net, property net and personal savings, side by side. */
export default function BriefTrendCard({ rows, summary }: BriefTrendCardProps) {
  return (
    <SectionCard
      title="Last six months"
      subtitle="Each bar is that month's result; they are not added together."
      icon={LineChart}
      tone="primary"
    >
      <Box role="img" aria-label={`Last six months. ${summary}`}>
        <BriefTrendChart rows={rows} />
      </Box>
    </SectionCard>
  );
}
