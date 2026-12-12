import { Button } from "@mui/material";
import { Download } from "lucide-react";
import ReportHeader from "@/components/admin/dashboard/ReportHeader";
import SearchableSelect from "@/components/admin/SearchableSelect";
import { RANGE_LABELS, type RangePreset } from "../format";

const RANGE_ORDER: RangePreset[] = ["M1", "M3", "M6", "FY", "Y1", "Y2", "ALL"];
const RANGE_OPTIONS = RANGE_ORDER.map((r) => ({ value: r, label: RANGE_LABELS[r] }));

interface FinanceDashboardHeaderProps {
  range: RangePreset;
  onRangeChange: (range: RangePreset) => void;
  reportPdfHref: string;
}

/** The report's title, its date range and the PDF download, on one line. */
export default function FinanceDashboardHeader({
  range,
  onRangeChange,
  reportPdfHref,
}: FinanceDashboardHeaderProps) {
  return (
    <ReportHeader
      title="Financial Tracker"
      subtitle="Is the business making money, and from whom? Income, costs and profit by date range."
    >
      <SearchableSelect
        label="Date range"
        value={range}
        options={RANGE_OPTIONS}
        onChange={(v) => v && onRangeChange(v as RangePreset)}
        sx={{ minWidth: 180 }}
      />
      <Button
        component="a"
        href={reportPdfHref}
        target="_blank"
        rel="noopener noreferrer"
        variant="outlined"
        startIcon={<Download size={16} />}
      >
        Download PDF
      </Button>
    </ReportHeader>
  );
}
